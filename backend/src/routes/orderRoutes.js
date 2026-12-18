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

router.post('/', authenticate, authorizeRoles('buyer'), placeOrder);
router.get('/', authenticate, authorizeRoles('buyer'), myOrders);
router.get('/seller', authenticate, authorizeRoles('seller'), sellerOrders); // above '/:id'
router.get('/:id', authenticate, getOrder);
router.put('/:id/status', authenticate, authorizeRoles('seller'), updateStatus);
router.post('/:id/cancel', authenticate, authorizeRoles('buyer'), cancelOrder);

module.exports = router;