# 🔧 Fix "Server Error" - BIDORA

## ❌ Problem

You're getting "Server error" because the **Users table doesn't exist** or has **wrong column names** in your database.

---

## ✅ Solution (3 Easy Steps)

### **Step 1: Run the Fix Script**

Open **SQL Server Management Studio (SSMS)** and run:

```
File -> Open -> C:\Users\hp\Desktop\BIDORA\database\FIX_USERS_TABLE.sql
Execute (F5)
```

**What it does:**
- ✅ Creates Users table if missing
- ✅ Creates Roles table if missing
- ✅ Adds default roles (buyer, seller, admin, moderator)
- ✅ Checks all required columns exist

---

### **Step 2: Restart Backend**

```bash
# Stop backend: Press Ctrl+C in the terminal

# Start again:
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Expected output:**
```
BIDORA server running on port 5000
Environment: development
✓ No errors!
```

---

### **Step 3: Test Registration**

**Option A: Via Frontend (Recommended)**

1. Open: http://localhost:3000/register
2. Fill in:
   - Full Name: `Test User`
   - Email: `test@test.com`
   - Phone: `+251911223344`
   - Password: `test123`
   - Language: `English`
   - Role: `Buyer`
3. Click "Create Account"
4. Go to: http://localhost:3000/login
5. Login with: `test@test.com` / `test123`

**Option B: Via SQL (Create Admin)**

Run this in SSMS:

```sql
USE BIDORA;

INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive, IsVerified)
VALUES (
    'Admin User',
    'admin@bidora.com',
    '+251911000000',
    '$2b$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G', -- password: admin123
    3, -- Admin role
    'en',
    1,
    1
);
```

Then login: `admin@bidora.com` / `admin123`

---

## 🔍 Why This Error Happened

The backend expects these columns:
```
UserID, Email, PasswordHash, FullName, PhoneNumber, RoleID, 
PreferredLanguage, IsActive, IsVerified, LastLoginAt, CreatedAt
```

But your database either:
1. ❌ Doesn't have Users table
2. ❌ Has different column names
3. ❌ Missing required columns

**Solution:** The FIX_USERS_TABLE.sql script creates the correct structure!

---

## 📋 Complete Setup Checklist

If you're setting up from scratch:

```bash
# 1. Create database and all tables
Run: SETUP_DATABASE_COMPLETE.sql in SSMS

# 2. Fix Users table (if needed)
Run: FIX_USERS_TABLE.sql in SSMS

# 3. Add seed data (categories, roles)
Run: SeedData.sql in SSMS

# 4. Create admin user (optional)
Run: CREATE_ADMIN_USER.sql in SSMS

# 5. Start backend
cd backend
npm run dev

# 6. Start frontend
cd frontend
npm run dev

# 7. Register or login!
http://localhost:3000/register
```

---

## 🧪 Test Database Connection

To verify your database is working, run this in SSMS:

```sql
USE BIDORA;

-- Check if tables exist
SELECT TABLE_NAME 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME IN ('Users', 'Roles')
ORDER BY TABLE_NAME;

-- Check Users table columns
SELECT COLUMN_NAME, DATA_TYPE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Users'
ORDER BY ORDINAL_POSITION;

-- Check Roles
SELECT * FROM Roles;

-- Check Users (without passwords)
SELECT UserID, FullName, Email, RoleName 
FROM Users u
LEFT JOIN Roles r ON u.RoleID = r.RoleID;
```

**Expected Results:**
- ✅ Tables: Users, Roles
- ✅ Columns in Users: UserID, Email, PasswordHash, FullName, etc.
- ✅ Roles: 4 roles (buyer, seller, admin, moderator)

---

## 🐛 Still Getting Errors?

### Error: "Invalid column name 'PasswordHash'"

**Problem:** Database has wrong column names  
**Solution:** Run FIX_USERS_TABLE.sql OR SETUP_DATABASE_COMPLETE.sql

---

### Error: "Invalid object name 'Users'"

**Problem:** Users table doesn't exist  
**Solution:** Run FIX_USERS_TABLE.sql to create it

---

### Error: "Cannot insert NULL into column 'RoleID'"

**Problem:** Roles table is empty  
**Solution:** Run FIX_USERS_TABLE.sql to add default roles

---

### Error: "Invalid role"

**Problem:** Roles table is empty  
**Solution:**
```sql
USE BIDORA;

SET IDENTITY_INSERT Roles ON;
INSERT INTO Roles (RoleID, RoleName, RoleNameOromoo) VALUES 
(1, 'buyer', 'Bitaa'),
(2, 'seller', 'Gurgurtaa'),
(3, 'admin', 'Bulchaa');
SET IDENTITY_INSERT Roles OFF;
```

---

## ✅ Quick Fix Command

**Just run these 3 files in SSMS in order:**

1. `SETUP_DATABASE_COMPLETE.sql` - Creates everything
2. `FIX_USERS_TABLE.sql` - Ensures correct structure
3. `CREATE_ADMIN_USER.sql` - Creates admin account

Then restart backend and try login!

---

## 🎯 Summary

**The Issue:** Database structure doesn't match backend expectations

**The Fix:** Run `FIX_USERS_TABLE.sql` to create/fix the Users table

**After Fix:** 
1. ✅ Backend starts without errors
2. ✅ Registration works
3. ✅ Login works
4. ✅ You can create users and login!

---

**Files Created:**
- ✅ `FIX_USERS_TABLE.sql` - Quick fix for Users table
- ✅ `backend/controllers/authController.js` - Updated with better error messages
- ✅ `backend/check-database.js` - Diagnostic tool

**Run the fix script and you're good to go!** 🚀
