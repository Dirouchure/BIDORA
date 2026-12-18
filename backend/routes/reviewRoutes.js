/**
 * BIDORA Review Routes
 * Routes for product and seller reviews
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  createReview,
  getProductReviews,
  getSellerReviews,
  getMyReviews,
  getReviewById,
  updateReview,
  deleteReview,
  markHelpful,
  respondToReview,
  getPendingReviews
} = require('../controllers/reviewController');

/**
 * GET /api/reviews/product/:productId
 * Get reviews for a specific product (public)
 */
router.get('/product/:productId', getProductReviews);

/**
 * GET /api/reviews/seller/:sellerId
 * Get reviews for a specific seller (public)
 */
router.get('/seller/:sellerId', getSellerReviews);

/**
 * GET /api/reviews/my-reviews
 * Get user's own reviews (authenticated)
 */
router.get('/my-reviews', authenticate, getMyReviews);

/**
 * GET /api/reviews/pending
 * Get orders pending review (authenticated)
 */
router.get('/pending', authenticate, getPendingReviews);

/**
 * POST /api/reviews
 * Create a new review (authenticated buyer)
 */
router.post('/', authenticate, createReview);

/**
 * GET /api/reviews/:id
 * Get specific review details (public)
 */
router.get('/:id', getReviewById);

/**
 * PUT /api/reviews/:id
 * Update a review (authenticated, owner only)
 */
router.put('/:id', authenticate, updateReview);

/**
 * DELETE /api/reviews/:id
 * Delete a review (authenticated, owner only)
 */
router.delete('/:id', authenticate, deleteReview);

/**
 * POST /api/reviews/:id/helpful
 * Mark review as helpful (public)
 */
router.post('/:id/helpful', markHelpful);

/**
 * POST /api/reviews/:id/response
 * Seller response to review (authenticated seller)
 */
router.post('/:id/response', authenticate, respondToReview);

module.exports = router;
