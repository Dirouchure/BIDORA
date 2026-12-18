const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in first' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'bidora-secret-key-change-me');
    
    // Support UserID, userId, and user_id formats consistently
    const resolvedId = decoded.userId || decoded.user_id || decoded.UserID;
    req.user = {
      UserID: resolvedId,
      userId: resolvedId,
      user_id: resolvedId,
      email: decoded.email,
      role: decoded.role,
      roles: decoded.roles || [decoded.role]
    };
    
    next();
  } catch {
    res.status(401).json({ error: 'Token is invalid or expired' });
  }
}

function authorizeRoles(...allowed) {
  return (req, res, next) => {
    const ok = req.user && req.user.roles && req.user.roles.some((r) => allowed.includes(r));
    if (!ok) return res.status(403).json({ error: 'You do not have permission' });
    next();
  };
}

module.exports = { authenticate, authorizeRoles };