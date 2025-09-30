const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { User, RefreshToken, RevokedToken } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'access_secret';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'refresh_secret';
const ACCESS_EXPIRES_IN = '10m';
const REFRESH_EXPIRES_IN = '7d';

async function generateTokens(userId, deviceInfo, ip) {
  const accessToken = jwt.sign({ id: userId }, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_EXPIRES_IN });

  const jti = uuidv4();
  const refreshToken = jwt.sign({ id: userId, jti }, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_EXPIRES_IN });

  await RefreshToken.create({
    id: uuidv4(),
    userId,
    jti,
    deviceInfo,
    ip,
    revoked: false,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken };
}

router.post('/signup', async (req, res) => {
  const { id, password } = req.body;
  if (!id || !password) return res.status(400).json({ error: 'id and password required' });

  try {
    const existing = await User.findByPk(id);
    if (existing) return res.status(400).json({ error: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    await User.create({ id, password: hashed });

    const tokens = await generateTokens(id, req.headers['user-agent'], req.ip);
    res.status(201).json(tokens);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/signin', async (req, res) => {
  const { id, password } = req.body;
  if (!id || !password) return res.status(400).json({ error: 'id and password required' });

  try {
    const user = await User.findByPk(id);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: 'Invalid credentials' });

    const tokens = await generateTokens(id, req.headers['user-agent'], req.ip);
    res.json(tokens);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/signin/new_token', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'Missing refresh token' });

  try {
    const payload = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);

    const tokenRecord = await RefreshToken.findOne({ where: { jti: payload.jti, revoked: false } });
    if (!tokenRecord) return res.status(403).json({ error: 'Invalid refresh token' });

    if (new Date(tokenRecord.expiresAt) < new Date()) {
      return res.status(403).json({ error: 'Refresh token expired' });
    }

    await RefreshToken.update({ revoked: true }, { where: { jti: payload.jti } });
    const newTokens = await generateTokens(payload.id, tokenRecord.deviceInfo, tokenRecord.ip);
    res.json(newTokens);
  } catch (err) {
    console.error(err);
    res.status(403).json({ error: 'Invalid refresh token' });
  }
});

router.get('/info', auth, async (req, res) => {
  res.json({ id: req.user.id });
});

router.get('/logout', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const accessToken = req.token;

    await RevokedToken.create({ 
      token: accessToken, 
      userId: userId, 
      revokedAt: new Date() 
    });
    await RefreshToken.update({ revoked: true }, { where: { userId: userId } });

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


module.exports = router;
