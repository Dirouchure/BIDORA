# BIDORA Backend

Backend API for BIDORA - Bilingual Online Marketplace System

## Quick Start

### 1. Run Setup Script (PowerShell)
```powershell
.\setup.ps1
```

This will:
- Check Node.js and npm installation
- Create `.env` file
- Create `uploads` directory
- Install dependencies

### 2. Configure Database
Edit `.env` file and update:
```env
DB_SERVER=localhost
DB_PASSWORD=YourActualPassword
```

For SQL Server Express, use:
```env
DB_SERVER=localhost\SQLEXPRESS
```

### 3. Setup Database
Open SQL Server Management Studio (SSMS) and run these scripts in order:
1. `../database/BIDORA_Database.sql`
2. `../database/SeedData.sql`
3. `../database/StoredProcedures.sql`
4. `../database/Indexes.sql`
5. `../database/Views.sql`

### 4. Test Database Connection
```powershell
node test-db.js
```

### 5. Start Server
```powershell
# Development mode (auto-restart on changes)
npm run dev

# Production mode
npm start
```

Server will start on http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Languages
- `GET /api/languages` - Get available languages
- `PUT /api/languages/preference` - Update language preference
- `GET /api/languages/translations/:lang` - Get translations

### Categories
- `GET /api/categories` - List all categories
- `GET /api/categories/:id` - Get category details

### Products
- `GET /api/products` - List products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product (seller)
- `PUT /api/products/:id` - Update product (seller)
- `DELETE /api/products/:id` - Delete product (seller)

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:id` - Update cart item
- `DELETE /api/cart/items/:id` - Remove from cart

### Orders
- `GET /api/orders` - List user's orders
- `GET /api/orders/:id` - Get order details
- `POST /api/orders` - Create order
- `PUT /api/orders/:id/status` - Update order status (seller)

### Payments
- `POST /api/payments` - Process payment
- `GET /api/payments/:orderId` - Get payment status

### Auctions
- `GET /api/auctions/active` - List active auctions
- `GET /api/auctions/:id` - Get auction details
- `POST /api/auctions` - Create auction (seller)
- `POST /api/auctions/:id/bid` - Place bid
- `GET /api/auctions/:id/bids` - Get bid history
- `GET /api/auctions/my-bids` - User's bids
- `GET /api/auctions/my-auctions` - Seller's auctions

### Live Shopping
- `GET /api/live-shopping/sessions` - List live sessions
- `GET /api/live-shopping/:id` - Session details
- `POST /api/live-shopping` - Create session (seller)
- `POST /api/live-shopping/:id/start` - Start session
- `POST /api/live-shopping/:id/end` - End session
- `POST /api/live-shopping/:id/products` - Add product to session
- `GET /api/live-shopping/my-sessions` - Seller's sessions

### Messages
- `GET /api/messages/inbox` - Get inbox
- `GET /api/messages/sent` - Get sent messages
- `GET /api/messages/contacts` - Get contacts
- `GET /api/messages/conversation/:userId` - Get conversation
- `POST /api/messages` - Send message
- `POST /api/messages/:id/reply` - Reply to message
- `PUT /api/messages/:id/read` - Mark as read

### Reviews
- `GET /api/reviews/product/:productId` - Product reviews
- `GET /api/reviews/seller/:sellerId` - Seller reviews
- `GET /api/reviews/my-reviews` - User's reviews
- `GET /api/reviews/pending` - Orders pending review
- `POST /api/reviews` - Create review
- `POST /api/reviews/:id/helpful` - Mark helpful
- `POST /api/reviews/:id/response` - Seller response

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

### Deliveries
- `GET /api/deliveries/:orderId` - Get delivery status
- `PUT /api/deliveries/:orderId` - Update delivery status

## Authentication

Most endpoints require authentication. Include JWT token in header:

```
Authorization: Bearer <your-jwt-token>
```

Get token by calling `/api/auth/login` or `/api/auth/register`

## Language Selection

Include language preference in requests:

**Header:**
```
Accept-Language: en|om
```

**Query parameter:**
```
?lang=en|om
```

Supported languages:
- `en` - English
- `om` - Afaan Oromoo

## Environment Variables

Required variables in `.env`:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=sa
DB_PASSWORD=your_password
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# CORS
ALLOWED_ORIGINS=http://localhost:3000
```

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── db.js                    # Database connection
│   │   └── languages.js             # Language configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   ├── auctionController.js
│   │   ├── liveShoppingController.js
│   │   ├── messageController.js
│   │   └── reviewController.js
│   ├── middleware/
│   │   ├── auth.js                  # Authentication middleware
│   │   └── language.js              # Language middleware
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── productRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── auctionRoutes.js
│   │   ├── liveShoppingRoutes.js
│   │   ├── messageRoutes.js
│   │   └── reviewRoutes.js
│   ├── services/
│   │   └── auctionScheduler.js      # Background auction scheduler
│   ├── utils/
│   │   └── translator.js            # Translation utilities
│   ├── locales/
│   │   ├── en.json                  # English translations
│   │   └── om.json                  # Oromoo translations
│   └── server.js                    # Express app
├── uploads/                         # Uploaded files
├── .env                            # Environment variables (create this)
├── test-db.js                      # Database test script
├── setup.ps1                       # Setup automation script
├── package.json
└── README.md
```

## Development

### Auto-Restart on Changes
```powershell
npm run dev
```

Uses Node.js `--watch` flag to restart on file changes

### Manual Restart
```powershell
npm start
```

### Testing Database
```powershell
node test-db.js
```

### View Logs
Server logs show:
- Incoming requests
- Database queries
- Auction scheduler activity
- Errors and warnings

## Background Services

### Auction Scheduler
Automatically runs every minute to:
- Close ended auctions
- Update auction statuses
- Send notifications
- Send reminders (30 min before end)

Starts automatically with the server.

## Security

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - bcrypt with salt rounds
- **SQL Injection Prevention** - Parameterized queries
- **Input Validation** - express-validator
- **CORS Protection** - Configured origins
- **Rate Limiting** - Prevent abuse
- **Helmet** - Security headers

## Troubleshooting

### Database Connection Issues

**Problem:** Cannot connect to database

**Solutions:**
1. Verify SQL Server is running
2. Check `.env` credentials
3. For SQL Express: use `localhost\SQLEXPRESS`
4. Enable SQL Server Authentication in SSMS
5. Check firewall settings

### Port Already in Use

**Problem:** Port 5000 already in use

**Solutions:**
1. Change `PORT` in `.env`
2. Kill process: `netstat -ano | findstr :5000`

### Module Not Found

**Problem:** Cannot find module

**Solution:**
```powershell
Remove-Item -Recurse node_modules
npm install
```

## Dependencies

Main dependencies:
- **express** - Web framework
- **mssql** - SQL Server driver
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT auth
- **cors** - CORS middleware
- **dotenv** - Environment variables
- **multer** - File upload
- **express-validator** - Input validation
- **helmet** - Security headers
- **express-rate-limit** - Rate limiting

## Scripts

```json
{
  "dev": "node --watch src/server.js",
  "start": "node src/server.js"
}
```

## Testing

### Test API Health
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/health/db"
```

### Test Authentication
```powershell
# Register
$body = @{
    email = "test@example.com"
    password = "Test123!"
    firstName = "Test"
    lastName = "User"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" `
    -Method POST -Body $body -ContentType "application/json"
```

## Support

- Check `SETUP_GUIDE.md` for detailed setup instructions
- Check `IMPLEMENTATION_SUMMARY.md` for feature details
- Review console logs for errors
- Verify `.env` configuration

## License

Proprietary - BIDORA Project
