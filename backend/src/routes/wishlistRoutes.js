const express = require('express');
const { authenticate } = require('../middleware/auth');
const { listWishlist, addWishlist, removeWishlist } = require('../controllers/wishlistController');

const router = express.Router();
router.get('/', authenticate, listWishlist);
router.post('/', authenticate, addWishlist);
router.delete('/:productId', authenticate, removeWishlist);

module.exports = router;
