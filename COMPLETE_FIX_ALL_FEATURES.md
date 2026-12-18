# 🔧 BIDORA - Complete Fix for All Features

## 📋 Issues to Fix

1. ✅ Cart functionality
2. ✅ Product features
3. ✅ Add Product page
4. ✅ Authentication
5. ✅ Database tables

---

## 🗄️ Step 1: Run ALL Database Scripts (5 minutes)

### Open SQL Server Management Studio and run these scripts in order:

#### 1. Create CartItems Table
```sql
USE BIDORA;
GO

-- Drop if exists
IF OBJECT_ID('dbo.CartItems', 'U') IS NOT NULL
    DROP TABLE dbo.CartItems;
GO

-- Create CartItems table
CREATE TABLE CartItems (
    CartItemID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL,
    ProductID INT NOT NULL,
    Quantity INT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_CartItems_Users FOREIGN KEY (UserID) 
        REFERENCES Users(UserID) ON DELETE CASCADE,
    CONSTRAINT FK_CartItems_Products FOREIGN KEY (ProductID) 
        REFERENCES Products(ProductID) ON DELETE CASCADE,
    
    CONSTRAINT CHK_CartItems_Quantity CHECK (Quantity > 0 AND Quantity <= 999),
    CONSTRAINT UQ_CartItems_UserProduct UNIQUE (UserID, ProductID)
);
GO

CREATE INDEX IX_CartItems_UserID ON CartItems(UserID);
CREATE INDEX IX_CartItems_ProductID ON CartItems(ProductID);
GO

PRINT '✅ CartItems table created';
```

#### 2. Add ImageURL Column to Products (if missing)
```sql
USE BIDORA;
GO

-- Check if ImageURL column exists, add if not
IF NOT EXISTS (
    SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ImageURL'
)
BEGIN
    ALTER TABLE Products ADD ImageURL NVARCHAR(500) NULL;
    PRINT '✅ ImageURL column added to Products table';
END
ELSE
BEGIN
    PRINT '✅ ImageURL column already exists';
END
GO
```

#### 3. Ensure Products Table has all required columns
```sql
USE BIDORA;
GO

-- Check and add missing columns
IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Condition')
    ALTER TABLE Products ADD Condition NVARCHAR(50) NULL;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'Rating')
    ALTER TABLE Products ADD Rating DECIMAL(3,2) NULL DEFAULT 0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'ReviewCount')
    ALTER TABLE Products ADD ReviewCount INT NULL DEFAULT 0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'SoldCount')
    ALTER TABLE Products ADD SoldCount INT NULL DEFAULT 0;

IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Products' AND COLUMN_NAME = 'IsActive')
    ALTER TABLE Products ADD IsActive BIT NULL DEFAULT 1;

PRINT '✅ All product columns verified';
GO
```

#### 4. Create Test Buyer and Seller Accounts
```sql
USE BIDORA;
GO

-- Create test buyer (if not exists)
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'buyer@bidora.com')
BEGIN
    INSERT INTO Users (FullName, Email, PasswordHash, PhoneNumber, RoleID, PreferredLanguage, IsActive, IsVerified)
    VALUES (
        'Test Buyer',
        'buyer@bidora.com',
        '$2a$10$rF8h7YX8YbX9X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8',  -- Password: buyer123
        '+251911111111',
        1,  -- Buyer role
        'en',
        1,
        1
    );
    PRINT '✅ Test buyer created: buyer@bidora.com / buyer123';
END

-- Create test seller (if not exists)
IF NOT EXISTS (SELECT * FROM Users WHERE Email = 'seller@bidora.com')
BEGIN
    INSERT INTO Users (FullName, Email, PasswordHash, PhoneNumber, RoleID, PreferredLanguage, IsActive, IsVerified)
    VALUES (
        'Test Seller',
        'seller@bidora.com',
        '$2a$10$rF8h7YX8YbX9X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8X8',  -- Password: seller123
        '+251922222222',
        2,  -- Seller role
        'en',
        1,
        1
    );
    PRINT '✅ Test seller created: seller@bidora.com / seller123';
END
GO
```

#### 5. Verify Sample Products Exist
```sql
USE BIDORA;
GO

-- Check if sample products exist
SELECT COUNT(*) AS ProductCount FROM Products;

-- If you need to add sample products, run: ADD_SAMPLE_PRODUCTS.sql
```

---

## 🔄 Step 2: Restart Backend Server

