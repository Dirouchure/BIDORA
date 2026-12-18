# 🔐 How to Login to BIDORA

## Quick Answer

**Default Admin Credentials:**
```
Email:    admin@bidora.com
Password: test123
```

---

## 📋 Step-by-Step Guide

### Step 1: Setup Database (First Time Only)

#### Option A: Using Batch Script (Easiest)
```bash
# Navigate to database folder
cd C:\Users\hp\Desktop\BIDORA\database

# Run the setup script
QUICK_SETUP.bat
```

#### Option B: Manual SQL Execution
1. Open **SQL Server Management Studio (SSMS)**
2. Connect to your SQL Server instance
3. Execute these scripts in order:

```sql
-- 1. Create database and tables
File -> Open -> SETUP_DATABASE_COMPLETE.sql
Execute (F5)

-- 2. Create admin user
File -> Open -> CREATE_ADMIN_USER.sql
Execute (F5)

-- 3. Add seed data (categories, roles)
File -> Open -> SeedData.sql
Execute (F5)
```

---

### Step 2: Start Backend Server

```bash
# Navigate to backend folder
cd C:\Users\hp\Desktop\BIDORA\backend

# Start the server
npm run dev
```

**Expected Output:**
```
BIDORA server running on port 5000
Environment: development
[Auction Scheduler] Auction scheduler started successfully
```

---

### Step 3: Start Frontend

```bash
# Open NEW terminal
# Navigate to frontend folder
cd C:\Users\hp\Desktop\BIDORA\frontend

# Start the development server
npm run dev
```

**Expected Output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

---

### Step 4: Login via Browser

1. **Open your browser**
2. **Go to:** `http://localhost:3000/login`
3. **Enter credentials:**
   - Email: `admin@bidora.com`
   - Password: `admin123`
4. **Click "Login"**
5. **You'll be redirected to the dashboard!** 🎉

---

## 👥 Available Test Accounts

After running the setup, you have 3 accounts:

### 1. 👤 Admin Account
```
Email:    admin@bidora.com
Password: admin123
Access:   Full system access
```

**What you can do:**
- Manage all users
- Manage all products
- View all orders
- Manage categories
- System settings
- Approve/reject sellers

---

### 2. 🛒 Buyer Account
```
Email:    buyer@test.com
Password: admin123
Access:   Shopping and purchasing
```

**What you can do:**
- Browse products
- Add items to cart
- Place orders
- Track deliveries
- Write reviews
- Bid on auctions
- Message sellers

---

### 3. 🏪 Seller Account
```
Email:    seller@test.com
Password: admin123
Access:   Selling and inventory
Business: Test Shop
```

**What you can do:**
- Create products
- Manage inventory
- Create auctions
- Host live shopping sessions
- View sales analytics
- Manage orders
- Message buyers

---

## 🧪 Testing Login via API (Optional)

If you want to test the API directly:

```bash
# Test login endpoint
curl -X POST http://localhost:5000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@bidora.com\",\"password\":\"admin123\"}"
```

**Successful Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "userId": 1,
      "fullName": "System Administrator",
      "email": "admin@bidora.com",
      "role": "Admin",
      "preferredLanguage": "en"
    }
  }
}
```

---

## 🔧 Troubleshooting

### ❌ "Invalid email or password"

**Check 1: Verify user exists**
```sql
SELECT * FROM Users WHERE Email = 'admin@bidora.com';
```

**If empty:** Run `CREATE_ADMIN_USER.sql` again

**Check 2: Verify backend is running**
```bash
# Should return JSON response
curl http://localhost:5000/
```

**Check 3: Check backend logs**
Look for error messages in the terminal where backend is running

---

### ❌ "Cannot connect to server"

**Solution 1: Check backend is running**
```bash
# Backend should be on port 5000
netstat -ano | findstr :5000
```

**Solution 2: Restart backend**
```bash
# Stop: Ctrl+C
# Start: npm run dev
```

---

### ❌ "Database connection failed"

**Check 1: SQL Server is running**
```
Services -> SQL Server (SQLEXPRESS) -> Status: Running
```

**Check 2: Database exists**
```sql
SELECT name FROM sys.databases WHERE name = 'BIDORA';
```

**Check 3: `.env` file is correct**
```env
DB_SERVER=localhost\SQLEXPRESS
DB_NAME=BIDORA
DB_USER=your_username
DB_PASSWORD=your_password
```

---

### ❌ Frontend shows "Network Error"

**Solution:** Backend is not running or wrong URL

**Check:**
```javascript
// frontend/src/services/api.js
baseURL: 'http://localhost:5000/api'
```

**Restart both:**
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend  
cd frontend
npm run dev
```

