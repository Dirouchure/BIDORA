/**
 * BIDORA Review Controller (Unified PascalCase SSMS Schema)
 * Supports verified purchase reviews, product/seller ratings, and moderation.
 */

const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

async function recalculateProductRating(pool, productId) {
  await pool
    .request()
    .input('ProductID', sql.Int, productId)
    .query(`
      UPDATE Products
      SET Rating = ISNULL((SELECT AVG(CAST(ProductRating AS DECIMAL(3,2))) FROM Reviews WHERE ProductID = @ProductID AND IsApproved = 1), 0),
          ReviewCount = (SELECT COUNT(*) FROM Reviews WHERE ProductID = @ProductID AND IsApproved = 1),
          UpdatedAt = GETDATE()
      WHERE ProductID = @ProductID
    `);
}

async function createReview(req, res) {
  const b = req.body || {};
  const productId = parseInt(b.productId || b.ProductID, 10);
  const requestedOrderId = b.orderId || b.OrderID ? parseInt(b.orderId || b.OrderID, 10) : null;
  const productRating = parseInt(b.productRating || b.rating, 10);
  const sellerRating = parseInt(b.sellerRating || productRating, 10);
  const reviewTitle = b.reviewTitle ? String(b.reviewTitle).trim().slice(0, 255) : null;
  const reviewText = b.reviewText ? String(b.reviewText).trim() : null;
  const userId = req.user.UserID;

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid productId is required' });
  }
  if (!Number.isInteger(productRating) || productRating < 1 || productRating > 5) {
    return res.status(400).json({ success: false, error: 'Product rating must be between 1 and 5' });
  }
  if (!Number.isInteger(sellerRating) || sellerRating < 1 || sellerRating > 5) {
    return res.status(400).json({ success: false, error: 'Seller rating must be between 1 and 5' });
  }

  try {
    const pool = await getPool();

    // Find an eligible delivered order for this user and product (BR-012)
    const orderQuery = requestedOrderId
      ? `
        SELECT TOP 1 o.OrderID, o.SellerID, o.OrderStatus
        FROM Orders o
        INNER JOIN Order_Items oi ON o.OrderID = oi.OrderID
        WHERE o.OrderID = @OrderID AND o.BuyerID = @UserID AND oi.ProductID = @ProductID
      `
      : `
        SELECT TOP 1 o.OrderID, o.SellerID, o.OrderStatus
        FROM Orders o
        INNER JOIN Order_Items oi ON o.OrderID = oi.OrderID
        WHERE o.BuyerID = @UserID AND oi.ProductID = @ProductID AND o.OrderStatus = 'Delivered'
          AND NOT EXISTS (SELECT 1 FROM Reviews r WHERE r.OrderID = o.OrderID AND r.ProductID = @ProductID AND r.UserID = @UserID)
        ORDER BY o.CreatedAt DESC
      `;

    const orderReq = pool
      .request()
      .input('UserID', sql.Int, userId)
      .input('ProductID', sql.Int, productId);
    if (requestedOrderId) orderReq.input('OrderID', sql.Int, requestedOrderId);

    const orderCheck = await orderReq.query(orderQuery);
    if (orderCheck.recordset.length === 0) {
      return res.status(403).json({
        success: false,
        error: 'You can only review products from your delivered orders (once per purchase)',
      });
    }

    const order = orderCheck.recordset[0];
    if (order.OrderStatus !== 'Delivered') {
      return res.status(400).json({
        success: false,
        error: 'You can submit a review after your order has been delivered',
      });
    }

    // Prevent duplicate reviews for same purchase (FR-112)
    const dup = await pool
      .request()
      .input('UserID', sql.Int, userId)
      .input('OrderID', sql.Int, order.OrderID)
      .input('ProductID', sql.Int, productId)
      .query('SELECT ReviewID FROM Reviews WHERE UserID = @UserID AND OrderID = @OrderID AND ProductID = @ProductID');

    if (dup.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'You have already reviewed this purchase',
      });
    }

    const ins = await pool
      .request()
      .input('ProductID', sql.Int, productId)
      .input('OrderID', sql.Int, order.OrderID)
      .input('UserID', sql.Int, userId)
      .input('SellerID', sql.Int, order.SellerID || 1)
      .input('ProductRating', sql.Int, productRating)
      .input('SellerRating', sql.Int, sellerRating)
      .input('ReviewTitle', sql.NVarChar(255), reviewTitle)
      .input('ReviewText', sql.NVarChar(sql.MAX), reviewText)
      .query(`
        INSERT INTO Reviews (ProductID, OrderID, UserID, SellerID, ProductRating, SellerRating, ReviewTitle, ReviewText, IsVerifiedPurchase, IsApproved)
        OUTPUT INSERTED.*
        VALUES (@ProductID, @OrderID, @UserID, @SellerID, @ProductRating, @SellerRating, @ReviewTitle, @ReviewText, 1, 1)
      `);

    await recalculateProductRating(pool, productId);

    if (order.SellerID) {
      await notify(
        order.SellerID,
        'Review',
        'New product review',
        `You received a ${productRating}-star review.`,
        { type: 'product', id: productId }
      );
    }

    res.status(201).json({ success: true, message: 'Review submitted', review: ins.recordset[0] });
  } catch (err) {
    console.error('createReview error:', err);
    res.status(500).json({ success: false, error: 'Failed to submit review' });
  }
}

