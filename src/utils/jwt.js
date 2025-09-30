const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

function signAccessToken(payload){
  const jti = uuidv4();
  const token = jwt.sign({ ...payload, jti }, process.env.JWT_ACCESS_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRES || '10m' });
  return { token, jti };
}

function signRefreshToken(payload){
  const jti = uuidv4();
  const token = jwt.sign({ ...payload, jti }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' });
  return { token, jti };
}

module.exports = { signAccessToken, signRefreshToken };
