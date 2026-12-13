const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

// Protects routes: the client must send  Authorization: Bearer <token>
// If the token is valid we put the user's id on req.userId and continue.
module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in first' });

  try {
    const payload = jwt.verify(token, JWT_SECRET); // throws if tampered with or expired
    req.userId = payload.id;
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
};
