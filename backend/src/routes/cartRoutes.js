const express = require('express');
const {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
} = require('../controllers/cartController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// only logged-in buyers can use the cart
router.use(authenticate, authorizeRoles('buyer'));

router.get('/', getCart);
router.post('/items', addItem);
router.put('/items/:productId', updateItem);
router.delete('/items/:productId', removeItem);
router.delete('/', clearCart);

module.exports = router;