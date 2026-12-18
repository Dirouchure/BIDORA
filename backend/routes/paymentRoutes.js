const express = require('express');
const {
  availableProviders,
  initiatePayment,
  getPayment,
  verifyPayment,
  providerCallback,
  simulateMockPayment,
  paymentHistory,
  refundPayment,
} = require('../controllers/paymentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/providers', availableProviders);
router.get('/', authenticate, paymentHistory);
router.post('/initiate', authenticate, initiatePayment);
router.post('/callback/:provider', providerCallback);
router.post('/mock/:reference/simulate', authenticate, simulateMockPayment);
router.get('/:reference', authenticate, getPayment);
router.post('/:reference/verify', authenticate, verifyPayment);
router.post('/:reference/refund', authenticate, authorizeRoles('admin'), refundPayment);

module.exports = router;
