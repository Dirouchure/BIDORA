/**
 * BIDORA Live Shopping Routes
 * Routes for live shopping session management
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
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

/**
 * GET /api/live-shopping/sessions
 * Get all live and scheduled sessions (public)
 */
router.get('/sessions', getLiveSessions);

/**
 * GET /api/live-shopping/my-sessions
 * Get seller's live sessions (authenticated seller)
 */
router.get('/my-sessions', authenticate, getSellerSessions);

/**
 * POST /api/live-shopping
 * Create new live session (authenticated seller)
 */
router.post('/', authenticate, createLiveSession);

/**
 * GET /api/live-shopping/:id
 * Get session details (public)
 */
router.get('/:id', getSessionById);

/**
 * PUT /api/live-shopping/:id
 * Update session details (authenticated seller)
 */
router.put('/:id', authenticate, updateLiveSession);

/**
 * DELETE /api/live-shopping/:id
 * Cancel/delete session (authenticated seller)
 */
router.delete('/:id', authenticate, deleteLiveSession);

/**
 * POST /api/live-shopping/:id/start
 * Start a live session (authenticated seller)
 */
router.post('/:id/start', authenticate, startLiveSession);

/**
 * POST /api/live-shopping/:id/end
 * End a live session (authenticated seller)
 */
router.post('/:id/end', authenticate, endLiveSession);

/**
 * POST /api/live-shopping/:id/viewers
 * Update viewer count (can be called by streaming service or authenticated seller)
 */
router.post('/:id/viewers', updateViewerCount);

/**
 * POST /api/live-shopping/:id/products
 * Add product to session (authenticated seller)
 */
router.post('/:id/products', authenticate, addProductToSession);

/**
 * DELETE /api/live-shopping/:id/products/:productId
 * Remove product from session (authenticated seller)
 */
router.delete('/:id/products/:productId', authenticate, removeProductFromSession);

module.exports = router;
