const jwt = require('jsonwebtoken');

// Header "Authorization: Bearer <token>" or query "?token=" (for images / downloads)
module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.query.token;
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.kind && payload.kind !== 'auth') throw new Error('wrong token');
    req.adminId = payload.id;
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
};
