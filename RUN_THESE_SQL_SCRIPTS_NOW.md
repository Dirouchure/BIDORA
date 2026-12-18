# 🚨 FIX DATABASE - Run These 3 SQL Scripts

## The Problem
Your database tables use **snake_case** (product_id, user_id) but backend code expects **PascalCase** (ProductID, UserID).

This is why:
- ❌ Products page shows "Failed to load products"
- ❌ Login/Register might fail
- ❌ Cart won't work

---

## ✅ THE FIX (3 SQL Scripts to Run)

### Open SQL Server Management Studio (SSMS)

1. **Connect to your database server**
2. **Run these 3 scripts IN ORDER:**

---

### Script 1: Fix Products Table (MOST IMPORTANT)
**File:** `database/URGENT_FIX_PRODUCTS_TABLE.sql`

**What it does:**
- Renames product_id → ProductID
- Renames seller_id → SellerID  
- Renames category_id → CategoryID
- Renames price → Price
- Renames stock_quantity → StockQuantity
- Adds ProductName, Description columns
- Converts status → IsActive (BIT)
- Adds Rating, ReviewCount, SoldCount

**How to run:**
1. In SSMS, click **File → Open → File**
2. Select: `C:\Users\hp\Desktop\BIDORA\database\URGENT_FIX_PRODUCTS_TABLE.sql`
3. Press **F5** (Execute)

**Expected output:**
```
Products table fixed successfully!
✅ Done! Backend should now work correctly.
```

---

### Script 2: Fix Users Table
**File:** `database/FIX_USERS_TABLE.sql`

**What it does:**
- Renames user_id → UserID
- Renames full_name → FullName
- Renames email → Email
- Renames password_hash → PasswordHash
- Renames role_id → RoleID
- And all other user columns

**How to run:**
1. In SSMS, open: `database/FIX_USERS_TABLE.sql`
2. Press **F5**

**Expected output:**
```
✓ Users table exists
✓ Renamed [columns]
Database Check Complete!
```

---

### Script 3: Create CartItems Table
**File:** `database/CREATE_CART_TABLE.sql`

**What it does:**
- Creates CartItems table with PascalCase columns
- CartItemID, UserID, ProductID, Quantity
- Foreign keys to Users and Products

**How to run:**
1. In SSMS, open: `database/CREATE_CART_TABLE.sql`
2. Press **F5**

**Expected output:**
```
✓ CartItems table created successfully!
```

---

## 🎯 After Running All 3 Scripts

### Test if it worked:

#### 1. Restart Backend
```powershell
# Stop the current server (Ctrl+C)
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Should show:**
```
BIDORA server running on port 5000
Environment: development
Auction scheduler started
```

#### 2. Test Products API
Open in browser: http://localhost:5000/api/products

**Should return JSON:**
```json
{
  "success": true,
  "products": [ ... ],
  "total": 15
}
```

#### 3. Open Products Page
Open: http://localhost:3000/products

**Should show:**
- ✅ Products loading
- ✅ Filters working
- ✅ Grid/List view toggle
- ✅ Add to Cart buttons

---

## 🔍 Verify Database Fix

Run this test script:
```powershell
cd C:\Users\hp\Desktop\BIDORA\backend
node test-products.js
```

**Expected output:**
```
✓ Products table exists
✓ All required columns exist
Active products: 15
✅ Database check complete!
```

---

## 📋 Summary of What We Fixed Today

### Backend Files Fixed:
1. ✅ `backend/routes/cartRoutes.js` - Fixed auth middleware import
2. ✅ `backend/controllers/cartController.js` - Uses PascalCase columns
3. ✅ `backend/controllers/productController.js` - Uses PascalCase columns
4. ✅ `backend/controllers/authController.js` - Uses PascalCase columns

### Frontend Files Created:
1. ✅ `frontend/src/pages/Products.jsx` - Beautiful product grid with filters
2. ✅ `frontend/src/pages/Cart.jsx` - Full shopping cart
3. ✅ `frontend/src/pages/ProductDetail.jsx` - Product details page
4. ✅ `frontend/src/pages/LiveShopping.jsx` - Live shopping sessions
5. ✅ `frontend/src/pages/AddProduct.jsx` - Seller product upload

### Database Scripts Created:
1. ✅ `database/URGENT_FIX_PRODUCTS_TABLE.sql` - **RUN THIS FIRST!**
2. ✅ `database/FIX_USERS_TABLE.sql` - **RUN THIS SECOND!**
3. ✅ `database/CREATE_CART_TABLE.sql` - **RUN THIS THIRD!**

---

## 🆘 If Still Not Working

### Error: "Failed to load products"
**Solution:** Run `URGENT_FIX_PRODUCTS_TABLE.sql` again

### Error: "Invalid column name 'ProductID'"
**Solution:** SQL script didn't run successfully, check SSMS output

### Error: "Cannot find module"
**Solution:** 
```powershell
cd backend
npm install
```

### Error: "Database connection failed"
**Solution:** Check `backend/.env` file:
```env
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=sa
DB_PASSWORD=your_password
```

---

## ✅ Complete Feature Testing Checklist

After fixing database, test these features:

### Products Page
- [ ] Products load and display
- [ ] Search works
- [ ] Category filter works
- [ ] Price filter works
- [ ] Grid/List view toggle works
- [ ] Add to Cart shows toast notification

### Cart Page
- [ ] Cart items display
- [ ] Quantity +/- buttons work
- [ ] Remove item works
- [ ] Clear cart works
- [ ] Order summary shows correct total

### Live Shopping
- [ ] Live sessions display
- [ ] Timer countdown works
- [ ] Join session button works
- [ ] Filter tabs work (All/Active/Upcoming/Ended)

### Add Product (Sellers)
- [ ] Upload image works
- [ ] Bilingual fields (English/Oromoo)
- [ ] Form validation works
- [ ] Success notification appears
- [ ] Product appears in products list

---

## 🎉 When Everything Works

Your BIDORA marketplace will have:
- ✅ Beautiful product browsing with filters
- ✅ Working shopping cart
- ✅ Live shopping sessions
- ✅ Seller product uploads
- ✅ Bilingual support (English/Afaan Oromoo)
- ✅ Responsive design
- ✅ Toast notifications
- ✅ Grid and List views

---

**Next:** Run the 3 SQL scripts in SSMS, then restart your backend!
