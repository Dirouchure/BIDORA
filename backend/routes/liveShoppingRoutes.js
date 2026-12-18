/**
 * BIDORA Live Shopping Routes
 * Routes for live shopping session management
 */

const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth');
const {
  createLiveSession,
  getLiveSessions,
  getSessionById,
  startLiveSession,
  endLiveSession,
  updateViewerCount,
  addProductToSession,
  removeProductFromSession,
  getSellerSessions,
  updateLiveSession,
  deleteLiveSession
} = require('../controllers/liveShoppingController');
const seller = [authenticate, authorizeRoles('seller')];

/**
 * GET /api/live-shopping/sessions
 * Get all live and scheduled sessions (public)
 */
router.get('/sessions', getLiveSessions);

/**
 * GET /api/live-shopping/my-sessions
 * Get seller's live sessions (authenticated seller)
 */
router.get('/my-sessions', ...seller, getSellerSessions);

/**
 * POST /api/live-shopping
 * Create new live session (authenticated seller)
 */
router.post('/', ...seller, createLiveSession);

/**
 * GET /api/live-shopping/:id
 * Get session details (public)
 */
router.get('/:id', getSessionById);

/**
 * PUT /api/live-shopping/:id
 * Update session details (authenticated seller)
 */
router.put('/:id', ...seller, updateLiveSession);

/**
 * DELETE /api/live-shopping/:id
 * Cancel/delete session (authenticated seller)
 */
router.delete('/:id', ...seller, deleteLiveSession);

/**
 * POST /api/live-shopping/:id/start
 * Start a live session (authenticated seller)
 */
router.post('/:id/start', ...seller, startLiveSession);

/**
 * POST /api/live-shopping/:id/end
 * End a live session (authenticated seller)
 */
router.post('/:id/end', ...seller, endLiveSession);

/**
 * POST /api/live-shopping/:id/viewers
 * Join or leave a live session as a viewer
 */
router.post('/:id/viewers', updateViewerCount);

/**
 * POST /api/live-shopping/:id/products
 * Add product to session (authenticated seller)
 */
router.post('/:id/products', ...seller, addProductToSession);

/**
 * DELETE /api/live-shopping/:id/products/:productId
 * Remove product from session (authenticated seller)
 */
router.delete('/:id/products/:productId', ...seller, removeProductFromSession);

module.exports = router;
