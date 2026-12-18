/**
 * BIDORA Auction Controller (Unified PascalCase SSMS Schema)
 * Supports genuine product auctions, bidding, bid history, and closure.
 */

const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch {
    /* already rolled back */
  }
}

/**
 * Sync auction statuses with current server time so scheduled/expired auctions stay accurate
 */
async function syncAuctionTimes(pool) {
  await pool.request().query(`
    IF OBJECT_ID('Auctions', 'U') IS NOT NULL
    BEGIN
      UPDATE Auctions
      SET AuctionStatus = 'Active', UpdatedAt = GETDATE()
      WHERE AuctionStatus = 'Scheduled' AND StartTime <= GETDATE() AND EndTime > GETDATE();
    END
  `);
}

/**
 * List auctions with optional status filter: active | upcoming | closed | all
 * GET /api/auctions  or  GET /api/auctions/active
 */
async function listAuctions(req, res) {
  const statusParam = String(req.query.status || (req.path.includes('active') ? 'active' : 'active')).toLowerCase();

  try {
    const pool = await getPool();
    await syncAuctionTimes(pool);

    let where = "a.AuctionStatus = 'Active'";
    if (statusParam === 'upcoming' || statusParam === 'scheduled') {
      where = "a.AuctionStatus = 'Scheduled'";
    } else if (statusParam === 'closed' || statusParam === 'ended') {
      where = "a.AuctionStatus = 'Closed'";
    } else if (statusParam === 'all') {
      where = "a.AuctionStatus <> 'Cancelled'";
    }

    const r = await pool.request().query(`
      SELECT
        a.AuctionID,
        a.ProductID,
        a.SellerID,
        a.StartingPrice,
        a.ReservePrice,
        a.CurrentBid,
        a.MinimumBidIncrement,
        a.StartTime,
        a.EndTime,
        a.AuctionStatus,
        a.WinnerUserID,
        a.WinningBid,
        a.TotalBids,
        a.BuyNowPrice,
        p.ProductName,
        p.ProductNameOromoo,
        p.Description,
        p.ImageURL,
        p.Condition,
        c.CategoryName,
        u.FullName AS SellerName,
        w.FullName AS WinnerName,
        CASE
          WHEN a.CurrentBid IS NULL THEN a.StartingPrice
          ELSE a.CurrentBid + ISNULL(a.MinimumBidIncrement, 10)
        END AS NextMinimumBid
      FROM Auctions a
      INNER JOIN Products p ON a.ProductID = p.ProductID
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN Users u ON a.SellerID = u.UserID
      LEFT JOIN Users w ON a.WinnerUserID = w.UserID
      WHERE ${where}
      ORDER BY a.EndTime ASC, a.AuctionID DESC
    `);

    res.json({ success: true, auctions: r.recordset, count: r.recordset.length });
  } catch (err) {
    console.error('listAuctions error:', err);
    res.status(500).json({ success: false, error: 'Failed to load auctions', message: err.message });
  }
}

/**
 * Create a genuine auction for a seller's product (FR-066..FR-068)
 * POST /api/auctions
 */
