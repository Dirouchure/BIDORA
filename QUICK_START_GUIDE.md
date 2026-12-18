# 🚀 BIDORA Quick Start Guide

## ⚡ 3-Minute Setup

### 1️⃣ Start the Servers (1 minute)

```powershell
# Terminal 1 - Backend
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev

# Terminal 2 - Frontend (new terminal)
cd C:\Users\hp\Desktop\BIDORA\frontend
npm run dev
```

**Expected Result:**
- ✅ Backend: http://localhost:5000
- ✅ Frontend: http://localhost:3000

---

### 2️⃣ Open BIDORA (10 seconds)

Open browser and go to: **http://localhost:3000**

You'll see the beautiful home page with:
- 🎠 Animated carousel
- 📊 Statistics
- 🎨 Feature cards

---

### 3️⃣ Choose Your Path

## 🛒 PATH A: I Want to BUY Products

### Quick Steps:
```
1. Click "Browse Products" → See 15+ products
2. Click "Add to Cart" on any product → ✅ Success notification
3. Click Cart icon → Review items
4. Click "View Details" → See full product info
```

**Demo Login (Buyer):**
- Email: `buyer@bidora.com` (if exists)
- Password: `buyer123`

**Or Register New:**
- http://localhost:3000/register
- Role: **Buyer**

---

## 🏪 PATH B: I Want to SELL Products

### Quick Steps:
```
1. Register as Seller → Role: "Seller" (Important!)
2. Login
3. Click "📦 Add Product" in navigation
4. Upload image → Fill details → Submit
5. See your product live on Products page!
```

**Demo Login (Seller):**
- Email: `seller@bidora.com` (if exists)
- Password: `seller123`

**Or Register New:**
- http://localhost:3000/register
- Role: **Seller** ← Important!

---

## 📸 HOW TO UPLOAD A PRODUCT (Sellers)

### Visual Guide:

```
Step 1: Navigate
┌─────────────────────────────────┐
│  Navbar → "📦 Add Product"     │
└─────────────────────────────────┘

Step 2: Upload Image
┌─────────────────────────────────┐
│   📷 Preview Box                │
│   [300x300]                     │
│                                 │
│   [📁 Choose Image] ← Click    │
└─────────────────────────────────┘

Step 3: Fill Details
┌─────────────────────────────────┐
│ Product Name: [Laptop Pro 15]  │
│ Description:  [Powerful...]     │
│ Price (ETB): [45000]            │
│ Stock:       [10]               │
│ Category:    [Electronics ▼]    │
│ Condition:   [New ▼]            │
└─────────────────────────────────┘

Step 4: Submit
┌─────────────────────────────────┐
│  [❌ Cancel]  [✅ Add Product]  │
└─────────────────────────────────┘

Step 5: Success!
┌─────────────────────────────────┐
│  ✅ Product added successfully! │
└─────────────────────────────────┘
```

---

## 🛍️ HOW TO BUY A PRODUCT (Buyers)

### Visual Guide:

```
Step 1: Browse
http://localhost:3000/products

┌──────┐ ┌──────┐ ┌──────┐
│ 📦   │ │ 📦   │ │ 📦   │
│ Item │ │ Item │ │ Item │
│ 500  │ │ 1200 │ │ 450  │
│ ETB  │ │ ETB  │ │ ETB  │
│[🛒]  │ │[🛒]  │ │[🛒]  │
└──────┘ └──────┘ └──────┘

Step 2: Add to Cart
Click [🛒 Add to Cart]
↓
✅ Product added to cart!
(Green notification slides in)

Step 3: View Cart
Click Cart Icon (shows count)
↓
┌────────────────────────────────┐
│  🛒 Shopping Cart (3 items)   │
├────────────────────────────────┤
│  Item 1  [➕] 2 [➖]  [🗑️]    │
│  Item 2  [➕] 1 [➖]  [🗑️]    │
│  Item 3  [➕] 5 [➖]  [🗑️]    │
├────────────────────────────────┤
│  Subtotal:    2,500 ETB       │
│  Shipping:      100 ETB       │
│  Tax (15%):     375 ETB       │
│  ─────────────────────────    │
│  Total:       2,975 ETB       │
├────────────────────────────────┤
│  [Proceed to Checkout]        │
└────────────────────────────────┘

Step 4: Checkout
Fill delivery info → Choose payment → Place Order

Step 5: Track Order
My Orders → See status (Pending/Shipped/Delivered)
```

