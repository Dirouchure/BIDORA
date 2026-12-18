# 🛒 COMPLETE GUIDE - How Customers Can Buy Products

## 🎯 Problem: "Add to Cart" and "Buy" buttons not working

### **Root Cause:** CartItems table doesn't exist in database yet

---

## ✅ SOLUTION (3 Simple Steps):

### **STEP 1: Create CartItems Table in Database** ⚠️ CRITICAL

#### **Option A: Using SQL Server Management Studio (RECOMMENDED)**

1. **Open SQL Server Management Studio (SSMS)**

2. **Connect to your server:**
   - Server: `DESKTOP-5ECA5PQ\SQLEXPRESS`
   - Authentication: Windows Authentication
   - Click "Connect"

3. **Click "New Query"** button (top toolbar)

4. **Copy ALL this SQL** (from the file you have open: `CREATE_CART_TABLE.sql`):

```sql
-- Create CartItems table if it doesn't exist
USE BIDORA;
GO

-- Check if table exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CartItems')
BEGIN
    PRINT '📦 Creating CartItems table...';
    
    CREATE TABLE CartItems (
        CartItemID INT PRIMARY KEY IDENTITY(1,1),
        UserID INT NOT NULL,
        ProductID INT NOT NULL,
        Quantity INT NOT NULL DEFAULT 1,
        CreatedAt DATETIME DEFAULT GETDATE(),
        UpdatedAt DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_CartItems_Users FOREIGN KEY (UserID) 
            REFERENCES Users(UserID) ON DELETE CASCADE,
        CONSTRAINT FK_CartItems_Products FOREIGN KEY (ProductID) 
            REFERENCES Products(ProductID) ON DELETE CASCADE,
        CONSTRAINT CHK_Quantity CHECK (Quantity > 0)
    );
    
    -- Create index for faster queries
    CREATE INDEX IX_CartItems_UserID ON CartItems(UserID);
    CREATE INDEX IX_CartItems_ProductID ON CartItems(ProductID);
    
    -- Unique constraint: one user can have only one entry per product
    CREATE UNIQUE INDEX UX_CartItems_UserProduct ON CartItems(UserID, ProductID);
    
    PRINT '✅ CartItems table created successfully!';
END
ELSE
BEGIN
    PRINT '✅ CartItems table already exists';
END
GO

-- Verify table structure
SELECT 
    'CartItems' AS TableName,
    COUNT(*) AS TotalItems
FROM CartItems;
GO

PRINT '✅ Cart system is ready!';
GO
```

5. **Paste into the query window**

6. **Click "Execute"** button (or press F5)

7. **Look at "Messages" tab** - You should see:
   ```
   📦 Creating CartItems table...
   ✅ CartItems table created successfully!
   
   TableName    TotalItems
   CartItems    0
   
   ✅ Cart system is ready!
   ```

8. **DONE!** ✅ Table is now created!

---

#### **Option B: Quick Check if Table Exists**

Run this query to check:
```sql
USE BIDORA;
SELECT * FROM sys.tables WHERE name = 'CartItems';
```

If it returns a row, table exists ✅  
If it returns nothing, run Option A above ⚠️

---

### **STEP 2: Verify Backend is Running** ✅

1. **Check if backend server is running:**
   - Open browser
   - Go to: http://localhost:5000/api/products
   - Should see JSON with products

2. **If NOT running, start it:**
   ```powershell
   cd backend
   node server.js
   ```
   - Leave this terminal open!

---

### **STEP 3: Test the Shopping Flow** 🛍️

#### **A. Create/Login to Account**

1. **Go to:** http://localhost:3000/register

2. **Fill in registration form:**
   - Full Name: `Test Customer`
   - Email: `customer@test.com`
   - Password: `password123`
   - Phone: `0912345678`
   - Language: Choose any
   - **Important:** Select **"Buy Products"** (Buyer role)

3. **Click "Create Account"**

4. **You'll be automatically logged in**

---

#### **B. Browse Products**

1. **Go to:** http://localhost:3000/products

2. **You should see products with images**

3. **If NO products shown:**
   - Products might not be in database
   - See "Adding Products" section below

---

#### **C. Add Items to Cart** 🛒

1. **On Products page, click any product**

2. **Click "🛒 Add to Cart" button**

3. **Should see green notification:**
   - 🇬🇧 English: "✅ Product added to cart!"
   - 🇪🇹 Oromoo: "✅ Oomishaan qaruuraa keessa galeera!"
   - 🇪🇹 Amharic: "✅ ምርት ወደ ጋሪ ተጨምሯል!"

4. **If you see error "Please login":**
   - You're not logged in
   - Go to /login and login first

---

#### **D. View Your Cart**

1. **Click "Cart" in top navigation**
   - Or go to: http://localhost:3000/cart

2. **You should see:**
   - All items you added
   - Quantities
   - Prices
   - Total amount

3. **You can:**
   - Change quantities (+ / -)
   - Remove items
   - Continue shopping

---

#### **E. Checkout and Buy** 💳

1. **In Cart page, click "Proceed to Checkout"**

2. **Or go directly to:** http://localhost:3000/checkout

3. **Fill in delivery information:**
   - Your name and phone
   - Delivery address
   - City and region

4. **Choose delivery method:**
   - 📦 Standard (3-5 days) - 50 ETB
   - ⚡ Express (1-2 days) - 150 ETB

5. **Choose payment method:**
   - 📱 Telebirr
   - 🏦 CBE Birr
   - 💰 M-Pesa
   - 🏛️ Awash Birr
   - 💵 E-Birr
   - 💵 Cash on Delivery

6. **Review order summary on right side**

7. **Click "🎉 Place Order"**

8. **Order is placed!** ✅

---

## 🔧 If Products Don't Show:

