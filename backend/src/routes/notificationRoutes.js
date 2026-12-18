const express = require('express');
const {
  listNotifications,
  unreadCount,
  markRead,
  markAllRead,
} = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// every logged-in user (buyer, seller, courier, admin) has notifications
router.get('/', authenticate, listNotifications);
router.get('/unread-count', authenticate, unreadCount);
router.put('/read-all', authenticate, markAllRead);
router.put('/:id/read', authenticate, markRead);

module.exports = router;