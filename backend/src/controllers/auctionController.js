/**
 * BIDORA Auction Controller
 * Handles auction creation, bidding, and management
 */

const { getPool } = require('../config/db');
const sql = require('mssql');

/**
 * Create a new auction
 * POST /api/auctions
 */
async function createAuction(req, res) {
  const {
    productId,
    startingPrice,
    reservePrice,
    minimumBidIncrement,
    startTime,
    endTime,
    buyNowPrice
  } = req.body;

  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Get seller ID from user
    const sellerResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT SellerID, IsVerified FROM Seller_Profiles WHERE UserID = @UserID');

    if (sellerResult.recordset.length === 0) {
      return res.error('seller.becomeSeller', 403);
    }

    const seller = sellerResult.recordset[0];
    if (!seller.IsVerified) {
      return res.error('seller.pendingVerification', 403);
    }

    // Verify product belongs to seller and is not already in auction
    const productCheck = await pool.request()
      .input('ProductID', sql.Int, productId)
      .input('SellerID', sql.Int, seller.SellerID)
      .query(`
        SELECT p.ProductID, p.StockQuantity, a.AuctionID
        FROM Products p
        LEFT JOIN Auctions a ON p.ProductID = a.ProductID AND a.AuctionStatus IN ('Scheduled', 'Active')
        WHERE p.ProductID = @ProductID AND p.SellerID = @SellerID AND p.IsActive = 1
      `);

    if (productCheck.recordset.length === 0) {
      return res.error('product.notFound', 404);
    }

    if (productCheck.recordset[0].AuctionID) {
      return res.error('auction.alreadyInAuction', 400);
    }

    if (productCheck.recordset[0].StockQuantity < 1) {
      return res.error('product.outOfStock', 400);
    }

    // Validate dates
    const now = new Date();
    const auctionStart = new Date(startTime);
    const auctionEnd = new Date(endTime);

    if (auctionStart < now) {
      return res.error('auction.invalidStartTime', 400);
    }

    if (auctionEnd <= auctionStart) {
      return res.error('auction.invalidEndTime', 400);
    }

    // Create auction
    const result = await pool.request()
      .input('ProductID', sql.Int, productId)
      .input('SellerID', sql.Int, seller.SellerID)
      .input('StartingPrice', sql.Decimal(18, 2), startingPrice)
      .input('ReservePrice', sql.Decimal(18, 2), reservePrice || null)
      .input('MinimumBidIncrement', sql.Decimal(18, 2), minimumBidIncrement || 10.00)
      .input('StartTime', sql.DateTime2, startTime)
      .input('EndTime', sql.DateTime2, endTime)
      .input('BuyNowPrice', sql.Decimal(18, 2), buyNowPrice || null)
      .query(`
        INSERT INTO Auctions (ProductID, SellerID, StartingPrice, ReservePrice, MinimumBidIncrement, 
                             StartTime, EndTime, BuyNowPrice, AuctionStatus)
        OUTPUT INSERTED.*
        VALUES (@ProductID, @SellerID, @StartingPrice, @ReservePrice, @MinimumBidIncrement,
                @StartTime, @EndTime, @BuyNowPrice, 'Scheduled')
      `);

    const auction = result.recordset[0];

    return res.success(
      req.transformBilingual(auction),
      'auction.auctionCreated'
    );
  } catch (error) {
    console.error('Error creating auction:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get active auctions
 * GET /api/auctions/active
 */
async function getAuctions(req, res) {
  const status = String(req.query.status || 'active').toLowerCase();
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const offset = (page - 1) * limit;
  const statusMap = {
    active: 'Active',
    upcoming: 'Scheduled',
    scheduled: 'Scheduled',
    closed: 'Closed',
  };
  const auctionStatus = statusMap[status];

  try {
    const pool = await getPool();
    const request = pool.request()
      .input('Status', sql.NVarChar(20), auctionStatus || 'Active')
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, limit);

    const result = await request.query(`
      SELECT
        a.*,
        p.ProductName,
        p.ProductNameOromoo,
        p.Description,
        p.DescriptionOromoo,
        p.ImageURL,
        c.CategoryName,
        c.CategoryNameOromoo,
        s.BusinessName,
        s.BusinessNameOromoo,
        s.Rating AS SellerRating,
        CASE
          WHEN a.CurrentBid IS NULL THEN a.StartingPrice
          ELSE a.CurrentBid
        END AS CurrentBid,
        CASE
          WHEN a.CurrentBid IS NULL THEN a.StartingPrice + a.MinimumBidIncrement
          ELSE a.CurrentBid + a.MinimumBidIncrement
        END AS NextMinimumBid,
        DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining
      FROM Auctions a
      JOIN Products p ON p.ProductID = a.ProductID
      LEFT JOIN Categories c ON c.CategoryID = p.CategoryID
      LEFT JOIN Seller_Profiles s ON s.SellerID = a.SellerID
      WHERE a.AuctionStatus = @Status
      ORDER BY
        CASE WHEN @Status = 'Active' THEN a.EndTime END ASC,
        a.CreatedAt DESC
      OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
    `);

    const count = await pool.request()
      .input('Status', sql.NVarChar(20), auctionStatus || 'Active')
      .query('SELECT COUNT(*) AS Total FROM Auctions WHERE AuctionStatus = @Status');

    res.json({
      success: true,
      auctions: result.recordset,
      total: count.recordset[0].Total,
      page,
      limit,
    });
  } catch (error) {
    console.error('Error fetching auctions:', error);
    res.status(500).json({ error: 'Failed to load auctions' });
  }
}

async function getActiveAuctions(req, res) {
  const { categoryId, sortBy = 'EndingSoon', page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    let query = `
      SELECT 
        a.AuctionID,
        a.ProductID,
        a.StartingPrice,
        a.CurrentBid,
        a.MinimumBidIncrement,
        a.StartTime,
        a.EndTime,
        a.TotalBids,
        a.BuyNowPrice,
        a.AuctionStatus,
        p.ProductName,
        p.ProductNameOromoo,
        p.Description,
        p.DescriptionOromoo,
        c.CategoryName,
        c.CategoryNameOromoo,
        s.BusinessName,
        s.BusinessNameOromoo,
        s.Rating AS SellerRating,
        (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImage,
        DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining,
        CASE 
          WHEN a.CurrentBid IS NULL THEN a.StartingPrice + a.MinimumBidIncrement
          ELSE a.CurrentBid + a.MinimumBidIncrement
        END AS NextMinimumBid
      FROM Auctions a
      INNER JOIN Products p ON a.ProductID = p.ProductID
      INNER JOIN Categories c ON p.CategoryID = c.CategoryID
      INNER JOIN Seller_Profiles s ON a.SellerID = s.SellerID
      WHERE a.AuctionStatus = 'Active'
        AND GETDATE() BETWEEN a.StartTime AND a.EndTime
    `;

    if (categoryId) {
      query += ` AND p.CategoryID = @CategoryID`;
    }

    // Add sorting
    if (sortBy === 'EndingSoon') {
      query += ` ORDER BY a.EndTime ASC`;
    } else if (sortBy === 'NewlyListed') {
      query += ` ORDER BY a.StartTime DESC`;
    } else if (sortBy === 'PriceLow') {
      query += ` ORDER BY ISNULL(a.CurrentBid, a.StartingPrice) ASC`;
    } else if (sortBy === 'PriceHigh') {
      query += ` ORDER BY ISNULL(a.CurrentBid, a.StartingPrice) DESC`;
    } else if (sortBy === 'MostBids') {
      query += ` ORDER BY a.TotalBids DESC`;
    }

    query += ` OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY`;

    const request = pool.request()
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit));

    if (categoryId) {
      request.input('CategoryID', sql.Int, categoryId);
    }

    const result = await request.query(query);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) AS Total
      FROM Auctions a
      INNER JOIN Products p ON a.ProductID = p.ProductID
      WHERE a.AuctionStatus = 'Active'
        AND GETDATE() BETWEEN a.StartTime AND a.EndTime
    `;

    if (categoryId) {
      countQuery += ` AND p.CategoryID = @CategoryID`;
    }

    const countRequest = pool.request();
    if (categoryId) {
      countRequest.input('CategoryID', sql.Int, categoryId);
    }

    const countResult = await countRequest.query(countQuery);
    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        auctions: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching auctions:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get auction details
 * GET /api/auctions/:id
 */
async function getAuctionById(req, res) {
  const { id } = req.params;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('AuctionID', sql.Int, id)
      .query(`
        SELECT 
          a.*,
          p.ProductName,
          p.ProductNameOromoo,
          p.Description,
          p.DescriptionOromoo,
          p.Brand,
          p.Condition,
          c.CategoryName,
          c.CategoryNameOromoo,
          s.SellerID,
          s.BusinessName,
          s.BusinessNameOromoo,
          s.Rating AS SellerRating,
          s.City,
          s.Region,
          DATEDIFF(SECOND, GETDATE(), a.EndTime) AS SecondsRemaining,
          CASE 
            WHEN a.CurrentBid IS NULL THEN a.StartingPrice + a.MinimumBidIncrement
            ELSE a.CurrentBid + a.MinimumBidIncrement
          END AS NextMinimumBid,
          (SELECT COUNT(*) FROM Bids WHERE AuctionID = a.AuctionID) AS TotalBids
        FROM Auctions a
        INNER JOIN Products p ON a.ProductID = p.ProductID
        INNER JOIN Categories c ON p.CategoryID = c.CategoryID
        INNER JOIN Seller_Profiles s ON a.SellerID = s.SellerID
        WHERE a.AuctionID = @AuctionID
      `);

    if (result.recordset.length === 0) {
      return res.error('auction.notFound', 404);
    }

    const auction = result.recordset[0];

    // Get product images
    const imagesResult = await pool.request()
      .input('ProductID', sql.Int, auction.ProductID)
      .query('SELECT ImageURL, IsPrimary FROM Product_Images WHERE ProductID = @ProductID ORDER BY IsPrimary DESC, ImageOrder');

    auction.images = imagesResult.recordset;

    // Update view count
    await pool.request()
      .input('AuctionID', sql.Int, id)
      .query('UPDATE Auctions SET ViewCount = ViewCount + 1 WHERE AuctionID = @AuctionID');

    return res.json({
      success: true,
      data: req.transformBilingual(auction)
    });
  } catch (error) {
    console.error('Error fetching auction:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Place a bid on auction
 * POST /api/auctions/:id/bid
 */
async function placeBid(req, res) {
  const { id } = req.params;
  const { bidAmount } = req.body;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Call stored procedure
    const result = await pool.request()
      .input('AuctionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .input('BidAmount', sql.Decimal(18, 2), bidAmount)
      .input('IPAddress', sql.NVarChar(50), req.ip)
      .output('Success', sql.Bit)
      .output('Message', sql.NVarChar(500))
      .execute('sp_PlaceBid');

    const success = result.output.Success;
    const message = result.output.Message;

    if (!success) {
      return res.status(400).json({
        success: false,
        error: message
      });
    }

    // Create notification for previous highest bidder
    const previousBidder = await pool.request()
      .input('AuctionID', sql.Int, id)
      .input('CurrentUserID', sql.Int, userId)
      .query(`
        SELECT TOP 1 UserID 
        FROM Bids 
        WHERE AuctionID = @AuctionID 
          AND UserID != @CurrentUserID 
          AND BidStatus = 'Outbid'
        ORDER BY BidTime DESC
      `);

    if (previousBidder.recordset.length > 0) {
      await pool.request()
        .input('UserID', sql.Int, previousBidder.recordset[0].UserID)
        .input('Title', sql.NVarChar(255), 'You have been outbid')
        .input('TitleOromoo', sql.NVarChar(255), 'Gatii kee ol irra darbe')
        .input('Message', sql.NVarChar(sql.MAX), `Your bid has been outbid on auction #${id}`)
        .input('MessageOromoo', sql.NVarChar(sql.MAX), `Gatii kee caalbaasii #${id} irratti ol irra darbe`)
        .input('Type', sql.NVarChar(50), 'Auction')
        .input('EntityID', sql.Int, id)
        .query(`
          INSERT INTO Notifications (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, RelatedEntityType, RelatedEntityID)
          VALUES (@UserID, @Type, @Title, @TitleOromoo, @Message, @MessageOromoo, 'Auction', @EntityID)
        `);
    }

    return res.success(
      { bidAmount, auctionId: id },
      'auction.bidPlaced'
    );
  } catch (error) {
    console.error('Error placing bid:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get bid history for auction
 * GET /api/auctions/:id/bids
 */
async function getBidHistory(req, res) {
  const { id } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('AuctionID', sql.Int, id)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          b.BidID,
          b.BidAmount,
          b.BidStatus,
          b.BidTime,
          u.FirstName + ' ' + u.LastName AS BidderName,
          CASE WHEN b.UserID = @CurrentUserID THEN 1 ELSE 0 END AS IsMyBid
        FROM Bids b
        INNER JOIN Users u ON b.UserID = u.UserID
        WHERE b.AuctionID = @AuctionID
        ORDER BY b.BidAmount DESC, b.BidTime ASC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('AuctionID', sql.Int, id)
      .query('SELECT COUNT(*) AS Total FROM Bids WHERE AuctionID = @AuctionID');

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        bids: result.recordset,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching bid history:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get user's bids
 * GET /api/auctions/my-bids
 */
async function getMyBids(req, res) {
  const userId = req.user.userId;
  const { status = 'all', page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    let statusFilter = '';
    if (status === 'active') {
      statusFilter = "AND b.BidStatus = 'Active' AND a.AuctionStatus = 'Active'";
    } else if (status === 'won') {
      statusFilter = "AND b.BidStatus = 'Won'";
    } else if (status === 'lost') {
      statusFilter = "AND b.BidStatus IN ('Outbid', 'Lost')";
    }

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          b.BidID,
          b.BidAmount,
          b.BidStatus,
          b.BidTime,
          a.AuctionID,
          a.CurrentBid,
          a.AuctionStatus,
          a.EndTime,
          p.ProductName,
          p.ProductNameOromoo,
          s.BusinessName,
          s.BusinessNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImage,
          DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining
        FROM Bids b
        INNER JOIN Auctions a ON b.AuctionID = a.AuctionID
        INNER JOIN Products p ON a.ProductID = p.ProductID
        INNER JOIN Seller_Profiles s ON a.SellerID = s.SellerID
        WHERE b.UserID = @UserID ${statusFilter}
        ORDER BY b.BidTime DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query(`SELECT COUNT(*) AS Total FROM Bids b INNER JOIN Auctions a ON b.AuctionID = a.AuctionID WHERE b.UserID = @UserID ${statusFilter}`);

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        bids: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching user bids:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get seller's auctions
 * GET /api/auctions/my-auctions
 */
async function getSellerAuctions(req, res) {
  const userId = req.user.userId;
  const { status = 'all', page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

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

    let statusFilter = '';
    if (status === 'active') {
      statusFilter = "AND a.AuctionStatus = 'Active'";
    } else if (status === 'scheduled') {
      statusFilter = "AND a.AuctionStatus = 'Scheduled'";
    } else if (status === 'closed') {
      statusFilter = "AND a.AuctionStatus = 'Closed'";
    }

    const result = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          a.*,
          p.ProductName,
          p.ProductNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImage,
          DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining
        FROM Auctions a
        INNER JOIN Products p ON a.ProductID = p.ProductID
        WHERE a.SellerID = @SellerID ${statusFilter}
        ORDER BY a.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .query(`SELECT COUNT(*) AS Total FROM Auctions WHERE SellerID = @SellerID ${statusFilter}`);

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        auctions: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller auctions:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Cancel auction (seller only, before any bids)
 * DELETE /api/auctions/:id
 */
async function cancelAuction(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership and check if cancellable
    const auctionCheck = await pool.request()
      .input('AuctionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT a.AuctionID, a.TotalBids, a.AuctionStatus
        FROM Auctions a
        INNER JOIN Seller_Profiles s ON a.SellerID = s.SellerID
        WHERE a.AuctionID = @AuctionID AND s.UserID = @UserID
      `);

    if (auctionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const auction = auctionCheck.recordset[0];

    if (auction.TotalBids > 0) {
      return res.error('auction.cannotCancelWithBids', 400);
    }

    if (auction.AuctionStatus === 'Closed') {
      return res.error('auction.alreadyClosed', 400);
    }

    // Cancel auction
    await pool.request()
      .input('AuctionID', sql.Int, id)
      .query("UPDATE Auctions SET AuctionStatus = 'Cancelled', UpdatedAt = GETDATE() WHERE AuctionID = @AuctionID");

    return res.success(null, 'auction.cancelled');
  } catch (error) {
    console.error('Error cancelling auction:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Process auction closure (automated job or manual trigger)
 * POST /api/auctions/process-closures
 */
async function processAuctionClosures(req, res) {
  try {
    const pool = await getPool();

    // Get auctions that need to be closed
    const auctionsToClose = await pool.request()
      .query(`
        SELECT AuctionID 
        FROM Auctions 
        WHERE AuctionStatus = 'Active' 
          AND EndTime <= GETDATE()
      `);

    let closedCount = 0;

    for (const auction of auctionsToClose.recordset) {
      try {
        await pool.request()
          .input('AuctionID', sql.Int, auction.AuctionID)
          .execute('sp_CloseAuction');
        
        closedCount++;

        // Get auction details for notifications
        const auctionDetails = await pool.request()
          .input('AuctionID', sql.Int, auction.AuctionID)
          .query(`
            SELECT a.WinnerUserID, a.WinningBid, a.SellerID, p.ProductName, p.ProductNameOromoo
            FROM Auctions a
            INNER JOIN Products p ON a.ProductID = p.ProductID
            WHERE a.AuctionID = @AuctionID
          `);

        const details = auctionDetails.recordset[0];

        // Notify winner
        if (details.WinnerUserID) {
          await pool.request()
            .input('UserID', sql.Int, details.WinnerUserID)
            .input('Title', sql.NVarChar(255), 'Congratulations! You won an auction')
            .input('TitleOromoo', sql.NVarChar(255), 'Baga gammaddanii! Caalbaasii injifattan')
            .input('Message', sql.NVarChar(sql.MAX), `You won the auction for ${details.ProductName} with a bid of ${details.WinningBid} ETB`)
            .input('MessageOromoo', sql.NVarChar(sql.MAX), `Caalbaasii ${details.ProductNameOromoo || details.ProductName} gatii ${details.WinningBid} ETB'n injifattan`)
            .input('EntityID', sql.Int, auction.AuctionID)
            .query(`
              INSERT INTO Notifications (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, RelatedEntityType, RelatedEntityID)
              VALUES (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 'Auction', @EntityID)
            `);

          // Notify seller
          const sellerUser = await pool.request()
            .input('SellerID', sql.Int, details.SellerID)
            .query('SELECT UserID FROM Seller_Profiles WHERE SellerID = @SellerID');

          if (sellerUser.recordset.length > 0) {
            await pool.request()
              .input('UserID', sql.Int, sellerUser.recordset[0].UserID)
              .input('Title', sql.NVarChar(255), 'Your auction has ended')
              .input('TitleOromoo', sql.NVarChar(255), 'Caalbaasiin kee xumurame')
              .input('Message', sql.NVarChar(sql.MAX), `Your auction for ${details.ProductName} has ended with a winning bid of ${details.WinningBid} ETB`)
              .input('MessageOromoo', sql.NVarChar(sql.MAX), `Caalbaasiin kee ${details.ProductNameOromoo || details.ProductName} gatii injifataa ${details.WinningBid} ETB'n xumurame`)
              .input('EntityID', sql.Int, auction.AuctionID)
              .query(`
                INSERT INTO Notifications (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, RelatedEntityType, RelatedEntityID)
                VALUES (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 'Auction', @EntityID)
              `);
          }
        }
      } catch (error) {
        console.error(`Error closing auction ${auction.AuctionID}:`, error);
      }
    }

    return res.json({
      success: true,
      data: {
        closedCount,
        totalProcessed: auctionsToClose.recordset.length
      }
    });
  } catch (error) {
    console.error('Error processing auction closures:', error);
    return res.error('error.serverError', 500);
  }
}

module.exports = {
  createAuction,
  getAuctions,
  getActiveAuctions,
  getAuctionById,
  placeBid,
  getBidHistory,
  getMyBids,
  getSellerAuctions,
  cancelAuction,
  processAuctionClosures
};
