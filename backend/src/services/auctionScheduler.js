/**
 * BIDORA Auction Scheduler Service
 * Automatically closes auctions and updates statuses
 */

const { getPool } = require('../config/db');
const sql = require('mssql');

let auctionClosureInterval = null;
let statusUpdateInterval = null;

/**
 * Process auctions that have ended
 */
async function processAuctionClosures() {
  try {
    const pool = await getPool();

    // Get auctions that need to be closed
    const auctionsToClose = await pool.request()
      .query(`
        SELECT AuctionID, ProductID, SellerID
        FROM Auctions 
        WHERE AuctionStatus = 'Active' 
          AND EndTime <= GETDATE()
      `);

    console.log(`[Auction Scheduler] Found ${auctionsToClose.recordset.length} auctions to close`);

    for (const auction of auctionsToClose.recordset) {
      try {
        // Close the auction using stored procedure
        await pool.request()
          .input('AuctionID', sql.Int, auction.AuctionID)
          .execute('sp_CloseAuction');

        console.log(`[Auction Scheduler] Closed auction ${auction.AuctionID}`);

        // Get auction details for notifications
        const auctionDetails = await pool.request()
          .input('AuctionID', sql.Int, auction.AuctionID)
          .query(`
            SELECT 
              a.WinnerUserID, 
              a.WinningBid, 
              a.SellerID, 
              p.ProductName, 
              p.ProductNameOromoo,
              p.ProductID
            FROM Auctions a
            INNER JOIN Products p ON a.ProductID = p.ProductID
            WHERE a.AuctionID = @AuctionID
          `);

        if (auctionDetails.recordset.length === 0) continue;

        const details = auctionDetails.recordset[0];

        // If there's a winner, send notifications
        if (details.WinnerUserID) {
          // Notify winner
          await pool.request()
            .input('UserID', sql.Int, details.WinnerUserID)
            .input('Title', sql.NVarChar(255), 'Congratulations! You won an auction')
            .input('TitleOromoo', sql.NVarChar(255), 'Baga gammaddanii! Caalbaasii injifattan')
            .input('Message', sql.NVarChar(sql.MAX), 
              `You won the auction for "${details.ProductName}" with a bid of ${details.WinningBid} ETB. Please proceed with payment.`)
            .input('MessageOromoo', sql.NVarChar(sql.MAX), 
              `Caalbaasii "${details.ProductNameOromoo || details.ProductName}" gatii ${details.WinningBid} ETB'n injifattan. Mee kaffaltii raawwadhu.`)
            .input('EntityID', sql.Int, auction.AuctionID)
            .input('Priority', sql.NVarChar(20), 'High')
            .query(`
              INSERT INTO Notifications 
                (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
                 RelatedEntityType, RelatedEntityID, Priority)
              VALUES 
                (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 
                 'Auction', @EntityID, @Priority)
            `);

          // Notify seller
          const sellerUser = await pool.request()
            .input('SellerID', sql.Int, details.SellerID)
            .query('SELECT UserID FROM Seller_Profiles WHERE SellerID = @SellerID');

          if (sellerUser.recordset.length > 0) {
            await pool.request()
              .input('UserID', sql.Int, sellerUser.recordset[0].UserID)
              .input('Title', sql.NVarChar(255), 'Your auction has ended successfully')
              .input('TitleOromoo', sql.NVarChar(255), 'Caalbaasiin kee milkaa\'inaan xumurame')
              .input('Message', sql.NVarChar(sql.MAX), 
                `Your auction for "${details.ProductName}" has ended with a winning bid of ${details.WinningBid} ETB.`)
              .input('MessageOromoo', sql.NVarChar(sql.MAX), 
                `Caalbaasiin kee "${details.ProductNameOromoo || details.ProductName}" gatii injifataa ${details.WinningBid} ETB'n xumurame.`)
              .input('EntityID', sql.Int, auction.AuctionID)
              .input('Priority', sql.NVarChar(20), 'High')
              .query(`
                INSERT INTO Notifications 
                  (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
                   RelatedEntityType, RelatedEntityID, Priority)
                VALUES 
                  (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 
                   'Auction', @EntityID, @Priority)
              `);
          }

          console.log(`[Auction Scheduler] Sent notifications for auction ${auction.AuctionID}`);
        } else {
          // No winner - notify seller
          const sellerUser = await pool.request()
            .input('SellerID', sql.Int, details.SellerID)
            .query('SELECT UserID FROM Seller_Profiles WHERE SellerID = @SellerID');

          if (sellerUser.recordset.length > 0) {
            await pool.request()
              .input('UserID', sql.Int, sellerUser.recordset[0].UserID)
              .input('Title', sql.NVarChar(255), 'Your auction ended without bids')
              .input('TitleOromoo', sql.NVarChar(255), 'Caalbaasiin kee gatii malee xumurame')
              .input('Message', sql.NVarChar(sql.MAX), 
                `Your auction for "${details.ProductName}" has ended without receiving any bids.`)
              .input('MessageOromoo', sql.NVarChar(sql.MAX), 
                `Caalbaasiin kee "${details.ProductNameOromoo || details.ProductName}" gatii tokko malee xumurame.`)
              .input('EntityID', sql.Int, auction.AuctionID)
              .query(`
                INSERT INTO Notifications 
                  (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
                   RelatedEntityType, RelatedEntityID)
                VALUES 
                  (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 
                   'Auction', @EntityID)
              `);
          }
        }
      } catch (error) {
        console.error(`[Auction Scheduler] Error processing auction ${auction.AuctionID}:`, error);
      }
    }

    if (auctionsToClose.recordset.length > 0) {
      console.log(`[Auction Scheduler] Successfully processed ${auctionsToClose.recordset.length} auction closures`);
    }
  } catch (error) {
    console.error('[Auction Scheduler] Error in processAuctionClosures:', error);
  }
}

