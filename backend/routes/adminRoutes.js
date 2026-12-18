const express = require('express');
const {
  getStats,
  listUsers,
  updateUserStatus,
  listSellers,
  verifySeller,
  listAllProducts,
  moderateProduct,
  listAllOrders,
  createReport,
  listReports,
  resolveReport,
  listLogs,
} = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Any logged-in user can submit a report (FR-121)
router.post('/reports', authenticate, createReport);

// Admin-only management endpoints
router.get('/stats', authenticate, authorizeRoles('admin'), getStats);
router.get('/users', authenticate, authorizeRoles('admin'), listUsers);
router.put('/users/:id/status', authenticate, authorizeRoles('admin'), updateUserStatus);
router.get('/sellers', authenticate, authorizeRoles('admin'), listSellers);
router.put('/sellers/:id/verify', authenticate, authorizeRoles('admin'), verifySeller);
router.get('/products', authenticate, authorizeRoles('admin'), listAllProducts);
router.put('/products/:id/status', authenticate, authorizeRoles('admin'), moderateProduct);
router.get('/orders', authenticate, authorizeRoles('admin'), listAllOrders);
router.get('/reports', authenticate, authorizeRoles('admin'), listReports);
router.put('/reports/:id', authenticate, authorizeRoles('admin'), resolveReport);
router.get('/logs', authenticate, authorizeRoles('admin'), listLogs);

module.exports = router;