async function createAuction(req, res) {
  const b = req.body || {};
  const productId = parseInt(b.productId || b.ProductID, 10);
  const startingPrice = Number(b.startingPrice || b.StartingPrice);
  const increment = Number(b.minimumBidIncrement || b.MinimumBidIncrement || 50);
  const reservePrice = b.reservePrice || b.ReservePrice ? Number(b.reservePrice || b.ReservePrice) : null;
  const buyNowPrice = b.buyNowPrice || b.BuyNowPrice ? Number(b.buyNowPrice || b.BuyNowPrice) : null;
  const startTime = b.startTime || b.StartTime ? new Date(b.startTime || b.StartTime) : new Date();
  const endTime = new Date(b.endTime || b.EndTime);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ success: false, error: 'Please select a valid product' });
  }
  if (!Number.isFinite(startingPrice) || startingPrice <= 0) {
    return res.status(400).json({ success: false, error: 'Starting bid price must be greater than 0 ETB' });
  }
  if (!Number.isFinite(increment) || increment <= 0) {
    return res.status(400).json({ success: false, error: 'Minimum bid increment must be greater than 0' });
  }
  if (Number.isNaN(endTime.getTime()) || endTime <= startTime) {
    return res.status(400).json({ success: false, error: 'End time must be after start time' });
  }

  try {
    const pool = await getPool();
    const userId = req.user.UserID;
    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';

    const pRes = await pool
      .request()
      .input('ProductID', sql.Int, productId)
      .query(`
        SELECT ProductID, SellerID, StockQuantity, IsActive
        FROM Products
        WHERE ProductID = @ProductID AND IsActive = 1
      `);

    const product = pRes.recordset[0];
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    if (!isAdmin && product.SellerID !== userId) {
      return res.status(403).json({ success: false, error: 'You can only auction your own products' });
    }
    if (product.StockQuantity < 1) {
      return res.status(400).json({ success: false, error: 'Product must be in stock to create an auction' });
    }

    const dup = await pool
      .request()
      .input('ProductID', sql.Int, productId)
      .query("SELECT AuctionID FROM Auctions WHERE ProductID = @ProductID AND AuctionStatus IN ('Scheduled', 'Active')");
    if (dup.recordset.length > 0) {
      return res.status(409).json({ success: false, error: 'This product already has an active or scheduled auction' });
    }

    const initialStatus = startTime <= new Date() ? 'Active' : 'Scheduled';

    const ins = await pool
      .request()
      .input('ProductID', sql.Int, productId)
      .input('SellerID', sql.Int, product.SellerID)
      .input('StartingPrice', sql.Decimal(12, 2), startingPrice)
      .input('ReservePrice', sql.Decimal(12, 2), reservePrice)
      .input('Increment', sql.Decimal(12, 2), increment)
      .input('StartTime', sql.DateTime2, startTime)
      .input('EndTime', sql.DateTime2, endTime)
      .input('BuyNowPrice', sql.Decimal(12, 2), buyNowPrice)
      .input('Status', sql.NVarChar(20), initialStatus)
      .query(`
        INSERT INTO Auctions (
          ProductID, SellerID, StartingPrice, ReservePrice, MinimumBidIncrement,
          StartTime, EndTime, BuyNowPrice, AuctionStatus
        )
        OUTPUT INSERTED.*
        VALUES (
          @ProductID, @SellerID, @StartingPrice, @ReservePrice, @Increment,
          @StartTime, @EndTime, @BuyNowPrice, @Status
        )
      `);

    res.status(201).json({
      success: true,
      message: 'Auction created successfully',
      auction: ins.recordset[0],
    });
  } catch (err) {
    console.error('createAuction error:', err);
    res.status(500).json({ success: false, error: 'Failed to create auction', message: err.message });
  }
}

/**
 * Get single auction with bid history
 */
async function getAuctionById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid auction ID' });
  }

  try {
    const pool = await getPool();
    await syncAuctionTimes(pool);

    const r = await pool
      .request()
      .input('AuctionID', sql.Int, id)
      .query(`
        SELECT a.*, p.ProductName, p.ProductNameOromoo, p.Description, p.ImageURL, p.Condition,
               c.CategoryName, u.FullName AS SellerName, w.FullName AS WinnerName,
               CASE
                 WHEN a.CurrentBid IS NULL THEN a.StartingPrice
                 ELSE a.CurrentBid + ISNULL(a.MinimumBidIncrement, 10)
               END AS NextMinimumBid
        FROM Auctions a
        INNER JOIN Products p ON a.ProductID = p.ProductID
        LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
        LEFT JOIN Users u ON a.SellerID = u.UserID
        LEFT JOIN Users w ON a.WinnerUserID = w.UserID
        WHERE a.AuctionID = @AuctionID
      `);

    if (r.recordset.length === 0) {
      return res.status(404).json({ success: false, error: 'Auction not found' });
    }

    const bids = await pool
      .request()
      .input('AuctionID', sql.Int, id)
      .query(`
        SELECT b.BidID, b.AuctionID, b.UserID, b.BidAmount, b.BidStatus, b.CreatedAt, u.FullName AS BidderName
        FROM Bids b
        INNER JOIN Users u ON b.UserID = u.UserID
        WHERE b.AuctionID = @AuctionID
        ORDER BY b.BidAmount DESC, b.CreatedAt DESC
      `);

    res.json({ success: true, auction: r.recordset[0], bids: bids.recordset });
  } catch (err) {
    console.error('getAuctionById error:', err);
    res.status(500).json({ success: false, error: 'Failed to load auction' });
  }
}

/**
 * Place a valid bid on an active auction (FR-069..FR-074, BR-009, BR-011)
 */
