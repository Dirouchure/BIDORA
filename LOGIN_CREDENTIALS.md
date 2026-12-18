# BIDORA - Login Credentials

## 🔐 Default User Accounts

After running the `CREATE_ADMIN_USER.sql` script, you'll have these test accounts:

---

### 👤 **Admin Account**
```
Email:    admin@bidora.com
Password: test123
Role:     Administrator (Full Access)
```

**Permissions:**
- ✅ Full system access
- ✅ Manage all users
- ✅ Manage all products
- ✅ Manage categories
- ✅ View all orders
- ✅ Manage auctions
- ✅ View analytics
- ✅ System settings

---

### 🛒 **Test Buyer Account**
```
Email:    buyer@test.com
Password: test123
Role:     Buyer
```

**Permissions:**
- ✅ Browse products
- ✅ Purchase items
- ✅ Add to cart
- ✅ Place orders
- ✅ Track deliveries
- ✅ Leave reviews
- ✅ Participate in auctions (bidding)
- ✅ Message sellers

---

### 🏪 **Test Seller Account**
```
Email:    seller@bidora.com
Password: test123
Role:     Seller
Business: Test Shop (Suuqii Yaalii)
```

**Permissions:**
- ✅ Create and sell products
- ✅ Manage inventory
- ✅ Create auctions
- ✅ Host live shopping sessions
- ✅ View sales analytics
- ✅ Manage orders
- ✅ Message buyers
- ✅ View product reviews

---

## 🚀 How to Create These Accounts

### Step 1: Run the SQL Script

Open **SQL Server Management Studio (SSMS)** and run:

```sql
-- File: CREATE_ADMIN_USER.sql
-- Location: C:\Users\hp\Desktop\BIDORA\database\CREATE_ADMIN_USER.sql
```

Or execute directly:

```bash
sqlcmd -S localhost\SQLEXPRESS -d BIDORA -i "C:\Users\hp\Desktop\BIDORA\database\CREATE_ADMIN_USER.sql"
```

### Step 2: Verify Users Created

```sql
SELECT 
    u.UserID,
    u.FullName,
    u.Email,
    r.RoleName,
    u.IsActive,
    u.EmailVerified
FROM Users u
JOIN Roles r ON u.RoleID = r.RoleID
WHERE u.Email IN ('admin@bidora.com', 'buyer@test.com', 'seller@test.com');
```

---

## 🌐 How to Login

### Option 1: Using Frontend (Recommended)

1. **Start Backend:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Start Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Open Browser:**
   ```
   http://localhost:3000/login
   ```

4. **Enter Credentials:**
   - Email: `admin@bidora.com`
   - Password: `admin123`

5. **Click "Login"**

### Option 2: Using API Directly (Testing)

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bidora.com",
    "password": "admin123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "userId": 1,
      "fullName": "System Administrator",
      "email": "admin@bidora.com",
      "role": "Admin",
      "preferredLanguage": "en"
    }
  }
}
```

---

## 🔑 Password Format

All default passwords are hashed using **bcrypt** with salt rounds = 10.

**Default Password:** `admin123`  
**Bcrypt Hash:** `$2b$10$rZ5qhY3KGXxJvL0p8X8HUeK7iXJ0RQxYjZ4P5xM2wN8vT6yL1mO7G`

---

## 🛡️ Security Best Practices

### ⚠️ IMPORTANT: Change Default Passwords!

These are **TEST CREDENTIALS** only. For production:

1. **Change all default passwords immediately**
2. **Use strong passwords** (min 12 characters, mixed case, numbers, symbols)
3. **Enable two-factor authentication** (future feature)
4. **Regularly rotate passwords**
5. **Never commit passwords to git**
6. **Use environment variables for sensitive data**

### Recommended Password Policy:
- Minimum 8 characters (12+ recommended)
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character
- Not a common password
- Different from username/email

---

## 🧪 Testing Different User Roles

### Test as Admin:
```bash
Login: admin@bidora.com / admin123

Test:
✅ View dashboard
✅ Manage users
✅ Manage categories
✅ View all products
✅ Approve sellers
✅ Moderate content
```

### Test as Buyer:
```bash
Login: buyer@test.com / admin123

Test:
✅ Browse products
✅ Add to cart
✅ Place order
✅ Track delivery
✅ Write reviews
✅ Bid on auctions
```

### Test as Seller:
```bash
Login: seller@test.com / admin123

Test:
✅ Create products
✅ Manage inventory
✅ Create auctions
✅ Start live shopping
✅ View sales
✅ Respond to messages
```

---

## 🔄 Reset Password (if needed)

If you need to reset a password, run this SQL:

```sql
-- Reset password to "newpassword123"
UPDATE Users
SET PasswordHash = '$2b$10$YourNewBcryptHashHere',
    UpdatedAt = GETDATE()
WHERE Email = 'admin@bidora.com';
```

**To generate a new bcrypt hash:**

```javascript
// In Node.js
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('newpassword123', 10);
console.log(hash);
```

---

## 📋 User Table Structure

```sql
Users Table:
├── UserID (Primary Key)
├── FullName
├── Email (Unique)
├── Phone
├── PasswordHash (bcrypt)
├── RoleID (Foreign Key to Roles)
│   ├── 1 = Buyer
│   ├── 2 = Seller
│   ├── 3 = Admin
│   └── 4 = Moderator
├── PreferredLanguage ('en' or 'om')
├── IsActive (1 = Active, 0 = Disabled)
├── EmailVerified
├── PhoneVerified
├── CreatedAt
└── UpdatedAt
```

---

## 🆘 Troubleshooting

### Issue: "Invalid email or password"
**Solutions:**
1. ✅ Check if users exist: `SELECT * FROM Users WHERE Email = 'admin@bidora.com'`
2. ✅ Verify backend is running: `http://localhost:5000/`
3. ✅ Check database connection in `.env` file
4. ✅ Make sure password is exactly: `admin123` (case-sensitive)

### Issue: "User not found"
**Solution:** Run `CREATE_ADMIN_USER.sql` script again

### Issue: "Database connection failed"
**Solutions:**
1. ✅ Check SQL Server is running
2. ✅ Verify `.env` has correct credentials
3. ✅ Test: `SELECT @@VERSION` in SSMS
4. ✅ Check firewall settings

### Issue: "Token expired"
**Solution:** Login again to get a new JWT token

---

## 🎯 Quick Start Checklist

- [ ] SQL Server is running
- [ ] Database "BIDORA" exists
- [ ] Run `SETUP_DATABASE_COMPLETE.sql`
- [ ] Run `CREATE_ADMIN_USER.sql`
- [ ] Backend running on port 5000
- [ ] Frontend running on port 3000
- [ ] Try login at http://localhost:3000/login
- [ ] Use: admin@bidora.com / admin123

---

## 📞 Support

If you have issues logging in:

1. Check backend logs for errors
2. Verify database connection
3. Ensure all tables are created
4. Confirm users exist in database
5. Check JWT_SECRET in `.env` file

---

## 🎉 Summary

You now have **3 test accounts** ready to use:

| Email | Password | Role | Purpose |
|-------|----------|------|---------|
| admin@bidora.com | admin123 | Admin | System management |
| buyer@test.com | admin123 | Buyer | Shopping & purchasing |
| seller@test.com | admin123 | Seller | Selling & inventory |

**Start testing your BIDORA marketplace!** 🚀

---

**Last Updated:** December 8, 2026  
**Security Level:** 🔴 TEST ONLY - Change passwords for production!
