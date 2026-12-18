# 🚀 How to Run BIDORA - Quick Start Guide

## ⚠️ PowerShell Execution Policy Issue

If you see an error like:
```
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

You need to fix PowerShell's execution policy first.

---

## ✅ Solution 1: Fix Execution Policy (Recommended)

### Open PowerShell as Administrator:
1. Press `Windows + X`
2. Select "Windows PowerShell (Admin)" or "Terminal (Admin)"
3. Run this command:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

4. Type `Y` and press Enter

### Then run the servers normally (see below)

---

## ✅ Solution 2: Use CMD Instead (Alternative)

If you can't change the execution policy, use **Command Prompt (CMD)** instead of PowerShell:

1. Press `Windows + R`
2. Type `cmd` and press Enter
3. Navigate to the project folder
4. Run the commands below

---

## 🎯 Running the Servers

### Step 1: Start the Backend Server

**Option A - Using PowerShell/Terminal:**
```powershell
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Option B - Using CMD:**
```cmd
cd C:\Users\hp\Desktop\BIDORA\backend
npm run dev
```

**Expected Output:**
```
BIDORA server running on port 5000
Environment: development
Auction scheduler started
```

✅ Backend should be running at: **http://localhost:5000**

---

### Step 2: Start the Frontend Server

**Open a NEW terminal/cmd window** (keep the backend running)

**Option A - Using PowerShell/Terminal:**
```powershell
cd C:\Users\hp\Desktop\BIDORA\frontend
npm run dev
```

**Option B - Using CMD:**
```cmd
cd C:\Users\hp\Desktop\BIDORA\frontend
npm run dev
```

**Expected Output:**
```
VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

✅ Frontend should be running at: **http://localhost:3000**

---

## 🌐 Access the Application

Once both servers are running:

1. Open your web browser
2. Go to: **http://localhost:3000**
3. You should see the beautiful new BIDORA homepage!

---

## 📋 What to Test

### 1. **Home Page** (http://localhost:3000/)
- ✨ Animated hero carousel with 3 slides
- 📊 Statistics dashboard
- 🎨 Feature cards
- 💎 Why Choose BIDORA section

### 2. **Products Page** (http://localhost:3000/products)
- 🛍️ Beautiful product grid
- 🔍 Search and filters
- 📦 Stock badges and NEW tags
- 🛒 Add to cart with toast notifications
- 🔲 Grid/List view toggle

### 3. **Live Shopping** (http://localhost:3000/live-shopping)
- 📺 5 mock live shopping sessions
- 🔴 Live status indicators with animation
- 🎁 Discount badges
- 🔍 Search and sort functionality
- 📊 Viewer counts
- ⏰ Countdown timers

### 4. **Login/Register**
- Try logging in with: **admin@bidora.com** / **admin123**
- Or register a new account

---

## 🛑 Stopping the Servers

To stop the servers:

1. Go to each terminal window
2. Press `Ctrl + C`
3. Confirm if asked

---

## 🔧 Troubleshooting

### Issue: "Cannot find module"
**Solution:**
```powershell
cd backend
npm install

cd ../frontend
npm install
```

### Issue: "Port 5000 already in use"
**Solution:**
```powershell
# Windows: Find and kill the process
netstat -ano | findstr :5000
taskkill /PID <process_id> /F
```

### Issue: "Port 3000 already in use"
**Solution:**
```powershell
# Windows: Find and kill the process
netstat -ano | findstr :3000
taskkill /PID <process_id> /F
```

### Issue: Database connection error
**Solution:**
Make sure you've run the database setup:
1. Open SQL Server Management Studio
2. Run: `database/SETUP_DATABASE_COMPLETE.sql`
3. Run: `database/ADD_SAMPLE_PRODUCTS.sql`

Or use the batch file:
```cmd
cd C:\Users\hp\Desktop\BIDORA\database
SETUP_ALL.bat
```

---

## 📱 Browser Compatibility

The enhanced UI works best on:
- ✅ Chrome / Edge (Recommended)
- ✅ Firefox
- ✅ Safari
- ✅ Mobile browsers

---

## 🎨 What's New

### Beautiful UI Enhancements:
1. **Animated hero sections** with gradients
2. **Smooth transitions** and hover effects
3. **Interactive cards** with elevation
4. **Toast notifications** for cart actions
5. **Loading spinners** for async operations
6. **Badge system** (In Stock, Live, NEW, Promoted)
7. **Grid/List view toggle** for products
8. **Advanced filtering** system
9. **Responsive design** for all screen sizes
10. **60fps animations** throughout

---

## 📚 Documentation

For more details, see:
- `UI_ENHANCEMENTS.md` - Complete UI/UX documentation
- `COMPLETE_SETUP_GUIDE.md` - Full setup instructions
- `PRODUCTS_PAGE_ENHANCED.md` - Products page details
- `LIVE_SHOPPING_GUIDE.md` - Live shopping features

---

## ✨ Quick Visual Test

After opening http://localhost:3000:

1. **Watch the hero carousel** - Should auto-rotate every 5 seconds
2. **Hover over feature cards** - Should lift up and scale
3. **Click "Browse Products"** - Should show product grid with filters
4. **Try adding a product to cart** - Should show green notification
5. **Click "Live Shopping"** - Should show sessions with animated badges
6. **Switch Grid/List view** - Layout should change smoothly

---

## 🎉 Enjoy Your Enhanced BIDORA Marketplace!

If you see all the animations, gradients, and beautiful cards working, you're all set!

**Need help?** Check the other documentation files or the code comments.

---

**Last Updated:** December 9, 2026
**Version:** 2.0.0