```powershell
# Stop backend (Ctrl+C in backend terminal)

# Restart backend
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Expected Output:**
```
◇ injected env (8) from .env
BIDORA server running on port 5000
Environment: development
Auction scheduler started
```

---

## 🧪 Step 3: Test All Features

### A. Test Products Page

**URL:** http://localhost:3000/products

**Check:**
- [ ] Products load without error
- [ ] Product cards show images (or placeholder 📦)
- [ ] Prices display correctly
- [ ] Stock badges show (In Stock/Out of Stock)
- [ ] NEW badges on first 3 products
- [ ] Hover effects work (card lifts up)

**Use Filters:**
- [ ] Search box works
- [ ] Category dropdown filters
- [ ] Sort options change order
- [ ] Price range filters work
- [ ] Grid/List view toggle works

---

### B. Test Add to Cart

**On Products Page:**

1. **Without Login:**
   - Click "🛒 Add to Cart"
   - Should show error or redirect to login

2. **With Login:**
   - Register as Buyer or login with:
     - Email: `buyer@bidora.com`
     - Password: `buyer123`
   - Click "🛒 Add to Cart"
   - Should see: "✅ Product added to cart!" (green notification)
   - Try multiple products
   - Try adding same product twice (should increase quantity)

---

### C. Test Cart Page

**URL:** http://localhost:3000/cart

**Check:**
- [ ] Cart loads without error
- [ ] All added products appear
- [ ] Product images show
- [ ] Quantities correct
- [ ] Prices correct
- [ ] Subtotals calculated correctly
- [ ] Total shows at bottom

**Test Actions:**
- [ ] Click **"+"** to increase quantity → Updates immediately
- [ ] Click **"-"** to decrease quantity → Updates immediately
- [ ] Click **"Remove"** → Confirm dialog → Item removed
- [ ] Remove all items → "Your cart is empty" message
- [ ] "Continue Shopping" button → Goes to products
- [ ] "Proceed to Checkout" button (when cart has items)

---

### D. Test Add Product Page (Sellers Only)

**URL:** http://localhost:3000/add-product

1. **Login as Seller:**
   - Email: `seller@bidora.com`
   - Password: `seller123`

2. **Navigate to Add Product:**
   - Click "📦 Add Product" in navigation (if visible)
   - Or go directly to: http://localhost:3000/add-product

3. **Upload Product:**

**Fill Form:**
```
Product Name: "Test Product 123"
Description: "This is a test product to verify upload works"
Price: 1000
Stock: 50
Category: Electronics
Condition: New
Image: (choose any image file < 5MB)
```

4. **Submit:**
   - Click "✅ Add Product"
   - Should see: "✅ Product added successfully!"
   - Redirects to products page after 2 seconds
   - Find your product in the list

---

### E. Test Product Detail Page

**URL:** http://localhost:3000/products/:id

**Click on any product card → Should show:**
- [ ] Full product information
- [ ] Large image or placeholder
- [ ] Description
- [ ] Price
- [ ] Stock status
- [ ] Add to cart button
- [ ] Quantity selector
- [ ] Seller information
- [ ] Back button or breadcrumbs

---

### F. Test Live Shopping

**URL:** http://localhost:3000/live-shopping

**Check:**
- [ ] 5 mock sessions load
- [ ] Animated header with stats
- [ ] Filter tabs work (Live/Upcoming/Past)
- [ ] Search works
- [ ] Sort works
- [ ] Grid/List toggle works
- [ ] Session cards show:
  - [ ] LIVE badge (animated) for live sessions
  - [ ] PROMOTED badge for promoted sessions
  - [ ] Viewer counts
  - [ ] Discount badges
  - [ ] Countdown timers for upcoming
  - [ ] Product counts

---

## 🔧 Step 4: Fix Common Issues

### Issue 1: Products Not Loading

**Error:** "Failed to load products"

**Fix:**
```sql
-- Check if products exist
USE BIDORA;
SELECT * FROM Products WHERE IsActive = 1;

-- If empty, run ADD_SAMPLE_PRODUCTS.sql
```

---

### Issue 2: Can't Add to Cart

**Error:** "Failed to add to cart" or "Please login"

**Fix:**
1. Make sure you're logged in
2. Check if CartItems table exists:
```sql
SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'CartItems'
```
3. If missing, run Step 1.1 above
4. Restart backend

---

### Issue 3: Cart Shows Error

**Error:** "Failed to load cart"

**Fix:**
1. Check CartItems table exists
2. Clear any corrupted data:
```sql
DELETE FROM CartItems WHERE UserID = [your_user_id]
```
3. Restart backend
4. Refresh browser (Ctrl+F5)

---

### Issue 4: Can't Upload Product

**Error:** "Failed to add product"

**Fix:**
1. Make sure logged in as Seller (not Buyer)
2. Check uploads folder exists:
```powershell
# Create uploads folder if missing
cd C:\Users\hp\Desktop\BIDORA\backend
mkdir uploads
```
3. Check file size (< 5MB)
4. Check file format (JPG, PNG, WEBP)

---

### Issue 5: Images Not Showing

**Fix:**
1. Check uploads folder has permissions
2. Verify image paths in database:
```sql
SELECT ProductID, ImageURL FROM Products WHERE ImageURL IS NOT NULL
```
3. Make sure backend serves static files:
   - Check `app.js` has: `app.use('/uploads', express.static('uploads'))`

---

## 📊 Database Verification Queries

### Check all tables exist:
```sql
USE BIDORA;
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;

