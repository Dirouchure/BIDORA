const express = require('express');
const { register, login } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

// test route: only works with a valid token
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;