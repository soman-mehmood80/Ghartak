'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const Settings = require('../models/Settings');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success, created } = require('../utils/apiResponse');
const { signAccessToken, createResetToken } = require('../utils/tokens');
const { sanitizeLocation } = require('../utils/geo');
const { sendMail } = require('../services/emailService');
const { welcomeEmail, passwordResetEmail } = require('../services/emailTemplates');

function sanitizeUser(user) { return user.toSafeObject(); }

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').toLowerCase());
}

exports.register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').toLowerCase().trim();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');

  if (!name) throw AppError.badRequest('Name is required.');
  if (!validateEmail(email)) throw AppError.badRequest('A valid email is required.');
  if (password.length < 8) throw AppError.badRequest('Password must be at least 8 characters.');

  const existing = await User.findOne({ email });
  if (existing) throw AppError.conflict('An account with this email already exists.', 'EMAIL_EXISTS');

  const user = await User.create({ name, email, phone, password });
  const token = signAccessToken(user);
  const settings = await Settings.getSingleton().catch(() => null);
  const storeName = settings?.storeName || process.env.STORE_NAME || 'Ghar Tak';

  // Await so serverless hosts do not freeze before the welcome email is sent.
  const welcome = welcomeEmail({ user, storeName });
  await sendMail({ to: user.email, subject: welcome.subject, html: welcome.html }).catch(() => {});

  return created(res, { token, user: sanitizeUser(user) }, 'Account created successfully.');
});

exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const password = String(req.body.password || '');
  if (!validateEmail(email) || !password) throw AppError.badRequest('Email and password are required.');

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw AppError.unauthorized('Invalid email or password.');
  if (user.isBlocked) throw AppError.forbidden('Your account has been blocked. Please contact support.');

  const ok = await user.comparePassword(password);
  if (!ok) throw AppError.unauthorized('Invalid email or password.');

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signAccessToken(user);
  return success(res, { token, user: sanitizeUser(user) }, 'Logged in successfully.');
});

exports.me = asyncHandler(async (req, res) => {
  return success(res, { user: sanitizeUser(req.user) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  if (name) user.name = name;
  user.phone = phone;

  if (req.body.address && typeof req.body.address === 'object') {
    const a = req.body.address;
    user.address = {
      label: String(a.label || 'Home').trim(),
      fullName: String(a.fullName || user.name).trim(),
      phone: String(a.phone || user.phone).trim(),
      line1: String(a.line1 || '').trim(),
      line2: String(a.line2 || '').trim(),
      area: String(a.area || '').trim(),
      city: String(a.city || '').trim(),
      postalCode: String(a.postalCode || '').trim(),
      deliveryNote: String(a.deliveryNote || '').trim(),
      location: sanitizeLocation(a.location),
    };
    if (!user.address.line1) user.address = undefined;
  }

  await user.save();
  return success(res, { user: sanitizeUser(user) }, 'Profile updated.');
});

exports.changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!currentPassword || !newPassword) throw AppError.badRequest('Current and new password are required.');
  if (newPassword.length < 8) throw AppError.badRequest('New password must be at least 8 characters.');

  const user = await User.findById(req.user._id).select('+password');
  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw AppError.badRequest('Current password is incorrect.', 'INVALID_PASSWORD');
  user.password = newPassword;
  await user.save();
  return success(res, null, 'Password changed successfully.');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  // Always return success to avoid account enumeration.
  const generic = () => success(res, null, 'If that email is registered, a reset link has been sent.');
  if (!validateEmail(email)) return generic();

  const user = await User.findOne({ email });
  if (!user || user.isBlocked) return generic();

  const { raw, hash } = createResetToken();
  const minutes = Number(process.env.PASSWORD_RESET_EXPIRES_MINUTES || 30);
  user.passwordResetTokenHash = hash;
  user.passwordResetExpires = new Date(Date.now() + minutes * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const settings = await Settings.getSingleton().catch(() => null);
  const storeName = settings?.storeName || process.env.STORE_NAME || 'Ghar Tak';
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${clientUrl}/reset-password?token=${raw}&email=${encodeURIComponent(user.email)}`;
  const tpl = passwordResetEmail({ user, resetUrl, storeName, minutes });
  await sendMail({ to: user.email, subject: tpl.subject, html: tpl.html });

  return generic();
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || '');
  if (!validateEmail(email) || !token) throw AppError.badRequest('Invalid reset request.');
  if (password.length < 8) throw AppError.badRequest('Password must be at least 8 characters.');

  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    email,
    passwordResetTokenHash: hash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+password +passwordResetTokenHash +passwordResetExpires');

  if (!user) throw AppError.badRequest('Reset link is invalid or has expired.', 'RESET_INVALID');
  user.password = password;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  return success(res, null, 'Password reset successful. You can now log in.');
});
