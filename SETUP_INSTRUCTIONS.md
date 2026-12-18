# BIDORA Setup Instructions

## ✅ Project Structure Complete

Your BIDORA project has been successfully reorganized according to your specifications!

## 📁 Current Structure

```
BIDORA/
├── frontend/                         # React + Vite ✅
│   ├── public/
│   │   ├── images/
│   │   └── icons/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── features/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── locales/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
│
├── backend/                          # Node.js + Express ✅
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── utils/
│   ├── locales/
│   ├── uploads/
│   ├── tests/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── database/                         # SQL Server Scripts ✅
│   ├── BIDORA_Database.sql
│   ├── Tables.sql
│   ├── Relationships.sql
│   ├── Indexes.sql
│   ├── StoredProcedures.sql
│   ├── Views.sql
│   └── SeedData.sql
│
├── documents/                        # Documentation ✅
│   ├── SRS/
│   ├── Diagrams/
│   ├── API_Documentation/
│   └── Testing/
│
├── .gitignore
└── README.md
```

## 🚀 Step-by-Step Setup Guide

### Step 1: Database Setup (SQL Server with SSMS)

1. **Open SQL Server Management Studio (SSMS)**

2. **Execute scripts in this order:**

```sql
-- 1. Create Database
USE master;
-- Open and execute: database/BIDORA_Database.sql

-- 2. Create Tables
USE BIDORA;
-- Open and execute: database/Tables.sql

-- 3. Create Relationships
-- Open and execute: database/Relationships.sql

-- 4. Create Indexes
-- Open and execute: database/Indexes.sql

-- 5. Create Stored Procedures
-- Open and execute: database/StoredProcedures.sql

-- 6. Create Views
-- Open and execute: database/Views.sql

-- 7. Insert Seed Data
-- Open and execute: database/SeedData.sql
```

3. **Verify the installation:**

```sql
USE BIDORA;
SELECT COUNT(*) AS TotalUsers FROM Users;
SELECT COUNT(*) AS TotalProducts FROM Products;
SELECT COUNT(*) AS TotalCategories FROM Categories;
```

### Step 2: Backend Setup

1. **Navigate to backend directory:**

```powershell
cd c:\Users\hp\Desktop\BIDORA\backend
```

2. **Install dependencies:**

```powershell
npm install
```

3. **Configure environment variables:**

Edit `backend/.env` with your database credentials:

```env
# Database Configuration
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=your_sql_server_username
DB_PASSWORD=your_sql_server_password
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_CERTIFICATE=true

# JWT Secret
JWT_SECRET=your_super_secret_jwt_key_change_this

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:3000
```

4. **Test database connection:**

```powershell
node -e "const { getPool } = require('./config/db'); getPool().then(() => console.log('DB Connected!')).catch(err => console.error(err));"
```

5. **Start the backend server:**

```powershell
npm run dev
```

Expected output:
```
BIDORA server running on port 5000
```

6. **Test the API:**

Open browser to: http://localhost:5000

Should see:
```json
{"message": "BIDORA API is running"}
```

### Step 3: Frontend Setup

1. **Open a new terminal and navigate to frontend:**

```powershell
cd c:\Users\hp\Desktop\BIDORA\frontend
```

2. **Install dependencies:**

```powershell
npm install
```

3. **Verify `.env` file:**

Frontend `.env` should have:

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=BIDORA
```

4. **Start the development server:**

```powershell
npm run dev
```

Expected output:
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

5. **Open in browser:**

Navigate to: http://localhost:3000

## 🧪 Testing the Application

### 1. Test API Health

```powershell
# Check API status
curl http://localhost:5000

# Check database connection
curl http://localhost:5000/api/health/db
```

### 2. Test Registration

```powershell
curl -X POST http://localhost:5000/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "phone": "+251911223344",
    "password": "password123",
    "language": "en",
    "role": "buyer"
  }'
```

### 3. Test Login

```powershell
curl -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 4. Test Bilingual Support

```powershell
# English
curl http://localhost:5000/api/categories -H "Accept-Language: en"

# Afaan Oromoo
curl http://localhost:5000/api/categories -H "Accept-Language: om"
```

## 🔍 Verification Checklist

- [ ] Database created in SQL Server
- [ ] All 25+ tables created successfully
- [ ] Seed data inserted
- [ ] Backend server running on port 5000
- [ ] Frontend server running on port 3000
- [ ] API responds to health check
- [ ] Can register new user
- [ ] Can login with credentials
- [ ] Bilingual system works
- [ ] Frontend pages load correctly

## 📦 Available Features

### Backend (Implemented)

✅ Authentication & Authorization
✅ Product Management
✅ Category Management
✅ Shopping Cart
✅ Order Processing
✅ Payment Integration
✅ Delivery Tracking
✅ Auction System
✅ Live Shopping
✅ Messaging System
✅ Reviews & Ratings
✅ Notifications
✅ Bilingual Support (en/om)

### Frontend (Basic Structure Created)

✅ Project structure
✅ Routing setup
✅ Basic pages (Home, About, Contact, Login, Register, Dashboard)
✅ Layouts (Main, Auth, Admin)
✅ Components (Navbar, Footer, Sidebar, Loader, ProtectedRoute)
✅ Services (API, Auth, Product)
⏳ Feature implementations (ready for development)

## 🛠️ Common Issues & Solutions

### Issue: Database connection failed

**Solution:**
- Verify SQL Server is running
- Check DB credentials in `.env`
- Ensure TCP/IP is enabled in SQL Server Configuration Manager
- Test connection with SSMS first

### Issue: Port already in use

**Solution:**
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process
taskkill /PID <process_id> /F
```

### Issue: Module not found

**Solution:**
```powershell
# Clean install
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

## 📚 Next Steps

1. **Implement Frontend Features:**
   - Connect Login/Register forms to API
   - Create product listing pages
   - Implement shopping cart UI
   - Add auction interface
   - Build live shopping interface
   - Create admin dashboard

2. **Add Validators:**
   - Create validation schemas in `backend/validators/`

3. **Write Tests:**
   - Add unit tests in `backend/tests/`
   - Add frontend tests

4. **Documentation:**
   - Add API documentation to `documents/API_Documentation/`
   - Create diagrams in `documents/Diagrams/`
   - Write SRS in `documents/SRS/`

5. **Enhance Features:**
   - Add image upload for products
   - Implement real-time notifications
   - Add search functionality
   - Create advanced filters

## 🎉 You're All Set!

Your BIDORA project is now properly structured and ready for development!

**Backend:** http://localhost:5000
**Frontend:** http://localhost:3000

Happy coding! 🚀
