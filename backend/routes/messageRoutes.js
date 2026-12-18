/**
 * BIDORA Message Routes
 * Routes for buyer-seller messaging
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  sendMessage,
  getInbox,
  getSentMessages,
  getConversation,
  getMessageById,
  replyToMessage,
  markAsRead,
  markAllAsRead,
  deleteMessage,
  getContacts
} = require('../controllers/messageController');

// All message routes require authentication

/**
 * GET /api/messages/inbox
 * Get inbox messages
 */
router.get('/inbox', authenticate, getInbox);

/**
 * GET /api/messages/sent
 * Get sent messages
 */
router.get('/sent', authenticate, getSentMessages);

/**
 * GET /api/messages/contacts
 * Get list of contacts (users you've messaged with)
 */
router.get('/contacts', authenticate, getContacts);

/**
 * GET /api/messages/conversation/:userId
 * Get conversation with specific user
 */
router.get('/conversation/:userId', authenticate, getConversation);

/**
 * POST /api/messages
 * Send a new message
 */
router.post('/', authenticate, sendMessage);

/**
 * GET /api/messages/:id
 * Get specific message details
 */
router.get('/:id', authenticate, getMessageById);

/**
 * POST /api/messages/:id/reply
 * Reply to a message
 */
router.post('/:id/reply', authenticate, replyToMessage);

/**
 * PUT /api/messages/:id/read
 * Mark message as read
 */
router.put('/:id/read', authenticate, markAsRead);

/**
 * PUT /api/messages/read-all
 * Mark all messages as read
 */
router.put('/read-all', authenticate, markAllAsRead);

/**
 * DELETE /api/messages/:id
 * Delete a message
 */
router.delete('/:id', authenticate, deleteMessage);

module.exports = router;
