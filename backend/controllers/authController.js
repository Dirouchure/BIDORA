const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../config/db');

const SELF_REGISTER_ROLES = new Set(['buyer', 'seller', 'delivery_provider']);
const ALLOWED_LANGUAGES = new Set(['en', 'om', 'am']);

/**
 * Register new user (FR-001..FR-005)
 */
async function register(req, res) {
  const { full_name, fullName, email, phone, phoneNumber, password, role, language } = req.body || {};

  const resolvedName = (full_name || fullName || '').trim();
  const resolvedPhone = (phone || phoneNumber || '').trim() || null;
  const resolvedLang = ALLOWED_LANGUAGES.has(language) ? language : 'en';
  const requestedRole = String(role || 'buyer').trim().toLowerCase();
  const resolvedRole = SELF_REGISTER_ROLES.has(requestedRole) ? requestedRole : 'buyer';

  if (!resolvedName || !email || !password) {
    return res.status(400).json({ error: 'Full name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    const pool = await getPool();

    // Check duplicate email
    const existingEmail = await pool
      .request()
      .input('email', sql.NVarChar(255), cleanEmail)
      .query('SELECT UserID FROM Users WHERE Email = @email');

    if (existingEmail.recordset.length > 0) {
      return res.status(409).json({ error: 'This email is already registered' });
    }

    // Check duplicate phone if provided (FR-005)
    if (resolvedPhone) {
      const existingPhone = await pool
        .request()
        .input('phone', sql.NVarChar(20), resolvedPhone)
        .query('SELECT UserID FROM Users WHERE PhoneNumber = @phone');

      if (existingPhone.recordset.length > 0) {
        return res.status(409).json({ error: 'This phone number is already registered' });
      }
    }

    // Look up RoleID dynamically from Roles table
    const roleResult = await pool
      .request()
      .input('roleName', sql.NVarChar(50), resolvedRole)
      .query('SELECT RoleID, RoleName FROM Roles WHERE LOWER(RoleName) = @roleName');

    const fallbackRoleId = resolvedRole === 'seller' ? 2 : resolvedRole === 'delivery_provider' ? 5 : 1;
    const roleId = roleResult.recordset[0]?.RoleID || fallbackRoleId;
    const finalRoleName = roleResult.recordset[0]?.RoleName || resolvedRole;

    const passwordHash = await bcrypt.hash(password, 10);

    const inserted = await pool
      .request()
      .input('fullName', sql.NVarChar(255), resolvedName)
      .input('email', sql.NVarChar(255), cleanEmail)
      .input('phone', sql.NVarChar(20), resolvedPhone)
      .input('passwordHash', sql.NVarChar(255), passwordHash)
      .input('roleId', sql.Int, roleId)
      .input('lang', sql.NVarChar(5), resolvedLang)
      .query(`
        INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive)
        OUTPUT INSERTED.UserID
        VALUES (@fullName, @email, @phone, @passwordHash, @roleId, @lang, 1)
      `);

    const userId = inserted.recordset[0].UserID;

    // Create Seller_Profiles or Delivery_Providers entry if applicable
    if (finalRoleName === 'seller') {
      try {
        await pool
          .request()
          .input('userId', sql.Int, userId)
          .input('businessName', sql.NVarChar(255), `${resolvedName}'s Store`)
          .query(`
            IF OBJECT_ID('Seller_Profiles', 'U') IS NOT NULL
              INSERT INTO Seller_Profiles (UserID, BusinessName, IsVerified, VerificationStatus)
              VALUES (@userId, @businessName, 1, 'Verified')
          `);
      } catch (e) {
        console.warn('Could not auto-create Seller_Profiles:', e.message);
      }
    } else if (finalRoleName === 'delivery_provider') {
      try {
        await pool
          .request()
          .input('userId', sql.Int, userId)
          .input('companyName', sql.NVarChar(150), resolvedName)
          .input('phone', sql.NVarChar(30), resolvedPhone)
          .query(`
            IF OBJECT_ID('Delivery_Providers', 'U') IS NOT NULL
              INSERT INTO Delivery_Providers (UserID, CompanyName, Phone, IsActive)
              VALUES (@userId, @companyName, @phone, 1)
          `);
      } catch (e) {
        console.warn('Could not auto-create Delivery_Providers:', e.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user_id: userId,
        userId,
        role: finalRoleName,
        preferredLanguage: resolvedLang,
      },
    });
  } catch (err) {
    console.error('Registration error:', err);
    if (err.number === 2601 || err.number === 2627) {
      return res.status(409).json({ error: 'This email is already registered. Please login instead.' });
    }
    res.status(500).json({ error: 'Registration failed. Please try again.', details: err.message });
  }
}

/**
 * Login user (FR-006)
 */
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('email', sql.NVarChar(255), email.trim().toLowerCase())
      .query(`
        SELECT 
          u.UserID, 
          u.FullName, 
          u.Email, 
          u.PhoneNumber,
          u.PasswordHash, 
          u.PreferredLanguage, 
          u.IsActive, 
          r.RoleName
        FROM Users u
        LEFT JOIN Roles r ON u.RoleID = r.RoleID
        WHERE u.Email = @email
      `);

    const user = result.recordset[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = user.PasswordHash ? await bcrypt.compare(password, user.PasswordHash) : false;
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.IsActive === false || user.IsActive === 0) {
      return res.status(403).json({ error: 'This account has been deactivated' });
    }

    const roleName = String(user.RoleName || 'buyer').toLowerCase();
    const token = jwt.sign(
      {
        userId: user.UserID,
        email: user.Email,
        role: roleName,
      },
      process.env.JWT_SECRET || 'bidora-secret-key-change-me',
      { expiresIn: '7d' }
    );

    try {
      await pool
        .request()
        .input('userId', sql.Int, user.UserID)
        .query('UPDATE Users SET LastLoginAt = GETDATE() WHERE UserID = @userId');
    } catch {
      /* ignore optional column */
    }

    const userPayload = {
      userId: user.UserID,
      UserID: user.UserID,
      fullName: user.FullName,
      email: user.Email,
      phoneNumber: user.PhoneNumber || '',
      role: roleName,
      preferredLanguage: user.PreferredLanguage || 'en',
    };

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userPayload,
      data: { user: userPayload },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({
      error: 'Login failed. Please try again.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
}

/**
 * Get current authenticated user profile
 */
async function getMe(req, res) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('userId', sql.Int, req.user.UserID)
      .query(`
        SELECT u.UserID, u.FullName, u.Email, u.PhoneNumber, u.PreferredLanguage, u.IsActive, u.CreatedAt, r.RoleName
        FROM Users u
        LEFT JOIN Roles r ON u.RoleID = r.RoleID
        WHERE u.UserID = @userId
      `);

    const u = result.recordset[0];
    if (!u) return res.status(404).json({ error: 'User not found' });

    res.json({
      success: true,
      user: {
        userId: u.UserID,
        UserID: u.UserID,
        fullName: u.FullName,
        email: u.Email,
        phoneNumber: u.PhoneNumber || '',
        role: String(u.RoleName || 'buyer').toLowerCase(),
        preferredLanguage: u.PreferredLanguage || 'en',
        createdAt: u.CreatedAt,
      },
    });
  } catch (err) {
    console.error('getMe error:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
}

/**
 * Update profile (FR-010, FR-018)
 */
async function updateProfile(req, res) {
  const { fullName, full_name, phoneNumber, phone, preferredLanguage, language } = req.body || {};
  const resolvedName = (fullName || full_name || '').trim();
  const resolvedPhone = (phoneNumber ?? phone ?? '').trim() || null;
  const resolvedLang = preferredLanguage || language;

  if (!resolvedName) {
    return res.status(400).json({ error: 'Full name is required' });
  }
  if (resolvedLang && !ALLOWED_LANGUAGES.has(resolvedLang)) {
    return res.status(400).json({ error: 'Language must be en, om, or am' });
  }

  try {
    const pool = await getPool();

    if (resolvedPhone) {
      const dup = await pool
        .request()
        .input('phone', sql.NVarChar(20), resolvedPhone)
        .input('uid', sql.Int, req.user.UserID)
        .query('SELECT UserID FROM Users WHERE PhoneNumber = @phone AND UserID <> @uid');
      if (dup.recordset.length > 0) {
        return res.status(409).json({ error: 'Phone number is already used by another account' });
      }
    }

    await pool
      .request()
      .input('uid', sql.Int, req.user.UserID)
      .input('fullName', sql.NVarChar(255), resolvedName)
      .input('phone', sql.NVarChar(20), resolvedPhone)
      .input('lang', sql.NVarChar(5), resolvedLang || 'en')
      .query(`
        UPDATE Users
        SET FullName = @fullName,
            PhoneNumber = @phone,
            PreferredLanguage = @lang,
            UpdatedAt = GETDATE()
        WHERE UserID = @uid
      `);

    const refreshed = await pool
      .request()
      .input('uid', sql.Int, req.user.UserID)
      .query(`
        SELECT u.UserID, u.FullName, u.Email, u.PhoneNumber, u.PreferredLanguage, r.RoleName
        FROM Users u
        LEFT JOIN Roles r ON u.RoleID = r.RoleID
        WHERE u.UserID = @uid
      `);
    const u = refreshed.recordset[0];

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        userId: u.UserID,
        UserID: u.UserID,
        fullName: u.FullName,
        email: u.Email,
        phoneNumber: u.PhoneNumber || '',
        role: String(u.RoleName || 'buyer').toLowerCase(),
        preferredLanguage: u.PreferredLanguage || 'en',
      },
    });
  } catch (err) {
    console.error('updateProfile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

/**
 * Change password (FR-011)
 */
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('uid', sql.Int, req.user.UserID)
      .query('SELECT PasswordHash FROM Users WHERE UserID = @uid');

    const user = r.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const ok = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool
      .request()
      .input('uid', sql.Int, req.user.UserID)
      .input('hash', sql.NVarChar(255), newHash)
      .query('UPDATE Users SET PasswordHash = @hash, UpdatedAt = GETDATE() WHERE UserID = @uid');

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error('changePassword error:', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
}

/**
 * Request password recovery token (FR-008)
 */
async function forgotPassword(req, res) {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: 'Email is required' });

  try {
    const pool = await getPool();
    const cleanEmail = email.trim().toLowerCase();
    const r = await pool
      .request()
      .input('email', sql.NVarChar(255), cleanEmail)
      .query('SELECT UserID FROM Users WHERE Email = @email AND IsActive = 1');

    if (r.recordset.length === 0) {
      return res.json({
        success: true,
        message: 'If an account exists for this email, a reset token has been generated.',
      });
    }

    const token = crypto.randomBytes(20).toString('hex');
    const expiry = new Date(Date.now() + 30 * 60 * 1000);

    await pool
      .request()
      .input('uid', sql.Int, r.recordset[0].UserID)
      .input('token', sql.NVarChar(255), token)
      .input('expiry', sql.DateTime2, expiry)
      .query('UPDATE Users SET ResetToken = @token, ResetTokenExpiry = @expiry WHERE UserID = @uid');

    res.json({
      success: true,
      message: 'Password reset token generated.',
      ...(process.env.NODE_ENV !== 'production' && { resetToken: token }),
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
}

/**
 * Reset password with token (FR-008)
 */
async function resetPassword(req, res) {
  const { email, token, newPassword } = req.body || {};
  if (!email || !token || !newPassword) {
    return res.status(400).json({ error: 'Email, reset token, and new password are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('email', sql.NVarChar(255), email.trim().toLowerCase())
      .input('token', sql.NVarChar(255), token.trim())
      .query(`
        SELECT UserID FROM Users
        WHERE Email = @email AND ResetToken = @token AND ResetTokenExpiry > GETDATE()
      `);

    if (r.recordset.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool
      .request()
      .input('uid', sql.Int, r.recordset[0].UserID)
      .input('hash', sql.NVarChar(255), hash)
      .query(`
        UPDATE Users
        SET PasswordHash = @hash, ResetToken = NULL, ResetTokenExpiry = NULL, UpdatedAt = GETDATE()
        WHERE UserID = @uid
      `);

    res.json({ success: true, message: 'Password has been reset successfully' });
  } catch (err) {
    console.error('resetPassword error:', err);
    res.status(500).json({ error: 'Failed to reset password' });
  }
}

/**
 * Upgrade a buyer account to seller (and return a fresh token)
 */
async function becomeSeller(req, res) {
  try {
    const pool = await getPool();
    const userId = req.user.UserID;

    const roleRes = await pool
      .request()
      .query("SELECT TOP 1 RoleID, RoleName FROM Roles WHERE LOWER(RoleName) = 'seller'");
    const sellerRoleId = roleRes.recordset[0]?.RoleID || 2;

    await pool
      .request()
      .input('uid', sql.Int, userId)
      .input('roleId', sql.Int, sellerRoleId)
      .query('UPDATE Users SET RoleID = @roleId, UpdatedAt = GETDATE() WHERE UserID = @uid');

    const userRes = await pool
      .request()
      .input('uid', sql.Int, userId)
      .query(`
        SELECT u.UserID, u.FullName, u.Email, u.PhoneNumber, u.PreferredLanguage, r.RoleName
        FROM Users u
        LEFT JOIN Roles r ON u.RoleID = r.RoleID
        WHERE u.UserID = @uid
      `);
    const u = userRes.recordset[0];
    if (!u) return res.status(404).json({ error: 'User not found' });

    try {
      await pool
        .request()
        .input('uid', sql.Int, userId)
        .input('bname', sql.NVarChar(255), `${u.FullName}'s Store`)
        .query(`
          IF OBJECT_ID('Seller_Profiles', 'U') IS NOT NULL
             AND NOT EXISTS (SELECT 1 FROM Seller_Profiles WHERE UserID = @uid)
            INSERT INTO Seller_Profiles (UserID, BusinessName, IsVerified, VerificationStatus)
            VALUES (@uid, @bname, 1, 'Verified')
        `);
    } catch {
      /* ignore optional profile */
    }

    const roleName = u.RoleName || 'seller';
    const token = jwt.sign(
      { userId: u.UserID, email: u.Email, role: roleName },
      process.env.JWT_SECRET || 'bidora-secret-key-change-me',
      { expiresIn: '7d' }
    );

    const userPayload = {
      userId: u.UserID,
      UserID: u.UserID,
      fullName: u.FullName,
      email: u.Email,
      phoneNumber: u.PhoneNumber || '',
      role: roleName,
      preferredLanguage: u.PreferredLanguage || 'en',
    };

    res.json({
      success: true,
      message: 'Account upgraded to Seller',
      token,
      user: userPayload,
    });
  } catch (err) {
    console.error('becomeSeller error:', err);
    res.status(500).json({ error: 'Failed to upgrade account to seller' });
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  becomeSeller,
};
