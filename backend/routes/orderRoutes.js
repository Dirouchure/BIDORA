const express = require('express');
const {
  placeOrder,
  myOrders,
  sellerOrders,
  getOrder,
  updateStatus,
  cancelOrder,
} = require('../controllers/orderController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, placeOrder);
router.get('/', authenticate, myOrders);
router.get('/seller', authenticate, authorizeRoles('seller', 'admin'), sellerOrders);
router.get('/:id', authenticate, getOrder);
router.put('/:id/status', authenticate, authorizeRoles('seller', 'admin'), updateStatus);
router.post('/:id/cancel', authenticate, cancelOrder);

module.exports = router;