async function placeBid(req, res) {
  const auctionId = parseInt(req.params.id, 10);
  const bidAmount = Number(req.body?.bidAmount ?? req.body?.amount);

  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid auction ID' });
  }
  if (!Number.isFinite(bidAmount) || bidAmount <= 0) {
    return res.status(400).json({ success: false, error: 'Valid bid amount is required' });
  }

  try {
    const pool = await getPool();
    await syncAuctionTimes(pool);

    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const aRes = await new sql.Request(tx)
        .input('AuctionID', sql.Int, auctionId)
        .query(`
          SELECT a.*, p.ProductName
          FROM Auctions a WITH (UPDLOCK, ROWLOCK)
          INNER JOIN Products p ON p.ProductID = a.ProductID
          WHERE a.AuctionID = @AuctionID
        `);

      const auction = aRes.recordset[0];
      if (!auction) {
        await safeRollback(tx);
        return res.status(404).json({ success: false, error: 'Auction not found' });
      }
      if (auction.AuctionStatus !== 'Active' || new Date(auction.EndTime) <= new Date()) {
        await safeRollback(tx);
        return res.status(400).json({ success: false, error: 'This auction is not currently active' });
      }
      if (auction.SellerID === req.user.UserID) {
        await safeRollback(tx);
        return res.status(403).json({ success: false, error: 'Sellers cannot bid on their own auction' });
      }

      const increment = Number(auction.MinimumBidIncrement || 10);
      const minRequired =
        auction.CurrentBid === null || auction.CurrentBid === undefined
          ? Number(auction.StartingPrice)
          : Number(auction.CurrentBid) + increment;

      if (bidAmount < minRequired) {
        await safeRollback(tx);
        return res.status(400).json({
          success: false,
          error: `Bid must be at least ${minRequired} ETB`,
        });
      }

      // Find previous highest bidder to notify if outbid
      const prevTop = await new sql.Request(tx)
        .input('AuctionID', sql.Int, auctionId)
        .query("SELECT TOP 1 UserID FROM Bids WHERE AuctionID = @AuctionID AND BidStatus = 'Active' ORDER BY BidAmount DESC");
      const previousBidderId = prevTop.recordset[0]?.UserID;

      await new sql.Request(tx)
        .input('AuctionID', sql.Int, auctionId)
        .query("UPDATE Bids SET BidStatus = 'Outbid' WHERE AuctionID = @AuctionID AND BidStatus = 'Active'");

      const bidIns = await new sql.Request(tx)
        .input('AuctionID', sql.Int, auctionId)
        .input('UserID', sql.Int, req.user.UserID)
        .input('BidAmount', sql.Decimal(12, 2), bidAmount)
        .query(`
          INSERT INTO Bids (AuctionID, UserID, BidAmount, BidStatus)
          OUTPUT INSERTED.*
          VALUES (@AuctionID, @UserID, @BidAmount, 'Active')
        `);

      await new sql.Request(tx)
        .input('AuctionID', sql.Int, auctionId)
        .input('BidAmount', sql.Decimal(12, 2), bidAmount)
        .input('WinnerUserID', sql.Int, req.user.UserID)
        .query(`
          UPDATE Auctions
          SET CurrentBid = @BidAmount,
              WinnerUserID = @WinnerUserID,
              TotalBids = ISNULL(TotalBids, 0) + 1,
              IsReserveMet = CASE WHEN ReservePrice IS NULL OR @BidAmount >= ReservePrice THEN 1 ELSE 0 END,
              UpdatedAt = GETDATE()
          WHERE AuctionID = @AuctionID
        `);

      if (previousBidderId && previousBidderId !== req.user.UserID) {
        await notify(
          previousBidderId,
          'Auction',
          'You have been outbid',
          `A higher bid of ${bidAmount} ETB was placed on "${auction.ProductName}".`,
          { type: 'auction', id: auctionId },
          tx
        );
      }

      await notify(
        auction.SellerID,
        'Auction',
        'New bid placed',
        `A bid of ${bidAmount} ETB was placed on "${auction.ProductName}".`,
        { type: 'auction', id: auctionId },
        tx
      );

      await tx.commit();
      res.status(201).json({
        success: true,
        message: 'Bid placed successfully',
        bid: bidIns.recordset[0],
        currentBid: bidAmount,
      });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error('placeBid error:', err);
    res.status(500).json({ success: false, error: 'Failed to place bid', message: err.message });
  }
}

async function getBidHistory(req, res) {
  const auctionId = parseInt(req.params.id, 10);
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid auction ID' });
  }
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('AuctionID', sql.Int, auctionId)
      .query(`
        SELECT b.BidID, b.AuctionID, b.UserID, b.BidAmount, b.BidStatus, b.CreatedAt, u.FullName AS BidderName
        FROM Bids b
        INNER JOIN Users u ON b.UserID = u.UserID
        WHERE b.AuctionID = @AuctionID
        ORDER BY b.BidAmount DESC, b.CreatedAt DESC
      `);
    res.json({ success: true, bids: r.recordset });
  } catch (err) {
    console.error('getBidHistory error:', err);
    res.status(500).json({ success: false, error: 'Failed to load bid history' });
  }
}

