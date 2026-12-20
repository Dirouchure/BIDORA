const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../config/db');

const ALLOWED_ROLES = ['buyer', 'seller']; // admin is never allowed from the public form
const LANGUAGES = ['en', 'om', 'am'];

async function register(req, res) {
  const { full_name, email, phone, password, role, preferred_language } = req.body;

  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'full_name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Email is not valid' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const userRole = role || 'buyer';
  if (!ALLOWED_ROLES.includes(userRole)) {
    return res.status(400).json({ error: 'Role must be buyer or seller' });
  }
  const language = LANGUAGES.includes(preferred_language) ? preferred_language : 'en';
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = phone && phone.trim() !== '' ? phone.trim() : null;

  try {
    const pool = await getPool();

    const existing = await pool
      .request()
      .input('email', sql.NVarChar(255), cleanEmail)
      .query('SELECT UserID AS user_id FROM Users WHERE Email = @email');
    if (existing.recordset.length > 0) {
      return res.status(409).json({ error: 'This email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const inserted = await new sql.Request(tx)
        .input('full_name', sql.NVarChar(150), full_name.trim())
        .input('email', sql.NVarChar(255), cleanEmail)
        .input('phone', sql.NVarChar(20), cleanPhone)
        .input('password_hash', sql.NVarChar(255), passwordHash)
        .input('language', sql.NVarChar(5), language)
        .input('role_name', sql.NVarChar(50), userRole)
        .query(`DECLARE @roleId INT = (SELECT RoleID FROM Roles WHERE RoleName = @role_name);
                INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, PreferredLanguage, RoleID, IsActive)
                OUTPUT INSERTED.UserID
                VALUES (@full_name, @email, @phone, @password_hash, @language, @roleId, 1)`);

      const userId = inserted.recordset[0].UserID;

      await tx.commit();
      res.status(201).json({ message: 'Registration successful', user_id: userId, role: userRole });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    if (err.number === 2601 || err.number === 2627) {
      return res.status(409).json({ error: 'This phone number is already registered' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('email', sql.NVarChar(255), email.trim().toLowerCase())
      .query('SELECT UserID AS user_id, FullName AS full_name, Email AS email, PasswordHash AS password_hash, PreferredLanguage AS preferred_language, IsActive AS status FROM Users WHERE Email = @email');

    const user = result.recordset[0];
    // same message for wrong email or wrong password, so attackers learn nothing
    const invalid = () => res.status(401).json({ error: 'Email or password is incorrect' });

    if (!user) return invalid();
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return invalid();

    if (!user.status) {
      return res.status(403).json({ error: 'This account is not active' });
    }

    const rolesResult = await pool
      .request()
      .input('user_id', sql.Int, user.user_id)
      .query(`SELECT r.RoleName AS role_name
              FROM Users u
              JOIN Roles r ON r.RoleID = u.RoleID
              WHERE u.UserID = @user_id`);
    const roles = rolesResult.recordset.map((r) => r.role_name).filter(Boolean);

    const token = jwt.sign({ user_id: user.user_id, roles }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    res.json({
      token,
      user: {
        user_id: user.user_id,
        userId: user.user_id,
        full_name: user.full_name,
        fullName: user.full_name,
        email: user.email,
        preferred_language: user.preferred_language,
        role: roles[0] || 'buyer',
        roles,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function getCurrentUser(req, res) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('user_id', sql.Int, req.user.user_id)
      .query(`SELECT UserID AS user_id, FullName AS full_name, Email AS email,
                     PhoneNumber AS phone, PreferredLanguage AS preferred_language, IsActive AS status
              FROM Users WHERE UserID = @user_id`);
    const user = result.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      user: {
        user_id: user.user_id,
        userId: user.user_id,
        full_name: user.full_name,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        phoneNumber: user.phone,
        preferred_language: user.preferred_language,
        role: req.user.roles[0] || 'buyer',
        roles: req.user.roles,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function becomeSeller(req, res) {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('user_id', sql.Int, req.user.user_id)
      .query(`DECLARE @sellerRoleID INT = (SELECT RoleID FROM Roles WHERE RoleName = 'seller');
              UPDATE Users SET RoleID = @sellerRoleID WHERE UserID = @user_id`);

    const rolesResult = await pool
      .request()
      .input('user_id', sql.Int, req.user.user_id)
      .query(`SELECT r.RoleName AS role_name
              FROM Users u JOIN Roles r ON r.RoleID = u.RoleID
              WHERE u.UserID = @user_id`);
    const roles = rolesResult.recordset.map((r) => r.role_name);
    const token = jwt.sign({ user_id: req.user.user_id, roles }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    const userResult = await pool
      .request()
      .input('user_id', sql.Int, req.user.user_id)
      .query(`SELECT UserID AS user_id, FullName AS full_name, Email AS email,
                     PreferredLanguage AS preferred_language, IsActive AS status
              FROM Users WHERE UserID = @user_id`);
    const user = userResult.recordset[0];

    res.json({
      token,
      user: {
        user_id: user.user_id,
        userId: user.user_id,
        full_name: user.full_name,
        fullName: user.full_name,
        email: user.email,
        preferred_language: user.preferred_language,
        role: roles.includes('seller') ? 'seller' : roles[0] || 'buyer',
        roles,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { register, login, getCurrentUser, becomeSeller };