/**
 * BIDORA Auction Scheduler Service
 * Automatically activates scheduled auctions and closes expired auctions.
 */

const { processAuctionClosures } = require('../controllers/auctionController');

let closureInterval = null;

function startAuctionScheduler() {
  if (closureInterval) return;

  closureInterval = setInterval(() => {
    processAuctionClosures().catch((err) => {
      console.error('Scheduled auction check failed:', err.message);
    });
  }, 60 * 1000);
}

function stopAuctionScheduler() {
  if (closureInterval) {
    clearInterval(closureInterval);
    closureInterval = null;
  }
}

module.exports = {
  startAuctionScheduler,
  stopAuctionScheduler,
  processAuctionClosures,
};
