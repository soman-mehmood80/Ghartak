'use strict';

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const AppError = require('./AppError');

function signAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(
    { sub: String(user._id), role: user.role, type: 'access' },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function verifyAccessToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type !== 'access') throw new Error('wrong type');
    return payload;
  } catch {
    throw AppError.unauthorized('Invalid or expired session. Please log in again.');
  }
}

function createResetToken() {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

module.exports = { signAccessToken, verifyAccessToken, createResetToken };
