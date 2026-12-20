/**
 * BIDORA Auction Routes
 * Routes for auction management and bidding
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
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
} = require('../controllers/auctionController');

router.get('/', getAuctions);

/**
 * GET /api/auctions/active
 * Get all active auctions (public)
 */
router.get('/active', getActiveAuctions);

/**
 * GET /api/auctions/my-bids
 * Get user's bids (authenticated)
 */
router.get('/my-bids', authenticate, getMyBids);

/**
 * GET /api/auctions/my-auctions
 * Get seller's auctions (authenticated seller)
 */
router.get('/my-auctions', authenticate, getSellerAuctions);

/**
 * POST /api/auctions
 * Create new auction (authenticated seller)
 */
router.post('/', authenticate, createAuction);

/**
 * GET /api/auctions/:id
 * Get auction details (public)
 */
router.get('/:id', getAuctionById);

/**
 * POST /api/auctions/:id/bid
 * Place bid on auction (authenticated)
 */
router.post('/:id/bid', authenticate, placeBid);

/**
 * GET /api/auctions/:id/bids
 * Get bid history for auction (public)
 */
router.get('/:id/bids', getBidHistory);

/**
 * DELETE /api/auctions/:id
 * Cancel auction (authenticated seller, no bids only)
 */
router.delete('/:id', authenticate, cancelAuction);

/**
 * POST /api/auctions/process-closures
 * Process auction closures (automated/admin)
 * This should ideally be called by a scheduled job
 */
router.post('/process-closures', processAuctionClosures);

module.exports = router;