async function getMyBids(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT b.*, a.AuctionStatus, a.CurrentBid, a.EndTime, p.ProductName, p.ImageURL
        FROM Bids b
        INNER JOIN Auctions a ON b.AuctionID = a.AuctionID
        INNER JOIN Products p ON a.ProductID = p.ProductID
        WHERE b.UserID = @UserID
        ORDER BY b.CreatedAt DESC
      `);
    res.json({ success: true, bids: r.recordset });
  } catch (err) {
    console.error('getMyBids error:', err);
    res.status(500).json({ success: false, error: 'Failed to load your bids' });
  }
}

async function getSellerAuctions(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('SellerID', sql.Int, req.user.UserID)
      .query(`
        SELECT a.*, p.ProductName, p.ImageURL, w.FullName AS WinnerName
        FROM Auctions a
        INNER JOIN Products p ON a.ProductID = p.ProductID
        LEFT JOIN Users w ON a.WinnerUserID = w.UserID
        WHERE a.SellerID = @SellerID
        ORDER BY a.CreatedAt DESC
      `);
    res.json({ success: true, auctions: r.recordset });
  } catch (err) {
    console.error('getSellerAuctions error:', err);
    res.status(500).json({ success: false, error: 'Failed to load seller auctions' });
  }
}

async function cancelAuction(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid auction ID' });
  }
  try {
    const pool = await getPool();
    const aRes = await pool
      .request()
      .input('AuctionID', sql.Int, id)
      .query('SELECT AuctionID, SellerID, TotalBids, AuctionStatus FROM Auctions WHERE AuctionID = @AuctionID');
    const a = aRes.recordset[0];
    if (!a) return res.status(404).json({ success: false, error: 'Auction not found' });

    const isAdmin = req.user.roles?.includes('admin') || req.user.role === 'admin';
    if (!isAdmin && a.SellerID !== req.user.UserID) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    if (a.TotalBids > 0 && !isAdmin) {
      return res.status(400).json({ success: false, error: 'Cannot cancel an auction that already has bids' });
    }

    await pool
      .request()
      .input('AuctionID', sql.Int, id)
      .query("UPDATE Auctions SET AuctionStatus = 'Cancelled', UpdatedAt = GETDATE() WHERE AuctionID = @AuctionID");
    res.json({ success: true, message: 'Auction cancelled' });
  } catch (err) {
    console.error('cancelAuction error:', err);
    res.status(500).json({ success: false, error: 'Failed to cancel auction' });
  }
}

async function processAuctionClosures() {
  try {
    const pool = await getPool();
    const tableCheck = await pool.request().query(`
      SELECT COUNT(*) AS TableExists
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_NAME = 'Auctions'
    `);
    if (tableCheck.recordset[0].TableExists === 0) return;

    await syncAuctionTimes(pool);

    const expired = await pool.request().query(`
      SELECT a.AuctionID, a.ProductID, a.SellerID, p.ProductName
      FROM Auctions a
      INNER JOIN Products p ON p.ProductID = a.ProductID
      WHERE a.AuctionStatus = 'Active' AND a.EndTime <= GETDATE()
    `);

    for (const a of expired.recordset) {
      const topBid = await pool
        .request()
        .input('AuctionID', sql.Int, a.AuctionID)
        .query('SELECT TOP 1 UserID, BidAmount FROM Bids WHERE AuctionID = @AuctionID ORDER BY BidAmount DESC, CreatedAt ASC');

      const winnerId = topBid.recordset[0]?.UserID || null;
      const winningBid = topBid.recordset[0]?.BidAmount || null;

      await pool
        .request()
        .input('AuctionID', sql.Int, a.AuctionID)
        .input('WinnerUserID', sql.Int, winnerId)
        .input('WinningBid', sql.Decimal(12, 2), winningBid)
        .query(`
          UPDATE Auctions
          SET AuctionStatus = 'Closed',
              WinnerUserID = @WinnerUserID,
              WinningBid = @WinningBid,
              ClosedAt = GETDATE(),
              UpdatedAt = GETDATE()
          WHERE AuctionID = @AuctionID AND AuctionStatus = 'Active'
        `);

      if (winnerId) {
        await notify(
          winnerId,
          'Auction',
          'You won the auction!',
          `Congratulations! You won "${a.ProductName}" with a bid of ${winningBid} ETB.`,
          { type: 'auction', id: a.AuctionID }
        );
        await notify(
          a.SellerID,
          'Auction',
          'Auction closed with a winner',
          `Your auction for "${a.ProductName}" closed at ${winningBid} ETB.`,
          { type: 'auction', id: a.AuctionID }
        );
      } else {
        await notify(
          a.SellerID,
          'Auction',
          'Auction ended without bids',
          `Your auction for "${a.ProductName}" ended with no bids.`,
          { type: 'auction', id: a.AuctionID }
        );
      }
    }
  } catch (err) {
    console.error('processAuctionClosures error:', err.message);
  }
}

module.exports = {
  listAuctions,
  createAuction,
  getAuctionById,
  placeBid,
  getBidHistory,
  getMyBids,
  getSellerAuctions,
  cancelAuction,
  processAuctionClosures,
};
