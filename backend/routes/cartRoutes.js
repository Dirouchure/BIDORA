const express = require('express');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require('../controllers/cartController');
const auth = require('../middleware/auth');

const router = express.Router();

// All cart routes require authentication
const authenticate = auth.authenticate;

// Cart routes - order matters! Specific routes before general ones
router.get('/', authenticate, getCart);                        // GET /api/cart
router.post('/', authenticate, addToCart);                     // POST /api/cart
router.delete('/clear', authenticate, clearCart);              // DELETE /api/cart/clear
router.put('/:itemId', authenticate, updateCartItem);          // PUT /api/cart/:itemId
router.delete('/:itemId', authenticate, removeFromCart);       // DELETE /api/cart/:itemId

module.exports = router;