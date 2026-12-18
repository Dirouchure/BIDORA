const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth');
const {
  listAuctions,
  createAuction,
  getAuctionById,
  placeBid,
  getBidHistory,
  getMyBids,
  getSellerAuctions,
  cancelAuction,
  processAuctionClosures,
} = require('../controllers/auctionController');

router.get('/', listAuctions);
router.get('/active', listAuctions);
router.get('/my-bids', authenticate, getMyBids);
router.get('/my-auctions', authenticate, getSellerAuctions);
router.post('/', authenticate, authorizeRoles('seller', 'admin'), createAuction);
router.post('/process-closures', async (req, res) => {
  await processAuctionClosures();
  res.json({ success: true, message: 'Auction closures processed' });
});
router.get('/:id', getAuctionById);
router.post('/:id/bid', authenticate, placeBid);
router.post('/:id/bids', authenticate, placeBid);
router.get('/:id/bids', getBidHistory);
router.delete('/:id', authenticate, cancelAuction);

module.exports = router;
