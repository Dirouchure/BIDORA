const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in first' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token is invalid or expired' });
  }
}

function authorizeRoles(...allowed) {
  return (req, res, next) => {
    const ok = req.user && req.user.roles.some((r) => allowed.includes(r));
    if (!ok) return res.status(403).json({ error: 'You do not have permission' });
    next();
  };
}

module.exports = { authenticate, authorizeRoles };