const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const app = require('./app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`BIDORA server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Start auction scheduler service
  const { startAuctionScheduler } = require('./services/auctionScheduler');
  startAuctionScheduler();
  console.log('Auction scheduler started');
});

// Graceful shutdown
const shutdown = () => {
  console.log('Shutting down gracefully...');
  const { stopAuctionScheduler } = require('./services/auctionScheduler');
  stopAuctionScheduler();
  
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('Forcing shutdown...');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