---

## 🔐 Changing Password

### Option 1: Via Frontend (Future Feature)
1. Login
2. Go to Profile Settings
3. Click "Change Password"
4. Enter old and new password

### Option 2: Via SQL (Current Method)

**Generate new hash:**
```bash
cd C:\Users\hp\Desktop\BIDORA\database
node generate-hash.js "yournewpassword"
```

**Update database:**
```sql
UPDATE Users
SET PasswordHash = 'your_new_hash_here',
    UpdatedAt = GETDATE()
WHERE Email = 'admin@bidora.com';
```

---

## 📱 Mobile/Remote Access

If you want to access from another device on the same network:

### Step 1: Find your computer's IP
```bash
ipconfig
# Look for IPv4 Address (e.g., 192.168.1.100)
```

### Step 2: Update CORS in backend
```javascript
// backend/app.js
app.use(cors({
  origin: '*', // Allow all origins (dev only!)
  credentials: true
}));
```

### Step 3: Access from mobile
```
http://YOUR_IP_ADDRESS:3000/login
Example: http://192.168.1.100:3000/login
```

---

## 🎯 Complete Checklist

Before trying to login, make sure:

- [ ] ✅ SQL Server is running
- [ ] ✅ Database "BIDORA" exists
- [ ] ✅ All tables created (`SETUP_DATABASE_COMPLETE.sql`)
- [ ] ✅ Admin user created (`CREATE_ADMIN_USER.sql`)
- [ ] ✅ Backend running on port 5000
- [ ] ✅ Frontend running on port 3000
- [ ] ✅ No errors in backend console
- [ ] ✅ No errors in frontend console
- [ ] ✅ Browser opens http://localhost:3000/login

---

## 🚀 Quick Commands

### Setup Everything (First Time)
```bash
# 1. Database setup
cd C:\Users\hp\Desktop\BIDORA\database
QUICK_SETUP.bat

# 2. Start backend
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev

# 3. Start frontend (new terminal)
cd C:\Users\hp\Desktop\BIDORA\frontend
npm run dev

# 4. Open browser
start http://localhost:3000/login
```

### Daily Startup
```bash
# Terminal 1: Backend
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev

# Terminal 2: Frontend
cd C:\Users\hp\Desktop\BIDORA\frontend
npm run dev

# Browser
start http://localhost:3000/login
```

---

## 📚 Additional Resources

- **Backend API Docs:** `BACKEND_STATUS.md`
- **Frontend Guide:** `FRONTEND_GUIDE.md`
- **All Credentials:** `LOGIN_CREDENTIALS.md`
- **Database Fixes:** `DATABASE_FINAL_FIX.md`

---

## ⚠️ Security Warning

**These are TEST CREDENTIALS!**

For production:
1. ❌ Never use `admin123` as password
2. ✅ Use strong passwords (12+ characters)
3. ✅ Change all default passwords
4. ✅ Enable HTTPS
5. ✅ Use environment variables
6. ✅ Enable two-factor authentication
7. ✅ Regular security audits

---

## 🎉 You're Ready!

**Default login:**
- 🌐 URL: `http://localhost:3000/login`
- 📧 Email: `admin@bidora.com`
- 🔑 Password: `admin123`

**Happy shopping! 🛍️**

---

**Last Updated:** December 8, 2026  
**Status:** ✅ All systems operational
