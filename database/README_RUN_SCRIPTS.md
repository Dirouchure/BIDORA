# 🎯 Database Fix Scripts - Run in This Order

## 📊 Current Situation

```
Database (snake_case)          Backend Code (PascalCase)
━━━━━━━━━━━━━━━━━━━━          ━━━━━━━━━━━━━━━━━━━━━━━━
product_id               →     ProductID  ❌ MISMATCH!
seller_id                →     SellerID   ❌ MISMATCH!
category_id              →     CategoryID ❌ MISMATCH!

Result: Products not loading, cart not working!
```

---

## ✅ Solution Flow

```
┌─────────────────────────────────────────────┐
│  STEP 1: Open SSMS                          │
│  Connect to database server                 │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  STEP 2: Run Script 1                       │
│  File: URGENT_FIX_PRODUCTS_TABLE.sql        │
│  → Fixes Products table columns             │
│  → Most important for products to load!     │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  STEP 3: Run Script 2                       │
│  File: FIX_USERS_TABLE.sql                  │
│  → Fixes Users table columns                │
│  → Important for login/register             │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  STEP 4: Run Script 3                       │
│  File: CREATE_CART_TABLE.sql                │
│  → Creates CartItems table                  │
│  → Required for shopping cart               │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  STEP 5: Restart Backend                    │
│  cd backend                                 │
│  npm run dev                                │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│  STEP 6: Test                               │
│  Open: http://localhost:3000/products       │
│  ✅ Products should load!                   │
└─────────────────────────────────────────────┘
```

---

## 📁 Scripts in This Folder

### 1️⃣ URGENT_FIX_PRODUCTS_TABLE.sql
**Priority:** 🔴 CRITICAL - Run this first!

**What it fixes:**
```sql
Before (snake_case)          After (PascalCase)
─────────────────────        ──────────────────
product_id              →    ProductID
seller_id               →    SellerID
category_id             →    CategoryID
price                   →    Price
stock_quantity          →    StockQuantity
item_condition          →    Condition
status                  →    IsActive (BIT)
created_at              →    CreatedAt

Also adds:
  + ProductName
  + Description
  + UpdatedAt
  + Rating
  + ReviewCount
  + SoldCount
```

**How to run:**
```
1. Open SSMS
2. File → Open → File
3. Select: URGENT_FIX_PRODUCTS_TABLE.sql
4. Press F5 (Execute)
5. Check output: "✅ Done! Backend should now work correctly."
```

---

### 2️⃣ FIX_USERS_TABLE.sql
**Priority:** 🟡 HIGH - Run this second!

**What it fixes:**
```sql
Before (snake_case)          After (PascalCase)
─────────────────────        ──────────────────
user_id                 →    UserID
full_name               →    FullName
email                   →    Email
phone_number            →    PhoneNumber
password_hash           →    PasswordHash
role_id                 →    RoleID
preferred_language      →    PreferredLanguage
is_active               →    IsActive
is_verified             →    IsVerified
last_login_at           →    LastLoginAt
created_at              →    CreatedAt
updated_at              →    UpdatedAt
```

**How to run:**
```
1. In SSMS, File → Open → File
2. Select: FIX_USERS_TABLE.sql
3. Press F5
4. Check output: "✓ Users table exists, ✓ Renamed [columns]"
```

---

### 3️⃣ CREATE_CART_TABLE.sql
**Priority:** 🟢 MEDIUM - Run this third!

**What it creates:**
```sql
CartItems Table (PascalCase)
────────────────────────────
CartItemID      INT PRIMARY KEY
UserID          INT (FK → Users)
ProductID       INT (FK → Products)
Quantity        INT (1-999)
CreatedAt       DATETIME2
UpdatedAt       DATETIME2

Indexes:
  + UserID (for fast cart lookup)
  + ProductID (for product queries)
  
Constraints:
  + Foreign keys to Users & Products
  + Quantity CHECK (1-999)
```

**How to run:**
```
1. In SSMS, File → Open → File
2. Select: CREATE_CART_TABLE.sql
3. Press F5
4. Check output: "✓ CartItems table created successfully!"
```

---

## ✅ Verification

After running all 3 scripts, verify in SSMS:

```sql
-- Check Products table
SELECT TOP 5 ProductID, ProductName, Price, StockQuantity, IsActive 
FROM Products;

-- Check Users table
SELECT TOP 5 UserID, FullName, Email, RoleID, IsActive 
FROM Users;

-- Check CartItems table exists
SELECT COUNT(*) FROM CartItems;
```

**Expected:** All queries run without "Invalid column name" errors

---

## 🔧 Troubleshooting

### Error: "Invalid column name 'product_id'"
**Solution:** You need to run `URGENT_FIX_PRODUCTS_TABLE.sql`

### Error: "Object name 'CartItems' is invalid"
**Solution:** Run `CREATE_CART_TABLE.sql`

### Error: "Cannot find Users table"
**Solution:** You need to create the full database first. Contact developer.

### Scripts run but products still not loading
**Solution:** 
1. Restart backend server: `cd backend; npm run dev`
2. Clear browser cache: Ctrl+Shift+Delete
3. Check backend console for errors

---

## 📞 Testing Backend After Fix

### Test 1: Verify backend starts
```powershell
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Expected output:**
```
BIDORA server running on port 5000
Environment: development
Auction scheduler started
```

### Test 2: Test Products API
Open browser: http://localhost:5000/api/products

**Expected response:**
```json
{
  "success": true,
  "products": [
    {
      "ProductID": 1,
      "ProductName": "Sample Product",
      "Price": 100,
      "StockQuantity": 50,
      "IsActive": true
    }
  ],
  "total": 15
}
```

### Test 3: Test Products Page
Open: http://localhost:3000/products

**Expected:**
- ✅ Products display in grid
- ✅ Filters work (category, price, search)
- ✅ Grid/List toggle works
- ✅ Add to Cart shows toast notification

---

## 🎉 Success Indicators

After running all scripts and restarting backend:

```
✅ Backend starts without errors
✅ Products API returns JSON
✅ Products page displays products
✅ Filters and search work
✅ Add to Cart works
✅ Cart page shows items
✅ Login/Register work
✅ Sellers can add products
```

---

## 📚 Additional Resources

- `../RUN_THESE_SQL_SCRIPTS_NOW.md` - Detailed step-by-step guide
- `../FIX_PRODUCTS_NOW.md` - Troubleshooting guide
- `../HOW_TO_BUY_AND_SELL.md` - User guide for buyers/sellers
- `../COMPLETE_FIX_ALL_FEATURES.md` - Full feature checklist

---

**🚀 Ready? Run the 3 scripts in SSMS now, then restart your backend!**