/**
 * Update auction statuses (Scheduled -> Active)
 */
async function updateAuctionStatuses() {
  try {
    const pool = await getPool();

    // Update scheduled auctions that should now be active
    const result = await pool.request()
      .query(`
        UPDATE Auctions 
        SET AuctionStatus = 'Active', UpdatedAt = GETDATE()
        WHERE AuctionStatus = 'Scheduled' 
          AND StartTime <= GETDATE()
          AND EndTime > GETDATE()
      `);

    if (result.rowsAffected[0] > 0) {
      console.log(`[Auction Scheduler] Activated ${result.rowsAffected[0]} scheduled auctions`);
    }
  } catch (error) {
    console.error('[Auction Scheduler] Error in updateAuctionStatuses:', error);
  }
}

/**
 * Send reminder notifications for auctions ending soon
 */
async function sendAuctionReminders() {
  try {
    const pool = await getPool();

    // Get auctions ending in next 30 minutes
    const endingSoon = await pool.request()
      .query(`
        SELECT DISTINCT
          a.AuctionID,
          a.ProductID,
          b.UserID,
          p.ProductName,
          p.ProductNameOromoo,
          DATEDIFF(MINUTE, GETDATE(), a.EndTime) AS MinutesRemaining
        FROM Auctions a
        INNER JOIN Bids b ON a.AuctionID = b.AuctionID AND b.BidStatus = 'Active'
        INNER JOIN Products p ON a.ProductID = p.ProductID
        WHERE a.AuctionStatus = 'Active'
          AND DATEDIFF(MINUTE, GETDATE(), a.EndTime) BETWEEN 25 AND 30
          AND NOT EXISTS (
            SELECT 1 FROM Notifications 
            WHERE UserID = b.UserID 
              AND RelatedEntityID = a.AuctionID 
              AND Message LIKE '%ending soon%'
              AND CreatedAt > DATEADD(HOUR, -1, GETDATE())
          )
      `);

    for (const auction of endingSoon.recordset) {
      try {
        await pool.request()
          .input('UserID', sql.Int, auction.UserID)
          .input('Title', sql.NVarChar(255), 'Auction ending soon!')
          .input('TitleOromoo', sql.NVarChar(255), 'Caalbaasiin dafee xumura!')
          .input('Message', sql.NVarChar(sql.MAX), 
            `The auction for "${auction.ProductName}" is ending in ${auction.MinutesRemaining} minutes!`)
          .input('MessageOromoo', sql.NVarChar(sql.MAX), 
            `Caalbaasiin "${auction.ProductNameOromoo || auction.ProductName}" daqiiqaa ${auction.MinutesRemaining} keessatti xumura!`)
          .input('EntityID', sql.Int, auction.AuctionID)
          .input('Priority', sql.NVarChar(20), 'High')
          .query(`
            INSERT INTO Notifications 
              (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
               RelatedEntityType, RelatedEntityID, Priority)
            VALUES 
              (@UserID, 'Auction', @Title, @TitleOromoo, @Message, @MessageOromoo, 
               'Auction', @EntityID, @Priority)
          `);
      } catch (error) {
        console.error(`[Auction Scheduler] Error sending reminder for auction ${auction.AuctionID}:`, error);
      }
    }

    if (endingSoon.recordset.length > 0) {
      console.log(`[Auction Scheduler] Sent ${endingSoon.recordset.length} auction reminders`);
    }
  } catch (error) {
    console.error('[Auction Scheduler] Error in sendAuctionReminders:', error);
  }
}

/**
 * Start the auction scheduler
 */
function startAuctionScheduler() {
  console.log('[Auction Scheduler] Starting auction scheduler service...');

  // Check for auction closures every 1 minute
  auctionClosureInterval = setInterval(async () => {
    await processAuctionClosures();
  }, 60 * 1000); // 60 seconds

  // Update auction statuses every 30 seconds
  statusUpdateInterval = setInterval(async () => {
    await updateAuctionStatuses();
  }, 30 * 1000); // 30 seconds

  // Send reminders every 5 minutes
  const reminderInterval = setInterval(async () => {
    await sendAuctionReminders();
  }, 5 * 60 * 1000); // 5 minutes

  // Run immediately on start
  processAuctionClosures();
  updateAuctionStatuses();

  console.log('[Auction Scheduler] Auction scheduler started successfully');

  return {
    auctionClosureInterval,
    statusUpdateInterval,
    reminderInterval
  };
}

/**
 * Stop the auction scheduler
 */
function stopAuctionScheduler() {
  console.log('[Auction Scheduler] Stopping auction scheduler service...');
  
  if (auctionClosureInterval) {
    clearInterval(auctionClosureInterval);
    auctionClosureInterval = null;
  }
  
  if (statusUpdateInterval) {
    clearInterval(statusUpdateInterval);
    statusUpdateInterval = null;
  }

  console.log('[Auction Scheduler] Auction scheduler stopped');
}

module.exports = {
  startAuctionScheduler,
  stopAuctionScheduler,
  processAuctionClosures,
  updateAuctionStatuses
};
