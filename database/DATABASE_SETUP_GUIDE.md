# BIDORA Database Setup Guide

## ⚠️ Foreign Key Error Fix

If you encountered foreign key errors when running `BIDORA_Database.sql`, follow these steps:

## 📋 Step-by-Step Setup

### Option 1: Run Fix Script (Recommended)

1. **Open SQL Server Management Studio (SSMS)**
2. **Connect to your SQL Server instance**
3. **Execute this script:**

```sql
USE BIDORA;
EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL';
```

4. **Then run:**
```
database/FIX_Foreign_Keys.sql
```

This will:
- Drop all existing foreign keys
- Recreate them in the correct order
- Fix any reference errors

### Option 2: Fresh Database Install

If you want to start completely fresh:

1. **Drop the database** (WARNING: This deletes all data!)

```sql
USE master;
GO
DROP DATABASE IF EXISTS BIDORA;
GO
```

2. **Run scripts in this EXACT order:**

```sql
-- 1. Create database and tables (WITHOUT foreign keys)
database/BIDORA_Database.sql

-- 2. Add foreign keys
database/FIX_Foreign_Keys.sql

-- 3. Add indexes
database/Indexes.sql

-- 4. Add stored procedures
database/StoredProcedures.sql

-- 5. Add views
database/Views.sql

-- 6. Insert seed data
database/SeedData.sql
```

## ✅ Verification

After running the fix script, verify everything is correct:

```sql
USE BIDORA;
GO

-- Check all tables exist
SELECT TABLE_NAME 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;

-- Check foreign keys
SELECT 
    fk.name AS ForeignKeyName,
    OBJECT_NAME(fk.parent_object_id) AS TableName,
    COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS ColumnName,
    OBJECT_NAME(fk.referenced_object_id) AS ReferencedTable,
    COL_NAME(fkc.referenced_object_id, fkc.referenced_column_id) AS ReferencedColumn
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fkc 
    ON fk.object_id = fkc.constraint_object_id
ORDER BY TableName, ForeignKeyName;

-- Expected output: 40+ foreign key constraints

-- Check seed data
SELECT COUNT(*) AS TotalUsers FROM Users;
SELECT COUNT(*) AS TotalRoles FROM Roles;
SELECT COUNT(*) AS TotalCategories FROM Categories;
```

## 🔍 Common Issues

### Issue: "Foreign key references invalid column"

**Cause:** Tables were created but foreign keys failed

**Solution:** Run `FIX_Foreign_Keys.sql` script

### Issue: "Table already exists"

**Cause:** Trying to create tables that already exist

**Solution:** Either:
1. Drop the database and start fresh (Option 2 above)
2. Skip table creation and only run `FIX_Foreign_Keys.sql`

### Issue: "Cannot drop database because it is currently in use"

**Solution:**
```sql
USE master;
GO
ALTER DATABASE BIDORA SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
GO
DROP DATABASE BIDORA;
GO
```

## 📊 Expected Database Structure

After successful setup, you should have:

- **25+ Tables:**
  - Users
  - Roles
  - Seller_Profiles
  - Categories
  - Products
  - Product_Images
  - Shopping_Cart
  - Orders
  - Order_Items
  - Payments
  - Deliveries
  - Auctions
  - Bids
  - Live_Sessions
  - Live_Session_Products
  - Messages
  - Reviews
  - Notifications
  - Reports
  - Admin_Logs
  - Wishlist
  - Product_Views
  - System_Settings
  - And more...

- **40+ Foreign Key Constraints**
- **10+ Stored Procedures**
- **Multiple Views**
- **Comprehensive Indexes**
- **Seed Data** (Roles, Categories, Test Users)

## 🎯 Quick Fix Command

If you just need to fix the foreign keys without re-creating tables:

```sql
-- In SSMS, execute:
USE BIDORA;
GO
-- Run the entire FIX_Foreign_Keys.sql script
```

## ✅ Success Confirmation

You'll know it worked when you see:

```
Foreign Key Constraints Fixed Successfully!
```

And you can run:

```sql
USE BIDORA;
SELECT COUNT(*) AS TotalTables FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE';
SELECT COUNT(*) AS TotalForeignKeys FROM sys.foreign_keys;
```

**Expected:**
- TotalTables: 25+
- TotalForeignKeys: 40+

---

## 🚀 Next Steps

After database is set up correctly:

1. **Configure Backend .env:**
   ```
   DB_SERVER=localhost
   DB_DATABASE=BIDORA
   DB_USER=your_username
   DB_PASSWORD=your_password
   ```

2. **Start Backend:**
   ```powershell
   cd backend
   npm run dev
   ```

3. **Test Database Connection:**
   ```
   http://localhost:5000/api/health/db
   ```

---

**Need Help?** Check the main README.md or QUICK_START.md files.
