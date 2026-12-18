# BIDORA Quick Start Guide

## 🚀 Get Your Project Running in 3 Steps

### Step 1: Setup Database (5 minutes)

1. Open **SQL Server Management Studio (SSMS)**
2. Connect to your SQL Server instance
3. **Execute the main database script:**
   - Open and execute: `database/BIDORA_Database.sql`

4. **⚠️ Fix Foreign Keys (IMPORTANT!):**
   
   You'll see some foreign key errors - this is normal. Fix them by running:
   - Open and execute: `database/FIX_Foreign_Keys.sql`
   
   OR use the PowerShell helper:
   ```powershell
   cd database
   .\fix_database.ps1
   ```

5. **Continue with remaining scripts:**
   - `database/Indexes.sql` - Adds performance indexes
   - `database/StoredProcedures.sql` - Creates procedures
   - `database/Views.sql` - Creates views
   - `database/SeedData.sql` - Inserts initial data

**Verify:** Run this query to check:
```sql
USE BIDORA;
SELECT COUNT(*) AS Users FROM Users;
SELECT COUNT(*) AS Products FROM Products;
SELECT COUNT(*) AS Categories FROM Categories;
```

---

### Step 2: Start Backend (2 minutes)

1. **Open PowerShell** in the backend folder:
```powershell
cd c:\Users\hp\Desktop\BIDORA\backend
```

2. **Install dependencies** (first time only):
```powershell
npm install
```

3. **Configure database** - Edit `backend\.env`:
```env
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=your_username        ← Change this
DB_PASSWORD=your_password    ← Change this
DB_PORT=1433

JWT_SECRET=change_this_secret_key
PORT=5000
```

4. **Start the server**:
```powershell
npm run dev
```

✅ **Success!** You should see:
```
BIDORA server running on port 5000
```

**Test it:** Open browser → http://localhost:5000
```json
{"message": "BIDORA API is running"}
```

---

### Step 3: Start Frontend (2 minutes)

1. **Open a NEW PowerShell window** in the frontend folder:
```powershell
cd c:\Users\hp\Desktop\BIDORA\frontend
```

2. **Install dependencies** (first time only):
```powershell
npm install
```

3. **Start the development server**:
```powershell
npm run dev
```

✅ **Success!** You should see:
```
  VITE v5.0.8  ready in 500 ms
  ➜  Local:   http://localhost:3000/
```

**Open in browser:** http://localhost:3000

---

## 🎉 You're Done!

Your BIDORA marketplace is now running!

### 🌐 Access Points

| Service  | URL                      | Status |
|----------|--------------------------|--------|
| Frontend | http://localhost:3000    | ✅     |
| Backend  | http://localhost:5000    | ✅     |
| Database | SQL Server (SSMS)        | ✅     |

---

## 🧪 Quick Test

### Test 1: Create a new user

**Using PowerShell:**
```powershell
Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/register" `
  -ContentType "application/json" `
  -Body '{
    "full_name": "Test User",
    "email": "test@bidora.et",
    "phone": "+251911223344",
    "password": "password123",
    "language": "en",
    "role": "buyer"
  }'
```

### Test 2: Login

```powershell
Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" `
  -ContentType "application/json" `
  -Body '{
    "email": "test@bidora.et",
    "password": "password123"
  }'
```

### Test 3: Get products

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/products"
```

### Test 4: Test bilingual support

```powershell
# English
Invoke-RestMethod -Uri "http://localhost:5000/api/categories" `
  -Headers @{"Accept-Language"="en"}

# Afaan Oromoo
Invoke-RestMethod -Uri "http://localhost:5000/api/categories" `
  -Headers @{"Accept-Language"="om"}
```

---

## ❓ Troubleshooting

### ⚠️ Backend won't start

**Error: Cannot connect to database**
```
Solution:
1. Check SQL Server is running
2. Verify credentials in backend/.env
3. Test connection in SSMS first
```

**Error: Port 5000 already in use**
```powershell
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill the process (use the PID from above)
taskkill /PID <process_id> /F
```

### ⚠️ Frontend won't start

**Error: Port 3000 already in use**
```powershell
# Kill the process
netstat -ano | findstr :3000
taskkill /PID <process_id> /F
```

**Error: Module not found**
```powershell
# Clean install
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

### ⚠️ Database issues

**Tables not created**
```
Solution:
Execute scripts in EXACT order (1-7)
Check for error messages in SSMS output
```

---

## 📚 What's Next?

Now that your project is running:

1. **Explore the API:** http://localhost:5000
   - Try different endpoints
   - Test authentication
   - Create products, orders, auctions

2. **Customize the Frontend:**
   - Edit pages in `frontend/src/pages/`
   - Modify components in `frontend/src/components/`
   - Connect forms to the API

3. **Add Features:**
   - Implement product search
   - Add image upload
   - Create auction interface
   - Build live shopping UI

4. **Read Documentation:**
   - `README.md` - Full project overview
   - `SETUP_INSTRUCTIONS.md` - Detailed setup
   - `PROJECT_STATUS.md` - Current status

---

## 🎓 Project Structure Quick Reference

```
BIDORA/
├── frontend/           ← React app (Port 3000)
│   └── src/
│       ├── pages/      ← Add new pages here
│       ├── components/ ← Reusable UI components
│       └── services/   ← API calls
│
├── backend/           ← Express API (Port 5000)
│   ├── controllers/   ← Request handlers
│   ├── routes/        ← API endpoints
│   └── services/      ← Business logic
│
└── database/          ← SQL Server scripts
    └── *.sql          ← Execute in SSMS
```

---

## 💡 Useful Commands

### Backend
```powershell
npm run dev          # Start development server
npm start            # Start production server
npm test             # Run tests
```

### Frontend
```powershell
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

### Database
```sql
USE BIDORA;
SELECT * FROM Users;
SELECT * FROM Products;
SELECT * FROM Orders;
```

---

## 📞 Need Help?

- Check `SETUP_INSTRUCTIONS.md` for detailed guides
- Read `PROJECT_STATUS.md` for feature status
- Review `README.md` for complete documentation

---

**Happy Coding! 🎉**

Made with ❤️ for BIDORA
