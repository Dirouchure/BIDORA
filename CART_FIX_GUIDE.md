# 🛒 Cart Fix Guide - Complete Solution

## 🎯 Problem
Cart is not working properly due to missing database table and mismatched backend code.

## ✅ Solution (3 Steps)

### Step 1: Create Cart Table in Database

**Open SQL Server Management Studio (SSMS):**

1. Connect to your database server
2. Click **"New Query"**
3. Open the file: `database/CREATE_CART_TABLE.sql`
4. Click **"Execute"** (or press F5)

**OR Copy & Paste this SQL:**

```sql
USE BIDORA;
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
```

**Expected Result:**
```
CartItems table created successfully!
You can now use the shopping cart feature.
```

---

### Step 2: Restart Backend Server

**Stop the current backend:**
- Press `Ctrl + C` in the backend terminal

**Start it again:**
```powershell
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Expected Output:**
```
BIDORA server running on port 5000
Environment: development
```

---

### Step 3: Test the Cart

**A. Add Product to Cart:**

1. Go to: http://localhost:3000/products
2. Click **"🛒 Add to Cart"** on any product
3. You should see: **"✅ Product added to cart!"** (green notification)

**B. View Cart:**

1. Click the **"Cart"** icon in navigation
2. You should see your products listed with:
   - Product image
   - Name and description
   - Quantity controls (+/-)
   - Remove button
   - Price and subtotal

**C. Update Quantity:**

1. Click **"+"** button to increase quantity
2. Click **"-"** button to decrease quantity
3. Quantities update automatically

**D. Remove Item:**

1. Click **"Remove"** button
2. Confirm removal
3. Item disappears from cart

---

## 🎨 Cart Features Now Working

### ✅ What Works:

1. **Add to Cart**
   - From Products page
   - From Product Detail page
   - Toast notification on success
   - Duplicate detection (increases quantity if already in cart)

2. **View Cart**
   - See all cart items
   - Product images and details
   - Individual item subtotals
   - Order summary with total

3. **Update Quantity**
   - Increase quantity (+)
   - Decrease quantity (-)
   - Automatic stock validation
   - Updates total in real-time

4. **Remove Items**
   - Remove individual items
   - Confirmation dialog
   - Updates cart immediately

5. **Cart Summary**
   - Subtotal
   - Shipping info
   - Tax calculation
   - Grand total
   - Item count

6. **Checkout Button**
   - Proceeds to checkout
   - Validates cart not empty

---

## 📊 Database Structure

### CartItems Table:

| Column | Type | Description |
|--------|------|-------------|
| CartItemID | INT | Primary key (auto-increment) |
| UserID | INT | References Users table |
| ProductID | INT | References Products table |
| Quantity | INT | Number of items (1-999) |
| CreatedAt | DATETIME2 | When added to cart |
| UpdatedAt | DATETIME2 | Last update time |

### Key Features:
- ✅ Foreign keys to Users and Products
- ✅ Unique constraint (one product per user)
- ✅ Quantity validation (1-999)
- ✅ Cascade delete (removes cart items when user/product deleted)
- ✅ Indexes for performance

---

## 🔧 Backend API Endpoints

### 1. GET /api/cart
**Get user's cart**

**Response:**
```json
{
  "success": true,
  "cart": {
    "items": [
      {
        "CartItemID": 1,
        "ProductID": 5,
        "ProductName": "Smartphone X Pro",
        "Description": "Latest flagship...",
        "Price": 12500,
        "StockQuantity": 50,
        "ImageURL": null,
        "Quantity": 2,
        "Subtotal": 25000
      }
    ],
    "total": 25000,
    "itemCount": 1
  }
}
```

### 2. POST /api/cart
**Add item to cart**

**Request:**
```json
{
  "productId": 5,
  "quantity": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product added to cart successfully"
}
```

### 3. PUT /api/cart/:itemId
**Update quantity**

**Request:**
```json
{
  "quantity": 3
}
```

**Response:**
```json
{
  "success": true,
  "message": "Cart updated successfully"
}
```

### 4. DELETE /api/cart/:itemId
**Remove item**

**Response:**
```json
{
  "success": true,
  "message": "Item removed from cart"
}
```

### 5. DELETE /api/cart
**Clear entire cart**

**Response:**
```json
{
  "success": true,
  "message": "Cart cleared successfully"
}
```

---

## 🎯 Testing Checklist

**After running the SQL script and restarting backend:**

### As a Buyer:

1. **Add Products to Cart:**
   - [ ] Go to Products page
   - [ ] Click "Add to Cart" on 2-3 products
   - [ ] See green notification each time
   - [ ] No errors in browser console

2. **View Cart:**
   - [ ] Click Cart icon in navigation
   - [ ] See all added products
   - [ ] Verify product names, prices, quantities
   - [ ] Check total calculation is correct

3. **Update Quantities:**
   - [ ] Click "+" button to increase
   - [ ] Click "-" button to decrease
   - [ ] Verify total updates automatically
   - [ ] Try increasing beyond stock (should show error)

4. **Remove Items:**
   - [ ] Click "Remove" button
   - [ ] Confirm removal dialog
   - [ ] Item disappears
   - [ ] Total updates

5. **Empty Cart:**
   - [ ] Remove all items
   - [ ] See "Your cart is empty" message
   - [ ] "Browse Products" button appears

6. **Stock Validation:**
   - [ ] Try adding more than available stock
   - [ ] Should see error message
   - [ ] Cart doesn't update with invalid quantity

---

## 🐛 Troubleshooting

### Issue: "Failed to load cart"

**Solution:**
1. Check database connection in backend
2. Verify CartItems table exists: `SELECT * FROM CartItems`
3. Check backend console for errors
4. Restart backend server

### Issue: "Failed to add to cart"

**Solution:**
1. Make sure you're logged in
2. Check product exists and is active
3. Verify stock is available
4. Check browser console for errors
5. Verify backend is running on port 5000

### Issue: Can't update quantity

**Solution:**
1. Check CartItemID exists in database
2. Verify user owns the cart item
3. Check stock availability
4. Look at backend console for errors

### Issue: Remove button not working

**Solution:**
1. Check if confirmation dialog appears
2. Verify user is logged in
3. Check backend logs
4. Try refreshing the page

### Issue: Total not calculating

**Solution:**
1. Refresh the cart page
2. Check database: `SELECT * FROM CartItems WHERE UserID = [your_user_id]`
3. Verify Price and Quantity are numbers
4. Check for null values

---

## 📝 SQL Queries for Debugging

### Check if CartItems table exists:
```sql
SELECT * FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME = 'CartItems'
```

### View all cart items:
```sql
SELECT * FROM CartItems
```

### View cart with product details:
```sql
SELECT 
    ci.CartItemID,
    u.FullName AS UserName,
    p.ProductName,
    ci.Quantity,
    p.Price,
    (ci.Quantity * p.Price) AS Subtotal
