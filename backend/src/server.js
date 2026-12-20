require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { getPool } = require('./config/db');
const { languageMiddleware, enhanceResponse } = require('./middleware/language');

const app = express();

app.use(cors());
app.use(express.json());

// Language detection and translation middleware
app.use(languageMiddleware);
app.use(enhanceResponse);

// uploaded product images are available at /uploads/<file>
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/', (req, res) => {
  res.json({ message: 'BIDORA API is running' });
});

app.get('/api/health/db', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT COUNT(*) AS roles FROM Roles');
    res.json({ database: 'connected', roles: result.recordset[0].roles });
  } catch (err) {
    console.error(err);
    res.status(500).json({ database: 'failed', error: err.message });
  }
});

app.use('/api/languages', require('./routes/languageRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/deliveries', require('./routes/deliveryRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/auctions', require('./routes/auctionRoutes'));
app.use('/api/live-shopping', require('./routes/liveShoppingRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));

// error handler (must be last): upload errors and unexpected errors
app.use((err, req, res, next) => {
  if (err.name === 'MulterError' || err.code === 'BAD_IMAGE') {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`BIDORA server running on port ${PORT}`);
  
  // Start auction scheduler service
  const { startAuctionScheduler } = require('./services/auctionScheduler');
  startAuctionScheduler();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  const { stopAuctionScheduler } = require('./services/auctionScheduler');
  stopAuctionScheduler();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  const { stopAuctionScheduler } = require('./services/auctionScheduler');
  stopAuctionScheduler();
  process.exit(0);
});