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

router.get('/providers', authenticate, authorizeRoles('seller'), listProviders);
router.get('/assigned', authenticate, authorizeRoles('delivery_provider'), assignedDeliveries);
router.get('/order/:orderId', authenticate, trackByOrder);

router.post('/', authenticate, authorizeRoles('seller'), assignDelivery);
router.put('/:id/status', authenticate, authorizeRoles('seller', 'delivery_provider'), updateDeliveryStatus);
router.post('/:id/confirm', authenticate, authorizeRoles('buyer'), confirmReceipt);

module.exports = router;