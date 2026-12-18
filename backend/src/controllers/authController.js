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
      .query('SELECT user_id FROM Users WHERE email = @email');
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
        .query(`INSERT INTO Users (full_name, email, phone, password_hash, preferred_language)
                OUTPUT INSERTED.user_id
                VALUES (@full_name, @email, @phone, @password_hash, @language)`);

      const userId = inserted.recordset[0].user_id;

      await new sql.Request(tx)
        .input('user_id', sql.Int, userId)
        .input('role_name', sql.NVarChar(50), userRole)
        .query(`INSERT INTO User_Roles (user_id, role_id)
                SELECT @user_id, role_id FROM Roles WHERE role_name = @role_name`);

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
      .query('SELECT user_id, full_name, email, password_hash, preferred_language, status FROM Users WHERE email = @email');

    const user = result.recordset[0];
    // same message for wrong email or wrong password, so attackers learn nothing
    const invalid = () => res.status(401).json({ error: 'Email or password is incorrect' });

    if (!user) return invalid();
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return invalid();

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'This account is not active' });
    }

    const rolesResult = await pool
      .request()
      .input('user_id', sql.Int, user.user_id)
      .query(`SELECT r.role_name FROM User_Roles ur
              JOIN Roles r ON r.role_id = ur.role_id
              WHERE ur.user_id = @user_id`);
    const roles = rolesResult.recordset.map((r) => r.role_name);

    const token = jwt.sign({ user_id: user.user_id, roles }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    res.json({
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        preferred_language: user.preferred_language,
        roles,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { register, login };