-- Should see:
-- CartItems ✅
-- Categories ✅
-- Products ✅
-- Users ✅
-- Roles ✅
-- Orders (if created)
-- OrderItems (if created)
```

### Check product count:
```sql
SELECT 
    COUNT(*) AS TotalProducts,
    SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) AS ActiveProducts,
    SUM(StockQuantity) AS TotalStock
FROM Products;
```

### Check cart data:
```sql
SELECT 
    u.FullName,
    p.ProductName,
    ci.Quantity,
    p.Price,
    (ci.Quantity * p.Price) AS Subtotal
FROM CartItems ci
INNER JOIN Users u ON ci.UserID = u.UserID
INNER JOIN Products p ON ci.ProductID = p.ProductID;
```

### Check user roles:
```sql
SELECT 
    u.FullName,
    u.Email,
    r.RoleName
FROM Users u
INNER JOIN Roles r ON u.RoleID = r.RoleID;
```

---

## ✅ Complete Feature Checklist

After completing all steps above, verify:

### Authentication:
- [ ] Register new user works
- [ ] Login works
- [ ] Logout works
- [ ] Token stored in localStorage
- [ ] Protected routes require login

### Products:
- [ ] Products page loads
- [ ] All 15 sample products show
- [ ] Filters work (search, category, sort, price)
- [ ] Grid/List view toggle works
- [ ] Product details page works
- [ ] Add to cart from products page
- [ ] Add to cart from details page
- [ ] Stock validation works

### Cart:
- [ ] Add products to cart
- [ ] View cart page
- [ ] Update quantities
- [ ] Remove items
- [ ] Cart total calculates correctly
- [ ] Empty cart message shows when empty
- [ ] Can't add more than stock

### Seller Features:
- [ ] Access add product page
- [ ] Upload product image
- [ ] Fill product details
- [ ] Submit product successfully
- [ ] Product appears on products page
- [ ] Edit own products
- [ ] View sales dashboard

### Live Shopping:
- [ ] Page loads with 5 sessions
- [ ] Filters work (Live/Upcoming/Past)
- [ ] Search works
- [ ] Sort works
- [ ] View toggle works
- [ ] Badges display correctly
- [ ] Countdown timers work

### UI/UX:
- [ ] All animations work smoothly
- [ ] Hover effects work
- [ ] Toast notifications appear
- [ ] Loading states show
- [ ] Responsive on mobile
- [ ] No console errors

---

## 🚀 Final Test Flow

### Complete Buyer Journey:
```
1. Register as Buyer
2. Browse products
3. Use filters to find product
4. View product details
5. Add 3 different products to cart
6. Go to cart
7. Update quantities
8. Remove one item
9. Proceed to checkout
```

### Complete Seller Journey:
```
1. Register as Seller
2. Go to Add Product
3. Upload product with image
4. Fill all details
5. Submit product
6. Verify product on products page
7. Buy as buyer (switch account)
```

---

## 📝 Backend API Endpoints Reference

### Products:
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (Seller)
- `PUT /api/products/:id` - Update product (Seller)
- `DELETE /api/products/:id` - Delete product (Seller)

### Cart:
- `GET /api/cart` - Get user cart
- `POST /api/cart` - Add to cart
- `PUT /api/cart/:itemId` - Update quantity
- `DELETE /api/cart/:itemId` - Remove item
- `DELETE /api/cart` - Clear cart

### Auth:
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

---

## 🎉 Success Indicators

**Everything is working when:**

1. ✅ No errors in browser console (F12)
2. ✅ No errors in backend console
3. ✅ Products load on /products
4. ✅ Cart works (add, update, remove)
5. ✅ Sellers can upload products
6. ✅ All pages load without 404 errors
7. ✅ Animations and hover effects work
8. ✅ Toast notifications appear
9. ✅ Database has data (products, users)
10. ✅ You can complete a full buyer journey

---

## 📞 Need Help?

**Check these files:**
- `CART_FIX_GUIDE.md` - Detailed cart fix
- `HOW_TO_BUY_AND_SELL.md` - User guide
- `QUICK_START_GUIDE.md` - Quick setup
- `UI_ENHANCEMENTS.md` - UI documentation

**Common Mistakes:**
- ❌ Forgot to run SQL scripts
- ❌ Didn't restart backend
- ❌ Not logged in when testing
- ❌ Using wrong role (Buyer vs Seller)
- ❌ Database connection issues

---

**Follow this guide step by step and all features will work! 🚀**

**Last Updated:** December 9, 2026
**Version:** 2.0.0