### **Add Sample Products to Database:**

**Option 1: Using Terminal**
```powershell
cd backend
node add-products-direct.js
```

**Option 2: Using SQL (in SSMS)**

```sql
USE BIDORA;
GO

-- Clear old products (optional)
DELETE FROM Products;
GO

-- Add sample products
INSERT INTO Products (ProductName, Description, Price, StockQuantity, CategoryID, Condition, ImageURL, Rating, ReviewCount, SoldCount, SellerID, IsActive)
VALUES 
('Apple iPhone 14 Pro', 'Latest iPhone with A16 Bionic chip, 48MP camera', 45000.00, 15, 1, 'New', 'https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=500', 4.8, 234, 89, 1, 1),
('Samsung Galaxy S23 Ultra', 'Flagship Android phone with 200MP camera', 42000.00, 20, 1, 'New', 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500', 4.7, 189, 67, 1, 1),
('MacBook Air M2', 'Thin and light laptop with M2 chip', 65000.00, 10, 1, 'New', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500', 4.9, 456, 123, 1, 1),
('Sony Headphones', 'Premium noise-cancelling wireless headphones', 15000.00, 30, 1, 'New', 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=500', 4.8, 567, 234, 1, 1),
('Nike Shoes', 'Comfortable running shoes with Air Max cushioning', 5500.00, 50, 2, 'New', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500', 4.6, 890, 456, 1, 1),
('Levi Jeans', 'Classic straight-fit jeans, 100% cotton', 2800.00, 100, 2, 'New', 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500', 4.7, 1234, 789, 1, 1),
('Adidas Shoes', 'High-performance running shoes', 6500.00, 40, 2, 'New', 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500', 4.8, 567, 234, 1, 1),
('Coffee Maker', 'Professional espresso machine', 8500.00, 25, 3, 'New', 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=500', 4.6, 345, 156, 1, 1),
('Yoga Mat', 'Non-slip exercise mat, 6mm thick', 1500.00, 80, 4, 'New', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500', 4.6, 345, 234, 1, 1),
('Backpack', 'Water-resistant laptop backpack', 3200.00, 45, 2, 'New', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500', 4.5, 234, 178, 1, 1);
GO

SELECT COUNT(*) AS TotalProducts FROM Products;
GO
```

---

## 🎯 Complete Shopping Flow:

```
1. Register/Login as Buyer
   ↓
2. Browse Products (/products)
   ↓
3. Click "Add to Cart" 🛒
   ↓
4. See success message ✅
   ↓
5. Go to Cart (/cart)
   ↓
6. Review items
   ↓
7. Click "Proceed to Checkout"
   ↓
8. Fill delivery details (/checkout)
   ↓
9. Choose delivery method
   ↓
10. Choose payment method
   ↓
11. Click "Place Order" 🎉
   ↓
12. Order completed! ✅
```

---

## 🌍 Multi-Language Shopping:

**Customers can shop in their preferred language!**

### **Switch Language:**
1. Click language dropdown (top-right corner)
2. Select: English, Oromoo, or Amharic
3. **Entire site changes instantly!**

### **What Changes:**
- ✅ Navigation menus
- ✅ Product buttons
- ✅ Cart page
- ✅ Checkout form
- ✅ Error messages
- ✅ Success notifications

---

## 🔍 Troubleshooting:

### **Problem 1: "Add to Cart" does nothing**
**Solution:**
- CartItems table missing → Run STEP 1 above
- Not logged in → Login at /login
- Backend not running → Run `node server.js` in backend folder

### **Problem 2: "Please login to add items"**
**Solution:**
- You're not logged in
- Go to http://localhost:3000/login
- Or register at http://localhost:3000/register

### **Problem 3: "No products found"**
**Solution:**
- Products not in database
- Run SQL to add products (see section above)

### **Problem 4: "Session expired"**
**Solution:**
- Token expired
- Login again
- Tokens last 24 hours

### **Problem 5: 404 on /checkout**
**Solution:**
- Already fixed! ✅
- Just refresh page

---

## ✅ Verification Checklist:

### **Before Testing:**
- [ ] CartItems table created in database (STEP 1)
- [ ] Backend server running (port 5000)
- [ ] Frontend server running (port 3000)
- [ ] Products exist in database
- [ ] User account created

### **During Testing:**
- [ ] Can see products on /products page
- [ ] "Add to Cart" button works
- [ ] Success notification appears
- [ ] Can view cart at /cart
- [ ] Can update quantities
- [ ] Can proceed to checkout
- [ ] Checkout form loads
- [ ] Can select delivery method
- [ ] Can select payment method
- [ ] Order summary shows correctly

---

## 🎉 SUCCESS! Now Customers Can:

✅ **Register as Buyer**  
✅ **Browse products in 3 languages**  
✅ **Add items to cart**  
✅ **View cart with totals**  
✅ **Update quantities**  
✅ **Remove items**  
✅ **Choose delivery method**  
✅ **Select payment method**  
✅ **Complete checkout**  
✅ **Place orders**  

---

## 📱 Payment Methods Available:

For customers when checking out:

- 📱 **Telebirr** - Mobile money
- 🏦 **CBE Birr** - Commercial Bank of Ethiopia
- 💰 **M-Pesa** - Mobile payment
- 🏛️ **Awash Birr** - Awash Bank
- 💵 **E-Birr** - Digital wallet
- 💵 **Cash on Delivery** - Pay when receiving

---

## 🚚 Delivery Options:

- 📦 **Standard Delivery** - 3-5 business days (50 ETB)
- ⚡ **Express Delivery** - 1-2 business days (150 ETB)

---

**🎊 After completing STEP 1, your customers can start shopping immediately!**

**Everything works in 3 languages: English, Afaan Oromoo, and Amharic! 🌍**
