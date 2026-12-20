const express = require('express');
const { register, login, getCurrentUser, becomeSeller } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/become-seller', authenticate, becomeSeller);

// test route: only works with a valid token
router.get('/me', authenticate, getCurrentUser);

module.exports = router;