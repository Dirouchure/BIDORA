const express = require('express');
const {
  availableProviders,
  initiatePayment,
  getPayment,
  verifyPayment,
  providerCallback,
  simulateMockPayment,
  paymentHistory,
} = require('../controllers/paymentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/providers', authenticate, availableProviders); // above '/:reference'
router.get('/', authenticate, paymentHistory);
router.post('/initiate', authenticate, authorizeRoles('buyer'), initiatePayment);
router.post('/callback/:provider', providerCallback); // public: providers call this
router.post('/mock/:reference/simulate', authenticate, authorizeRoles('buyer'), simulateMockPayment);
router.get('/:reference', authenticate, getPayment);
router.post('/:reference/verify', authenticate, authorizeRoles('buyer'), verifyPayment);

module.exports = router;