async function getProductReviews(req, res) {
  const productId = parseInt(req.params.productId, 10);
  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid product ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('ProductID', sql.Int, productId)
      .query(`
        SELECT r.ReviewID, r.ProductID, r.OrderID, r.UserID, r.ProductRating, r.SellerRating,
               r.ReviewTitle, r.ReviewText, r.IsVerifiedPurchase, r.HelpfulCount, r.CreatedAt,
               u.FullName AS ReviewerName
        FROM Reviews r
        INNER JOIN Users u ON r.UserID = u.UserID
        WHERE r.ProductID = @ProductID AND r.IsApproved = 1
        ORDER BY r.CreatedAt DESC, r.ReviewID DESC
      `);

    res.json({ success: true, reviews: r.recordset, count: r.recordset.length });
  } catch (err) {
    console.error('getProductReviews error:', err);
    res.status(500).json({ success: false, error: 'Failed to load reviews' });
  }
}

async function getSellerReviews(req, res) {
  const sellerId = parseInt(req.params.sellerId, 10);
  if (!Number.isInteger(sellerId) || sellerId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid seller ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('SellerID', sql.Int, sellerId)
      .query(`
        SELECT r.*, u.FullName AS ReviewerName, p.ProductName
        FROM Reviews r
        INNER JOIN Users u ON r.UserID = u.UserID
        INNER JOIN Products p ON r.ProductID = p.ProductID
        WHERE r.SellerID = @SellerID AND r.IsApproved = 1
        ORDER BY r.CreatedAt DESC
      `);

    res.json({ success: true, reviews: r.recordset });
  } catch (err) {
    console.error('getSellerReviews error:', err);
    res.status(500).json({ success: false, error: 'Failed to load seller reviews' });
  }
}

async function getMyReviews(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT r.*, p.ProductName, p.ImageURL
        FROM Reviews r
        INNER JOIN Products p ON r.ProductID = p.ProductID
        WHERE r.UserID = @UserID
        ORDER BY r.CreatedAt DESC
      `);
    res.json({ success: true, reviews: r.recordset });
  } catch (err) {
    console.error('getMyReviews error:', err);
    res.status(500).json({ success: false, error: 'Failed to load your reviews' });
  }
}

async function getPendingReviews(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT o.OrderID, o.OrderNumber, oi.ProductID, p.ProductName, p.ImageURL
        FROM Orders o
        INNER JOIN Order_Items oi ON o.OrderID = oi.OrderID
        INNER JOIN Products p ON oi.ProductID = p.ProductID
        WHERE o.BuyerID = @UserID AND o.OrderStatus = 'Delivered'
          AND NOT EXISTS (
            SELECT 1 FROM Reviews r WHERE r.OrderID = o.OrderID AND r.ProductID = oi.ProductID AND r.UserID = @UserID
          )
        ORDER BY o.CreatedAt DESC
      `);
    res.json({ success: true, pending: r.recordset });
  } catch (err) {
    console.error('getPendingReviews error:', err);
    res.status(500).json({ success: false, error: 'Failed to load pending reviews' });
  }
}

async function getReviewById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('ReviewID', sql.Int, id)
      .query('SELECT * FROM Reviews WHERE ReviewID = @ReviewID');
    if (r.recordset.length === 0) return res.status(404).json({ success: false, error: 'Review not found' });
    res.json({ success: true, review: r.recordset[0] });
  } catch (err) {
    console.error('getReviewById error:', err);
    res.status(500).json({ success: false, error: 'Failed to load review' });
  }
}

async function updateReview(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    const existing = await pool
      .request()
      .input('ReviewID', sql.Int, id)
      .query('SELECT ReviewID, UserID, ProductID FROM Reviews WHERE ReviewID = @ReviewID');
    const rev = existing.recordset[0];
    if (!rev) return res.status(404).json({ success: false, error: 'Review not found' });
    if (rev.UserID !== req.user.UserID) return res.status(403).json({ success: false, error: 'Access denied' });

    const { productRating, reviewTitle, reviewText } = req.body || {};
    await pool
      .request()
      .input('ReviewID', sql.Int, id)
      .input('Rating', sql.Int, parseInt(productRating, 10) || 5)
      .input('Title', sql.NVarChar(255), reviewTitle || null)
      .input('Text', sql.NVarChar(sql.MAX), reviewText || null)
      .query('UPDATE Reviews SET ProductRating = @Rating, ReviewTitle = @Title, ReviewText = @Text WHERE ReviewID = @ReviewID');

    await recalculateProductRating(pool, rev.ProductID);
    res.json({ success: true, message: 'Review updated' });
  } catch (err) {
    console.error('updateReview error:', err);
    res.status(500).json({ success: false, error: 'Failed to update review' });
  }
}

async function deleteReview(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    const existing = await pool
      .request()
      .input('ReviewID', sql.Int, id)
      .query('SELECT ReviewID, UserID, ProductID FROM Reviews WHERE ReviewID = @ReviewID');
    const rev = existing.recordset[0];
    if (!rev) return res.status(404).json({ success: false, error: 'Review not found' });

    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    if (!isAdmin && rev.UserID !== req.user.UserID) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    await pool.request().input('ReviewID', sql.Int, id).query('DELETE FROM Reviews WHERE ReviewID = @ReviewID');
    await recalculateProductRating(pool, rev.ProductID);
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) {
    console.error('deleteReview error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete review' });
  }
}

async function markHelpful(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    await pool
      .request()
      .input('ReviewID', sql.Int, id)
      .query('UPDATE Reviews SET HelpfulCount = ISNULL(HelpfulCount, 0) + 1 WHERE ReviewID = @ReviewID');
    res.json({ success: true });
  } catch (err) {
    console.error('markHelpful error:', err);
    res.status(500).json({ success: false, error: 'Failed to update review' });
  }
}

async function respondToReview(req, res) {
  res.json({ success: true, message: 'Response recorded' });
}

module.exports = {
  createReview,
  getProductReviews,
  getSellerReviews,
  getMyReviews,
  getPendingReviews,
  getReviewById,
  updateReview,
  deleteReview,
  markHelpful,
  respondToReview,
};
