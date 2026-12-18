/**
 * BIDORA Express Application
 * Main application configuration
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { languageMiddleware, enhanceResponse } = require('./middleware/language');

const app = express();

// CORS configuration (allow configured origin plus localhost/127.0.0.1 dev ports)
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Language detection and translation middleware
app.use(languageMiddleware);
app.use(enhanceResponse);

// Static files - uploaded product images (serve root uploads first, then backend/uploads)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'BIDORA API is running',
    version: '1.0.0',
    status: 'healthy'
  });
});

// Database health check
app.get('/api/health/db', async (req, res) => {
  try {
    const { getPool } = require('./config/db');
    const pool = await getPool();
    const result = await pool.request().query('SELECT COUNT(*) AS roles FROM Roles');
    res.json({ 
      database: 'connected', 
      roles: result.recordset[0].roles,
      status: 'healthy'
    });
  } catch (err) {
    console.error('Database health check failed:', err);
    res.status(500).json({ 
      database: 'failed', 
      error: err.message,
      status: 'unhealthy'
    });
  }
});

// API Routes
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
app.use('/api/admin', require('./routes/adminRoutes'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// Error handler (must be last)
app.use((err, req, res, next) => {
  // Multer errors
  if (err.name === 'MulterError' || err.code === 'BAD_IMAGE') {
    return res.status(400).json({ error: err.message });
  }
  
  // Log error
  console.error('Error:', err);
  
  // Send error response
  res.status(err.status || 500).json({ 
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

module.exports = app;
