# ✅ Fix Backend Error: "Invalid object name 'Auctions'"

## 🔴 The Error You're Seeing

```
[Auction Scheduler] Error: Invalid object name 'Auctions'.
```

## 🎯 Root Cause

The backend is starting successfully, but the **Auctions table doesn't exist** in your database yet. The auction scheduler tries to query this table on startup and fails.

## ✅ Solution (3 Steps - 5 minutes)

### Step 1: Verify Database Status

Run this PowerShell script:
```powershell
cd c:\Users\hp\Desktop\BIDORA
.\verify_database.ps1
```

Then copy the SQL and run it in SSMS to see what's missing.

### Step 2: Complete Database Setup

Open **SQL Server Management Studio (SSMS)** and execute:

```sql
-- 1. Make sure BIDORA database exists
USE BIDORA;
GO

-- 2. Check if Auctions table exists
SELECT COUNT(*) as AuctionsTableExists 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME = 'Auctions';
GO

-- If result is 0, the table is missing!
```

### Step 3: Run the Fix Scripts

If Auctions table is missing, run these scripts **in order**:

**Option A: If you haven't run ANY database scripts yet:**

1. `database/BIDORA_Database.sql` - Creates all tables
2. `database/FIX_Foreign_Keys.sql` - Fixes foreign keys
3. `database/Indexes.sql` - Adds indexes
4. `database/StoredProcedures.sql` - Adds procedures
5. `database/Views.sql` - Adds views
6. `database/SeedData.sql` - Adds test data

**Option B: If tables already exist but Auctions is missing:**

Just run: `database/BIDORA_Database.sql` again (it will skip existing tables)

## ✅ Verify the Fix

After running the scripts, check in SSMS:

```sql
USE BIDORA;

-- Should return 1
SELECT COUNT(*) as AuctionsExists 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME = 'Auctions';

-- Should list all columns
SELECT COLUMN_NAME 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Auctions'
ORDER BY ORDINAL_POSITION;
```

## 🚀 Restart Backend

After database is fixed:

1. **Stop the backend** (Ctrl+C in the terminal)
2. **Start it again:**
   ```powershell
   cd c:\Users\hp\Desktop\BIDORA\backend
   npm run dev
   ```

3. **You should see:**
   ```
   BIDORA server running on port 5000
   Auction scheduler started
   ✓ NO ERRORS
   ```

## 🎯 Why This Happens

The backend starts BEFORE checking if all database tables exist. The auction scheduler immediately tries to query the Auctions table, which causes the error if the table doesn't exist.

**I've already fixed the backend code** to check if tables exist before querying them, so after you restart, it will handle missing tables gracefully.

## ✅ Expected Result

After fix, your backend should start with:

```
BIDORA server running on port 5000
Environment: development
[Auction Scheduler] Starting auction scheduler service...
[Auction Scheduler] Auction scheduler started successfully
Auction scheduler started
✓ No errors!
```

## 📋 Quick Checklist

- [ ] Database BIDORA exists
- [ ] Auctions table exists
- [ ] Foreign keys are configured (run FIX_Foreign_Keys.sql)
- [ ] Backend restarted
- [ ] No more "Invalid object name" errors

## 🆘 Still Having Issues?

If you still see errors after running the scripts:

1. **Check database connection in backend/.env:**
   ```env
   DB_SERVER=localhost
   DB_DATABASE=BIDORA
   DB_USER=your_username
   DB_PASSWORD=your_password
   ```

2. **Test connection:**
   ```powershell
   # With backend running
   curl http://localhost:5000/api/health/db
   ```

3. **Check SSMS connection:**
   - Can you connect to the server?
   - Can you see BIDORA database?
   - Can you query: `SELECT * FROM Auctions`?

## 📚 Related Files

- `database/BIDORA_Database.sql` - Main database script
- `database/FIX_Foreign_Keys.sql` - Foreign key fix
- `DATABASE_FIX_INSTRUCTIONS.md` - Foreign key error fix
- `QUICK_START.md` - Complete setup guide

---

**Problem:** Backend can't find Auctions table
**Solution:** Complete database setup in SSMS
**Time:** 5 minutes
**Result:** Backend runs without errors ✅
