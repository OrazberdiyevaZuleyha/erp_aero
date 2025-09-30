const jwt = require('jsonwebtoken');
const { User, RevokedToken } = require('../models');

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No authorization header' });

  const token = header.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET || 'access_secret');

    const revokedToken = await RevokedToken.findOne({ 
      where: { token: token, userId: payload.id } 
    });
    if (revokedToken) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }

    const user = await User.findByPk(payload.id);
    if (!user) return res.status(401).json({ error: 'User not found' });

    req.user = { id: user.id };
    req.token = token;

    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = authMiddleware;