---

## 🎨 FEATURES OVERVIEW

### Home Page (/)
```
┌────────────────────────────────────────┐
│  🎠 ANIMATED CAROUSEL                  │
│  (3 slides, auto-rotate every 5s)     │
└────────────────────────────────────────┘

┌──────────┬──────────┬──────────┐
│ 📦 1000+ │ 🏪 150+  │ ✅ 5000+ │
│ Products │ Sellers  │ Orders   │
└──────────┴──────────┴──────────┘

┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
│ 🛍️   │ │ 📺   │ │ 🔨   │ │ 🌐   │
│ Shop │ │ Live │ │Auction│ │ Lang │
└──────┘ └──────┘ └──────┘ └──────┘
```

### Products Page (/products)
```
┌────────────────────────────────────────┐
│  🎨 PURPLE GRADIENT HERO               │
│  🛍️ Discover Amazing Products         │
└────────────────────────────────────────┘

┌────────────────────────────────────────┐
│ 🔍 [Search...] 📂 [Category ▼]       │
│ ⚡ [Sort ▼] 💰 [Min] - [Max]         │
└────────────────────────────────────────┘

[🔲 Grid] [📄 List] ← View toggle

┌──────┐ ┌──────┐ ┌──────┐
│ ✨NEW│ │      │ │      │
│ 📦   │ │ 📦   │ │ 📦   │
│ ⭐4.5│ │ ⭐4.8│ │ ⭐4.2│
│ 500  │ │ 1200 │ │ 450  │
│[🛒]  │ │[🛒]  │ │[🛒]  │
└──────┘ └──────┘ └──────┘
```

### Live Shopping (/live-shopping)
```
┌────────────────────────────────────────┐
│  📺 LIVE SHOPPING EXPERIENCE           │
│  🔴 1 Live | 👥 1,234 | 📅 4 Upcoming │
└────────────────────────────────────────┘

[🔴 ● Live] [📅 Upcoming] [📼 Past]

┌──────────────────────┐
│ ⭐ PROMOTED 🔴 LIVE │
│ ┌──────────────────┐ │
│ │ 📺 Stream       │ │
│ │ 👥 1,234        │ │
│ │ 🎁 30% OFF      │ │
│ └──────────────────┘ │
│ Electronics Flash   │
│ 📦 15 products      │
│ [🔴 Watch Live]     │
└──────────────────────┘
```

### Add Product (/add-product)
```
┌────────────────────────────────────────┐
│  📦 ADD NEW PRODUCT                    │
└────────────────────────────────────────┘

┌────────────┐  ┌────────────────────┐
│            │  │ 📸 Upload Image    │
│ 📷 Preview │  │ [📁 Choose Image]  │
│ [300x300]  │  │                    │
│            │  │ Tips:              │
└────────────┘  │ - High quality     │
                │ - Max 5MB          │
                │ - 800x800 pixels   │
                └────────────────────┘

ℹ️ Product Information

Product Name*:    [________________]
Description:      [________________]
Price (ETB)*:     [________________]
Stock Quantity*:  [________________]
Category*:        [Select... ▼]
Condition*:       [New ▼]

[❌ Cancel] [✅ Add Product]
```

---

## 🎯 Key URLs Reference

| Page | URL | Purpose |
|------|-----|---------|
| Home | / | Landing page |
| Products | /products | Browse & buy |
| Product Detail | /products/:id | Full info |
| Cart | /cart | Review cart |
| Checkout | /checkout | Complete purchase |
| Add Product | /add-product | Sellers upload |
| Live Shopping | /live-shopping | Watch live |
| Login | /login | Sign in |
| Register | /register | Sign up |
| Dashboard | /dashboard | User panel |

---

## 📊 Sample Data Available

After running `ADD_SAMPLE_PRODUCTS.sql`:

**15 Products across 5 categories:**
- 📱 Electronics (5 items): 450 - 125,000 ETB
- 👕 Fashion (3 items): 850 - 4,500 ETB
- 🏠 Home & Garden (3 items): 1,200 - 15,000 ETB
- ⚽ Sports (2 items): 950 - 8,500 ETB
- 📚 Books (2 items): 450 - 1,250 ETB

---

## 🔐 Test Accounts

### Admin:
- Email: `admin@bidora.com`
- Password: `admin123`
- Access: Everything

### Buyer (if exists):
- Email: `buyer@bidora.com`
- Password: `buyer123`
- Access: Shop, cart, orders

### Seller (if exists):
- Email: `seller@bidora.com`
- Password: `seller123`
- Access: Add products, manage listings

---

## 🎨 UI Features to Try

1. **Hover Effects**
   - Hover over product cards → Lift + scale
   - Hover over buttons → Shadow + lift
   - Hover over images → Overlay fade

2. **Animations**
   - Home carousel → Auto-rotate every 5s
   - Product cards → Staggered entrance
   - Toast notifications → Slide from right
   - LIVE badges → Pulsing animation

3. **Filters**
   - Products page → Try all filters
   - Live shopping → Switch tabs
   - Sort options → See reordering

4. **View Modes**
   - Products → Toggle Grid/List
   - Live shopping → Toggle Grid/List
   - See layout changes

5. **Search**
   - Type in search box
   - Press Enter or click Search
   - See filtered results

---

## 💡 Pro Tips

### For Testing:
1. Open two browsers (Chrome + Firefox)
2. Login as buyer in one, seller in other
3. Add product as seller
4. Buy it as buyer
5. See the full flow!

### For Demo:
1. Have sample product photos ready
2. Prepare product details (name, price, etc.)
3. Upload 2-3 products
4. Show to friends/clients
5. Demonstrate buying process

### For Development:
1. Keep HOW_TO_BUY_AND_SELL.md open
2. Test each feature mentioned
3. Check console for errors
4. Verify database updates
5. Test on mobile (responsive design)

---

## 🐛 Troubleshooting

### Product not appearing?
- Check database: Run `SELECT * FROM Products`
- Check IsActive column: Should be 1
- Refresh products page: Ctrl+F5

### Can't add to cart?
- Must be logged in as Buyer
- Check browser console for errors
- Verify backend is running (port 5000)

### Image not uploading?
- Check file size (< 5MB)
- Check file type (JPG, PNG, WEBP)
- Check backend upload middleware
- Check uploads folder permissions

### Filter not working?
- Check if products exist in category
- Try clearing filters and retry
- Check browser console
- Refresh page

---

## ✅ Feature Checklist

Test everything works:

**Buyer Features:**
- [ ] Browse products
- [ ] Search products
- [ ] Filter by category
- [ ] Sort products
- [ ] View product details
- [ ] Add to cart
- [ ] Remove from cart
- [ ] Update quantities
- [ ] See cart total
- [ ] Checkout process

**Seller Features:**
- [ ] Access add product page
- [ ] Upload product image
- [ ] Fill product details
- [ ] Submit product
- [ ] See product live
- [ ] Edit product
- [ ] Delete product
- [ ] View sales dashboard

**General Features:**
- [ ] Home carousel works
- [ ] Navigation links work
- [ ] Login/logout works
- [ ] Register works
- [ ] Language switch works
- [ ] Mobile responsive
- [ ] Animations smooth
- [ ] Hover effects work
- [ ] Toast notifications appear
- [ ] Loading states show

---

## 🎉 You're All Set!

**Start exploring BIDORA:**
- 🏠 Home: http://localhost:3000
- 🛍️ Shop: http://localhost:3000/products
- 📺 Live: http://localhost:3000/live-shopping
- 📦 Sell: http://localhost:3000/add-product

**Need detailed help?**
- Read: `HOW_TO_BUY_AND_SELL.md`
- Read: `UI_ENHANCEMENTS.md`
- Read: `WHATS_NEW.md`

**Happy Trading! 🚀**

---

**Last Updated:** December 9, 2026
**Version:** 2.0.0
