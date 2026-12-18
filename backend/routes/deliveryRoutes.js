const express = require('express');
const {
  listProviders,
  assignDelivery,
  assignedDeliveries,
  updateDeliveryStatus,
  trackByOrder,
  confirmReceipt,
} = require('../controllers/deliveryController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/providers', authenticate, listProviders);
router.get('/assigned', authenticate, authorizeRoles('delivery_provider', 'seller', 'admin'), assignedDeliveries);
router.get('/order/:orderId', authenticate, trackByOrder);

router.post('/', authenticate, authorizeRoles('seller', 'admin'), assignDelivery);
router.put('/:id/status', authenticate, authorizeRoles('seller', 'delivery_provider', 'admin'), updateDeliveryStatus);
router.post('/:id/confirm', authenticate, confirmReceipt);

module.exports = router;
