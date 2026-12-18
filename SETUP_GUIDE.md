# BIDORA Setup and Installation Guide

## Prerequisites

### Required Software
1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Verify: `node --version` and `npm --version`

2. **SQL Server** (2019 or higher)
   - SQL Server Express (free): https://www.microsoft.com/en-us/sql-server/sql-server-downloads
   - **OR** SQL Server Management Studio (SSMS): https://docs.microsoft.com/en-us/sql/ssms/download-sql-server-management-studio-ssms
   - **OR** Azure SQL Database (cloud)

3. **Git** (optional, for version control)
   - Download from: https://git-scm.com/

---

## Step-by-Step Installation

### Step 1: Database Setup

#### Option A: Using SQL Server Management Studio (SSMS)

1. **Open SSMS** and connect to your SQL Server instance

2. **Create the database:**
   - Open `c:\Users\hp\Desktop\BIDORA\database\BIDORA_Database.sql`
   - Execute the entire script (F5 or click Execute)
   - This creates all tables, relationships, and constraints

3. **Insert seed data:**
   - Open `c:\Users\hp\Desktop\BIDORA\database\SeedData.sql`
   - Execute the script
   - This adds roles, categories, and system settings

4. **Create stored procedures:**
   - Open `c:\Users\hp\Desktop\BIDORA\database\StoredProcedures.sql`
   - Execute the script

5. **Create indexes:**
   - Open `c:\Users\hp\Desktop\BIDORA\database\Indexes.sql`
   - Execute the script

6. **Create views:**
   - Open `c:\Users\hp\Desktop\BIDORA\database\Views.sql`
   - Execute the script

#### Option B: Using Command Line (sqlcmd)

```powershell
# Navigate to database folder
cd c:\Users\hp\Desktop\BIDORA\database

# Execute scripts in order
sqlcmd -S localhost -d master -i BIDORA_Database.sql
sqlcmd -S localhost -d BIDORA -i SeedData.sql
sqlcmd -S localhost -d BIDORA -i StoredProcedures.sql
sqlcmd -S localhost -d BIDORA -i Indexes.sql
sqlcmd -S localhost -d BIDORA -i Views.sql
```

#### Verify Database Setup

Run this query in SSMS:
```sql
USE BIDORA;
GO

SELECT 'Roles' AS TableName, COUNT(*) AS Records FROM Roles
UNION ALL
SELECT 'Categories', COUNT(*) FROM Categories
UNION ALL
SELECT 'System_Settings', COUNT(*) FROM System_Settings;
```

You should see:
- Roles: 4 records
- Categories: 16 records
- System_Settings: 9 records

---

### Step 2: Backend Setup

#### 1. Navigate to backend folder
```powershell
cd c:\Users\hp\Desktop\BIDORA\backend
```

#### 2. Install dependencies
```powershell
npm install
```

This will install:
- express
- mssql
- bcryptjs
- jsonwebtoken
- cors
- dotenv
- multer
- express-validator
- helmet
- express-rate-limit

#### 3. Configure environment variables

Create a `.env` file in the `backend` folder:

```powershell
# Create .env file
New-Item -Path .env -ItemType File
```

Edit `.env` file and add:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration (SQL Server)
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=sa
DB_PASSWORD=YourStrongPassword123!
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

**Important:** 
- Replace `YourStrongPassword123!` with your SQL Server password
- Change `JWT_SECRET` to a random secure string
- For SQL Server Express, use: `localhost\\SQLEXPRESS` for `DB_SERVER`

#### 4. Create uploads directory
```powershell
New-Item -Path uploads -ItemType Directory -Force
```

#### 5. Test database connection

Create a test file `test-db.js`:

```javascript
require('dotenv').config();
const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true'
  }
};

async function testConnection() {
  try {
    const pool = await sql.connect(config);
    console.log('✅ Database connected successfully!');
    
    const result = await pool.request().query('SELECT COUNT(*) AS RoleCount FROM Roles');
    console.log('✅ Roles in database:', result.recordset[0].RoleCount);
    
    await pool.close();
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
  }
}

testConnection();
```

