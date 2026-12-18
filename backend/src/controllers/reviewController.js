/**
 * BIDORA Review Controller
 * Handles product and seller reviews and ratings
 */

const { getPool } = require('../config/db');
const sql = require('mssql');

/**
 * Create a review
 * POST /api/reviews
 */
async function createReview(req, res) {
  const {
    productId,
    orderId,
    productRating,
    sellerRating,
    reviewTitle,
    reviewText
  } = req.body;

  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify order exists and belongs to user
    const orderCheck = await pool.request()
      .input('OrderID', sql.Int, orderId)
      .input('UserID', sql.Int, userId)
      .input('ProductID', sql.Int, productId)
      .query(`
        SELECT o.OrderID, o.SellerID, o.OrderStatus
        FROM Orders o
        INNER JOIN Order_Items oi ON o.OrderID = oi.OrderID
        WHERE o.OrderID = @OrderID 
          AND o.UserID = @UserID 
          AND oi.ProductID = @ProductID
      `);

    if (orderCheck.recordset.length === 0) {
      return res.error('review.orderNotFound', 404);
    }

    const order = orderCheck.recordset[0];

    // Can only review delivered orders
    if (order.OrderStatus !== 'Delivered') {
      return res.error('review.orderNotDelivered', 400);
    }

    // Check if already reviewed
    const existingReview = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('OrderID', sql.Int, orderId)
      .query('SELECT ReviewID FROM Reviews WHERE UserID = @UserID AND OrderID = @OrderID');

    if (existingReview.recordset.length > 0) {
      return res.error('review.alreadyReviewed', 400);
    }

    // Validate ratings
    if (productRating < 1 || productRating > 5 || sellerRating < 1 || sellerRating > 5) {
      return res.error('review.invalidRating', 400);
    }

    // Insert review
    const result = await pool.request()
      .input('ProductID', sql.Int, productId)
      .input('OrderID', sql.Int, orderId)
      .input('UserID', sql.Int, userId)
      .input('SellerID', sql.Int, order.SellerID)
      .input('ProductRating', sql.Int, productRating)
      .input('SellerRating', sql.Int, sellerRating)
      .input('ReviewTitle', sql.NVarChar(255), reviewTitle || null)
      .input('ReviewText', sql.NVarChar(sql.MAX), reviewText || null)
      .query(`
        INSERT INTO Reviews 
          (ProductID, OrderID, UserID, SellerID, ProductRating, SellerRating, 
           ReviewTitle, ReviewText, IsVerifiedPurchase)
        OUTPUT INSERTED.*
        VALUES 
          (@ProductID, @OrderID, @UserID, @SellerID, @ProductRating, @SellerRating,
           @ReviewTitle, @ReviewText, 1)
      `);

    const review = result.recordset[0];

    // Update product rating
    await pool.request()
      .input('ProductID', sql.Int, productId)
      .execute('sp_UpdateProductRating');

    // Update seller rating
    await pool.request()
      .input('SellerID', sql.Int, order.SellerID)
      .execute('sp_UpdateSellerRating');

    // Notify seller
    const sellerUser = await pool.request()
      .input('SellerID', sql.Int, order.SellerID)
      .query('SELECT UserID FROM Seller_Profiles WHERE SellerID = @SellerID');

    if (sellerUser.recordset.length > 0) {
      await pool.request()
        .input('UserID', sql.Int, sellerUser.recordset[0].UserID)
        .input('Title', sql.NVarChar(255), 'New review received')
        .input('TitleOromoo', sql.NVarChar(255), 'Yaadni haaraa argame')
        .input('Message', sql.NVarChar(sql.MAX), 
          `You received a ${productRating}-star review for your product`)
        .input('MessageOromoo', sql.NVarChar(sql.MAX), 
          `Yaada urjii ${productRating} meeshaa keef argattan`)
        .input('EntityID', sql.Int, review.ReviewID)
        .query(`
          INSERT INTO Notifications 
            (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
             RelatedEntityType, RelatedEntityID)
          VALUES 
            (@UserID, 'Review', @Title, @TitleOromoo, @Message, @MessageOromoo, 
             'Review', @EntityID)
        `);
    }

    return res.success(review, 'review.reviewSubmitted');
  } catch (error) {
    console.error('Error creating review:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get reviews for a product
 * GET /api/reviews/product/:productId
 */
async function getProductReviews(req, res) {
  const { productId } = req.params;
  const { page = 1, limit = 20, sortBy = 'recent' } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    let orderClause = 'ORDER BY r.CreatedAt DESC';
    if (sortBy === 'helpful') {
      orderClause = 'ORDER BY r.HelpfulCount DESC, r.CreatedAt DESC';
    } else if (sortBy === 'rating_high') {
      orderClause = 'ORDER BY r.ProductRating DESC, r.CreatedAt DESC';
    } else if (sortBy === 'rating_low') {
      orderClause = 'ORDER BY r.ProductRating ASC, r.CreatedAt DESC';
    }

    const result = await pool.request()
      .input('ProductID', sql.Int, productId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          r.ReviewID,
          r.ProductRating,
          r.SellerRating,
          r.ReviewTitle,
          r.ReviewText,
          r.IsVerifiedPurchase,
          r.HelpfulCount,
          r.SellerResponse,
          r.SellerResponseDate,
          r.CreatedAt,
          u.FirstName + ' ' + u.LastName AS ReviewerName,
          SUBSTRING(u.Email, 1, 1) + '***' + SUBSTRING(u.Email, CHARINDEX('@', u.Email), LEN(u.Email)) AS MaskedEmail
        FROM Reviews r
        INNER JOIN Users u ON r.UserID = u.UserID
        WHERE r.ProductID = @ProductID AND r.IsApproved = 1
        ${orderClause}
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    // Get rating summary
    const summaryResult = await pool.request()
      .input('ProductID', sql.Int, productId)
      .query(`
        SELECT 
          AVG(CAST(ProductRating AS DECIMAL(3,2))) AS AverageRating,
          COUNT(*) AS TotalReviews,
          SUM(CASE WHEN ProductRating = 5 THEN 1 ELSE 0 END) AS FiveStarCount,
          SUM(CASE WHEN ProductRating = 4 THEN 1 ELSE 0 END) AS FourStarCount,
          SUM(CASE WHEN ProductRating = 3 THEN 1 ELSE 0 END) AS ThreeStarCount,
          SUM(CASE WHEN ProductRating = 2 THEN 1 ELSE 0 END) AS TwoStarCount,
          SUM(CASE WHEN ProductRating = 1 THEN 1 ELSE 0 END) AS OneStarCount
        FROM Reviews
        WHERE ProductID = @ProductID AND IsApproved = 1
      `);

    const summary = summaryResult.recordset[0];

    const countResult = await pool.request()
      .input('ProductID', sql.Int, productId)
      .query('SELECT COUNT(*) AS Total FROM Reviews WHERE ProductID = @ProductID AND IsApproved = 1');

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        reviews: result.recordset,
        summary: {
          averageRating: summary.AverageRating || 0,
          totalReviews: summary.TotalReviews || 0,
          ratingDistribution: {
            5: summary.FiveStarCount || 0,
            4: summary.FourStarCount || 0,
            3: summary.ThreeStarCount || 0,
            2: summary.TwoStarCount || 0,
            1: summary.OneStarCount || 0
          }
        },
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching product reviews:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get reviews for a seller
 * GET /api/reviews/seller/:sellerId
 */
async function getSellerReviews(req, res) {
  const { sellerId } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          r.ReviewID,
          r.ProductRating,
          r.SellerRating,
          r.ReviewTitle,
          r.ReviewText,
          r.IsVerifiedPurchase,
          r.CreatedAt,
          u.FirstName + ' ' + u.LastName AS ReviewerName,
          p.ProductName,
          p.ProductNameOromoo
        FROM Reviews r
        INNER JOIN Users u ON r.UserID = u.UserID
        INNER JOIN Products p ON r.ProductID = p.ProductID
        WHERE r.SellerID = @SellerID AND r.IsApproved = 1
        ORDER BY r.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    // Get seller rating summary
    const summaryResult = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .query(`
        SELECT 
          AVG(CAST(SellerRating AS DECIMAL(3,2))) AS AverageRating,
          COUNT(*) AS TotalReviews
        FROM Reviews
        WHERE SellerID = @SellerID AND IsApproved = 1
      `);

    const summary = summaryResult.recordset[0];

    const countResult = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .query('SELECT COUNT(*) AS Total FROM Reviews WHERE SellerID = @SellerID AND IsApproved = 1');

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        reviews: req.transformBilingual(result.recordset),
        summary: {
          averageRating: summary.AverageRating || 0,
          totalReviews: summary.TotalReviews || 0
        },
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller reviews:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get user's reviews
 * GET /api/reviews/my-reviews
 */
async function getMyReviews(req, res) {
  const userId = req.user.userId;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          r.ReviewID,
          r.ProductID,
          r.ProductRating,
          r.SellerRating,
          r.ReviewTitle,
          r.ReviewText,
          r.HelpfulCount,
          r.SellerResponse,
          r.SellerResponseDate,
          r.CreatedAt,
          p.ProductName,
          p.ProductNameOromoo,
          s.BusinessName,
          s.BusinessNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage
        FROM Reviews r
        INNER JOIN Products p ON r.ProductID = p.ProductID
        INNER JOIN Seller_Profiles s ON r.SellerID = s.SellerID
        WHERE r.UserID = @UserID
        ORDER BY r.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT COUNT(*) AS Total FROM Reviews WHERE UserID = @UserID');

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        reviews: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get review by ID
 * GET /api/reviews/:id
 */
async function getReviewById(req, res) {
  const { id } = req.params;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('ReviewID', sql.Int, id)
      .query(`
        SELECT 
          r.*,
          u.FirstName + ' ' + u.LastName AS ReviewerName,
          p.ProductName,
          p.ProductNameOromoo,
          s.BusinessName,
          s.BusinessNameOromoo
        FROM Reviews r
        INNER JOIN Users u ON r.UserID = u.UserID
        INNER JOIN Products p ON r.ProductID = p.ProductID
        INNER JOIN Seller_Profiles s ON r.SellerID = s.SellerID
        WHERE r.ReviewID = @ReviewID AND r.IsApproved = 1
      `);

    if (result.recordset.length === 0) {
      return res.error('error.notFound', 404);
    }

    return res.json({
      success: true,
      data: req.transformBilingual(result.recordset[0])
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Update review
 * PUT /api/reviews/:id
 */
async function updateReview(req, res) {
  const { id } = req.params;
  const { productRating, sellerRating, reviewTitle, reviewText } = req.body;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const reviewCheck = await pool.request()
      .input('ReviewID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query('SELECT ReviewID, ProductID, SellerID FROM Reviews WHERE ReviewID = @ReviewID AND UserID = @UserID');

    if (reviewCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const review = reviewCheck.recordset[0];

    // Build update query
    let updateFields = [];
    const request = pool.request().input('ReviewID', sql.Int, id);

    if (productRating !== undefined) {
      if (productRating < 1 || productRating > 5) {
        return res.error('review.invalidRating', 400);
      }
      updateFields.push('ProductRating = @ProductRating');
      request.input('ProductRating', sql.Int, productRating);
    }

    if (sellerRating !== undefined) {
      if (sellerRating < 1 || sellerRating > 5) {
        return res.error('review.invalidRating', 400);
      }
      updateFields.push('SellerRating = @SellerRating');
      request.input('SellerRating', sql.Int, sellerRating);
    }

    if (reviewTitle !== undefined) {
      updateFields.push('ReviewTitle = @ReviewTitle');
      request.input('ReviewTitle', sql.NVarChar(255), reviewTitle);
    }

    if (reviewText !== undefined) {
      updateFields.push('ReviewText = @ReviewText');
      request.input('ReviewText', sql.NVarChar(sql.MAX), reviewText);
    }

    if (updateFields.length === 0) {
      return res.error('validation.required', 400);
    }

    updateFields.push('UpdatedAt = GETDATE()');

    await request.query(`
      UPDATE Reviews 
      SET ${updateFields.join(', ')}
      WHERE ReviewID = @ReviewID
    `);

    // Update product and seller ratings if rating changed
    if (productRating !== undefined) {
      await pool.request()
        .input('ProductID', sql.Int, review.ProductID)
        .execute('sp_UpdateProductRating');
    }

    if (sellerRating !== undefined) {
      await pool.request()
        .input('SellerID', sql.Int, review.SellerID)
        .execute('sp_UpdateSellerRating');
    }

    return res.success(null, 'review.reviewUpdated');
  } catch (error) {
    console.error('Error updating review:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Delete review
 * DELETE /api/reviews/:id
 */
async function deleteReview(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const reviewCheck = await pool.request()
      .input('ReviewID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query('SELECT ProductID, SellerID FROM Reviews WHERE ReviewID = @ReviewID AND UserID = @UserID');

    if (reviewCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const review = reviewCheck.recordset[0];

    // Delete review
    await pool.request()
      .input('ReviewID', sql.Int, id)
      .query('DELETE FROM Reviews WHERE ReviewID = @ReviewID');

    // Update product and seller ratings
    await pool.request()
      .input('ProductID', sql.Int, review.ProductID)
      .execute('sp_UpdateProductRating');

    await pool.request()
      .input('SellerID', sql.Int, review.SellerID)
      .execute('sp_UpdateSellerRating');

    return res.success(null, 'review.reviewDeleted');
  } catch (error) {
    console.error('Error deleting review:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Mark review as helpful
 * POST /api/reviews/:id/helpful
 */
async function markHelpful(req, res) {
  const { id } = req.params;

  try {
    const pool = await getPool();

    await pool.request()
      .input('ReviewID', sql.Int, id)
      .query('UPDATE Reviews SET HelpfulCount = HelpfulCount + 1 WHERE ReviewID = @ReviewID AND IsApproved = 1');

    return res.success(null, 'review.markedHelpful');
  } catch (error) {
    console.error('Error marking review as helpful:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Seller response to review
 * POST /api/reviews/:id/response
 */
async function respondToReview(req, res) {
  const { id } = req.params;
  const { response } = req.body;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Get seller ID
    const sellerResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT SellerID FROM Seller_Profiles WHERE UserID = @UserID');

    if (sellerResult.recordset.length === 0) {
      return res.error('seller.becomeSeller', 403);
    }

    const sellerId = sellerResult.recordset[0].SellerID;

    // Verify review belongs to seller
    const reviewCheck = await pool.request()
      .input('ReviewID', sql.Int, id)
      .input('SellerID', sql.Int, sellerId)
      .query('SELECT ReviewID FROM Reviews WHERE ReviewID = @ReviewID AND SellerID = @SellerID');

    if (reviewCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    // Add response
    await pool.request()
      .input('ReviewID', sql.Int, id)
      .input('Response', sql.NVarChar(sql.MAX), response)
      .query(`
        UPDATE Reviews 
        SET SellerResponse = @Response,
            SellerResponseDate = GETDATE()
        WHERE ReviewID = @ReviewID
      `);

    return res.success(null, 'review.responseAdded');
  } catch (error) {
    console.error('Error responding to review:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get reviews pending for user (orders that can be reviewed)
 * GET /api/reviews/pending
 */
async function getPendingReviews(req, res) {
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT DISTINCT
          o.OrderID,
          o.OrderNumber,
          o.DeliveredAt,
          oi.ProductID,
          p.ProductName,
          p.ProductNameOromoo,
          s.SellerID,
          s.BusinessName,
          s.BusinessNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage
        FROM Orders o
        INNER JOIN Order_Items oi ON o.OrderID = oi.OrderID
        INNER JOIN Products p ON oi.ProductID = p.ProductID
        INNER JOIN Seller_Profiles s ON o.SellerID = s.SellerID
        WHERE o.UserID = @UserID
          AND o.OrderStatus = 'Delivered'
          AND NOT EXISTS (
            SELECT 1 FROM Reviews 
            WHERE OrderID = o.OrderID 
              AND ProductID = oi.ProductID 
              AND UserID = @UserID
          )
        ORDER BY o.DeliveredAt DESC
      `);

    return res.json({
      success: true,
      data: {
        pendingReviews: req.transformBilingual(result.recordset)
      }
    });
  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    return res.error('error.serverError', 500);
  }
}

module.exports = {
  createReview,
  getProductReviews,
  getSellerReviews,
  getMyReviews,
  getReviewById,
  updateReview,
  deleteReview,
  markHelpful,
  respondToReview,
  getPendingReviews
};