FROM CartItems ci
INNER JOIN Users u ON ci.UserID = u.UserID
INNER JOIN Products p ON ci.ProductID = p.ProductID
ORDER BY ci.CreatedAt DESC
```

### View cart for specific user:
```sql
-- Replace 1 with actual UserID
SELECT 
    ci.*,
    p.ProductName,
    p.Price,
    (ci.Quantity * p.Price) AS Subtotal
FROM CartItems ci
INNER JOIN Products p ON ci.ProductID = p.ProductID
WHERE ci.UserID = 1
```

### Clear a specific user's cart:
```sql
-- Replace 1 with actual UserID
DELETE FROM CartItems WHERE UserID = 1
```

### Check cart statistics:
```sql
SELECT 
    COUNT(DISTINCT UserID) AS TotalUsersWithCart,
    COUNT(*) AS TotalCartItems,
    SUM(Quantity) AS TotalProductsInCarts,
    SUM(ci.Quantity * p.Price) AS TotalCartValue
FROM CartItems ci
INNER JOIN Products p ON ci.ProductID = p.ProductID
```

---

## 🎉 Success Indicators

**You'll know it's working when:**

1. ✅ No errors when adding products to cart
2. ✅ Green notification appears: "✅ Product added to cart!"
3. ✅ Cart icon shows item count badge
4. ✅ Cart page displays all products correctly
5. ✅ Quantity updates work smoothly
6. ✅ Remove button deletes items
7. ✅ Total calculates accurately
8. ✅ Empty cart shows appropriate message

---

## 🚀 Next Steps After Cart is Working

1. **Test Checkout Flow:**
   - Add items to cart
   - Click "Proceed to Checkout"
   - Fill delivery information
   - Complete order

2. **Test as Different Users:**
   - Login as User A
   - Add items to cart
   - Logout
   - Login as User B
   - Cart should be empty (different user)
   - Each user has their own cart

3. **Test Stock Validation:**
   - Add maximum stock to cart
   - Try adding more
   - Should show error

4. **Test Multiple Sessions:**
   - Open two browsers
   - Login as same user in both
   - Add to cart in one
   - Refresh other browser
   - Cart should update

---

## 📞 Still Having Issues?

**Check these files have been updated:**
- ✅ `backend/controllers/cartController.js` - Fixed version
- ✅ `database/CREATE_CART_TABLE.sql` - Run in SSMS
- ✅ Backend restarted

**Common mistakes:**
- ❌ Forgot to run SQL script
- ❌ Didn't restart backend
- ❌ Not logged in when testing
- ❌ Using old tab (need to refresh)

---

**After following this guide, your cart should be fully functional! 🎉**

**Test it now:**
1. Run SQL script
2. Restart backend
3. Go to http://localhost:3000/products
4. Add products to cart
5. View and manage your cart!

---

**Last Updated:** December 9, 2026
**Version:** 2.0.0