Run the test:
```powershell
node test-db.js
```

You should see:
```
✅ Database connected successfully!
✅ Roles in database: 4
```

---

### Step 3: Start the Backend Server

#### Development Mode (with auto-restart)
```powershell
npm run dev
```

#### Production Mode
```powershell
npm start
```

You should see:
```
BIDORA server running on port 5000
[Auction Scheduler] Starting auction scheduler service...
[Auction Scheduler] Auction scheduler started successfully
```

---

### Step 4: Test the API

#### Using PowerShell (Windows)

**Test 1: Health Check**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/" -Method GET
```

Expected output:
```json
{
  "message": "BIDORA API is running"
}
```

**Test 2: Database Health**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/health/db" -Method GET
```

Expected output:
```json
{
  "database": "connected",
  "roles": 4
}
```

**Test 3: Get Languages**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/languages" -Method GET
```

**Test 4: Get Categories**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/categories" -Method GET
```

**Test 5: Get Active Auctions**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/auctions/active" -Method GET
```

#### Using Browser
Open these URLs in your browser:
- http://localhost:5000/ - API status
- http://localhost:5000/api/health/db - Database health
- http://localhost:5000/api/languages - Available languages
- http://localhost:5000/api/categories - Product categories

#### Using Postman or Thunder Client (VS Code)

Import this collection to test all endpoints:

**Example: User Registration**
```
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "Test123!",
  "firstName": "Test",
  "lastName": "User",
  "phoneNumber": "+251912345678",
  "preferredLanguage": "en"
}
```

**Example: Get Categories in Oromoo**
```
GET http://localhost:5000/api/categories?lang=om
Accept-Language: om
```

---

### Step 5: Frontend Setup (Future)

When the frontend is implemented:

```powershell
# Navigate to frontend folder
cd c:\Users\hp\Desktop\BIDORA\frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will typically run on http://localhost:3000 or http://localhost:5173

---

## Troubleshooting

### Issue 1: Database Connection Failed

**Error:** `Login failed for user 'sa'`

**Solution:**
1. Check SQL Server is running:
   - Open "Services" (services.msc)
   - Look for "SQL Server (SQLEXPRESS)" or "SQL Server (MSSQLSERVER)"
   - Make sure it's running

2. Verify credentials in `.env` file

3. Enable SQL Server Authentication:
   - Open SSMS
   - Right-click server → Properties → Security
   - Select "SQL Server and Windows Authentication mode"
   - Restart SQL Server service

### Issue 2: Port Already in Use

**Error:** `Port 5000 is already in use`

**Solution:**
1. Change port in `.env` file:
   ```env
   PORT=5001
   ```

2. Or kill the process using port 5000:
   ```powershell
   # Find process
   netstat -ano | findstr :5000
   
   # Kill process (replace PID with actual process ID)
   taskkill /PID <PID> /F
   ```

### Issue 3: Module Not Found

**Error:** `Cannot find module 'express'`

**Solution:**
```powershell
# Delete node_modules and package-lock.json
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# Reinstall
npm install
```

### Issue 4: CORS Errors (when frontend is added)

**Solution:**
Update `.env` to include frontend URL:
```env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

### Issue 5: Database Script Errors

**Error:** `Object already exists`

**Solution:**
1. Drop and recreate database:
   ```sql
   USE master;
   GO
   
   DROP DATABASE IF EXISTS BIDORA;
   GO
   
   CREATE DATABASE BIDORA;
   GO
   ```

2. Run all scripts again in order

---

## Development Workflow

### Daily Development

1. **Start SQL Server** (if not running)

2. **Start Backend:**
   ```powershell
   cd c:\Users\hp\Desktop\BIDORA\backend
   npm run dev
   ```

3. **Watch logs** for errors and requests

4. **Test API** using Postman or browser

### Code Changes

1. **Backend changes** - Server restarts automatically with `npm run dev`

2. **Database changes:**
   - Update SQL scripts
   - Execute in SSMS
   - Document changes

3. **Translation changes:**
   - Update `src/locales/en.json` and `src/locales/om.json`
   - Restart server to reload translations

---

## Project Structure Quick Reference

```
BIDORA/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # Business logic
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Background services
│   │   ├── utils/           # Utility functions
│   │   ├── locales/         # Translations
│   │   └── server.js        # Express app entry
│   ├── uploads/             # Uploaded files
│   ├── .env                 # Environment variables (create this)
│   ├── package.json         # Dependencies
│   └── README.md
├── database/
│   ├── BIDORA_Database.sql  # Schema
│   ├── SeedData.sql         # Initial data
│   ├── StoredProcedures.sql # Procedures
│   ├── Indexes.sql          # Indexes
│   └── Views.sql            # Views
├── frontend/                # (To be implemented)
├── SETUP_GUIDE.md          # This file
└── IMPLEMENTATION_SUMMARY.md
```

---

## API Testing Examples

### Register a User
```powershell
$body = @{
    email = "john@example.com"
    password = "SecurePass123!"
    firstName = "John"
    lastName = "Doe"
    phoneNumber = "+251911223344"
    preferredLanguage = "en"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"
```

### Login
```powershell
$body = @{
    email = "john@example.com"
    password = "SecurePass123!"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"

# Save token
$token = $response.data.token
```

### Get Categories (with language)
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/categories?lang=om" `
    -Method GET `
    -Headers @{ "Accept-Language" = "om" }
```

### Create Product (authenticated)
```powershell
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

$body = @{
    productName = "Test Product"
    productNameOromoo = "Meeshaa Yaalii"
    description = "A test product"
    price = 500.00
    categoryId = 1
    stockQuantity = 10
    condition = "New"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/products" `
    -Method POST `
    -Headers $headers `
    -Body $body
```

---

## Default Admin Account

After implementing admin features, you can create an admin account:

```sql
-- Run in SSMS
USE BIDORA;
GO

-- Create admin user (password: Admin123!)
INSERT INTO Users (Email, PasswordHash, FirstName, LastName, IsActive, IsEmailVerified)
VALUES ('admin@bidora.et', '$2a$10$XYZ...', 'Admin', 'User', 1, 1);

-- Get the UserID
DECLARE @AdminUserID INT = SCOPE_IDENTITY();

-- Assign admin role
INSERT INTO User_Roles (UserID, RoleID)
VALUES (@AdminUserID, 3); -- 3 = Admin role
```

---

## Production Deployment Checklist

- [ ] Change all default passwords
- [ ] Generate secure JWT_SECRET
- [ ] Set NODE_ENV=production
- [ ] Enable SQL Server encryption
- [ ] Configure SSL/TLS certificates
- [ ] Set up database backups
- [ ] Configure CORS for production domain
- [ ] Set up logging service
- [ ] Configure monitoring
- [ ] Set up payment gateway credentials
- [ ] Test all endpoints
- [ ] Load test the system
- [ ] Security audit

---

## Getting Help

### Check Logs
Backend logs show:
- Server startup
- Database connections
- API requests
- Errors and warnings
- Auction scheduler activity

### Common Commands

```powershell
# Check if Node.js is installed
node --version

# Check if npm is installed
npm --version

# View package.json scripts
npm run

# Check SQL Server status
Get-Service | Where-Object {$_.Name -like "*SQL*"}

# View running processes on port 5000
netstat -ano | findstr :5000

# Clear npm cache
npm cache clean --force
```

---

## Next Steps

Once the backend is running successfully:

1. **Test all API endpoints** using Postman
2. **Create test data** (users, products, categories)
3. **Implement frontend** (Tasks 10-16)
4. **Add error handling** (Task 17)
5. **Write API documentation** (Task 18)

---

## Support

For issues or questions:
1. Check this guide's troubleshooting section
2. Review `IMPLEMENTATION_SUMMARY.md` for feature details
3. Check the console logs for error messages
4. Verify `.env` configuration
5. Ensure SQL Server is running and accessible

---

**Last Updated:** December 8, 2026
**Version:** 1.0
