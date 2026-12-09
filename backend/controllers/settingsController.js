'use strict';

const Settings = require('../models/Settings');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');
const { sendMail, verifyConnection, isConfigured, resetTransporter } = require('../services/emailService');
const { configured: cloudinaryConfigured } = require('../services/cloudinaryService');
const { testEmail } = require('../services/emailTemplates');
const { normalizePhone, whatsappConfigured, providerLabel, sendWhatsApp } = require('../services/whatsappService');
const whatsappMessages = require('../services/whatsappMessages');

function parseZones(raw) {
  if (!raw) return [];
  const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!Array.isArray(arr)) throw AppError.badRequest('Delivery zones must be an array.');
  return arr.map((z) => ({
    _id: z._id || undefined,
    name: String(z.name || '').trim(),
    areas: String(z.areas || '').trim(),
    charge: Math.max(0, Number(z.charge || 0)),
    isActive: z.isActive !== false && z.isActive !== 'false',
  })).filter((z) => z.name);
}

function parseAreas(raw) {
  if (!raw) return [];
  const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!Array.isArray(arr)) throw AppError.badRequest('Delivery areas must be an array.');
  return arr.map((a) => ({
    _id: a._id || undefined,
    name: String(a.name || '').trim(),
    city: String(a.city || '').trim(),
    zoneId: String(a.zoneId || '').trim(),
    charge: Math.max(0, Number(a.charge || 0)),
    minOrder: Math.max(0, Number(a.minOrder || 0)),
    isActive: a.isActive !== false && a.isActive !== 'false',
    notes: String(a.notes || '').trim(),
  })).filter((a) => a.name);
}

function parseEmails(raw) {
  if (Array.isArray(raw)) return raw.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return [];
}

function parsePhones(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  const seen = new Set();
  return list
    .map((value) => normalizePhone(value))
    .filter((phone) => {
      if (!phone || seen.has(phone)) return false;
      seen.add(phone);
      return true;
    });
}

const THEME_KEYS = ['primary', 'primaryDark', 'accent', 'accentDark', 'danger', 'ink', 'muted', 'canvas', 'line'];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function parseTheme(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw AppError.badRequest('Theme must be an object of color values.');
  }
  const parsed = {};
  for (const key of THEME_KEYS) {
    if (raw[key] === undefined) continue;
    const value = String(raw[key]).trim();
    if (!HEX_COLOR.test(value)) throw AppError.badRequest(`Invalid color for ${key}. Use a hex value like #0E6B3B.`);
    parsed[key] = value.toUpperCase();
  }
  return parsed;
}

exports.getPublic = asyncHandler(async (_req, res) => {
  const s = await Settings.getSingleton();
  return success(res, {
    storeName: s.storeName,
    storeNameUrdu: s.storeNameUrdu,
    storePhone: s.storePhone,
    storeWhatsApp: s.storeWhatsApp,
    storeEmail: s.storeEmail,
    storeAddress: s.storeAddress,
    deliveryTimeText: s.deliveryTimeText,
    isStoreOpen: s.isStoreOpen,
    storeClosedMessage: s.storeClosedMessage,
    minimumOrderAmount: s.minimumOrderAmount,
    flatDeliveryCharge: s.flatDeliveryCharge,
    freeDeliveryAbove: s.freeDeliveryAbove,
    theme: s.theme || {},
    deliveryZones: (s.deliveryZones || []).filter((z) => z.isActive).map((z) => ({ _id: z._id, name: z.name, areas: z.areas, charge: z.charge })),
    deliveryAreas: (s.deliveryAreas || []).filter((a) => a.isActive).map((a) => ({ _id: a._id, name: a.name, city: a.city, zoneId: a.zoneId, charge: a.charge, minOrder: a.minOrder })),
  });
});

exports.getAdmin = asyncHandler(async (_req, res) => {
  const s = await Settings.getSingleton();
  return success(res, {
    ...s.toObject(),
    smtpConfigured: isConfigured(),
    cloudinaryConfigured,
    whatsappConfigured: whatsappConfigured(),
    whatsappProvider: providerLabel(),
  });
});

exports.update = asyncHandler(async (req, res) => {
  const s = await Settings.getSingleton();
  const body = req.body || {};

  const str = (k) => body[k] !== undefined ? String(body[k]).trim() : undefined;
  const bool = (k) => body[k] !== undefined ? (body[k] === true || body[k] === 'true') : undefined;
  const num = (k) => body[k] !== undefined ? Math.max(0, Number(body[k] || 0)) : undefined;

  const map = {
    storeName: str('storeName'), storeNameUrdu: str('storeNameUrdu'), storePhone: str('storePhone'),
    storeWhatsApp: str('storeWhatsApp'), storeEmail: str('storeEmail'), storeAddress: str('storeAddress'),
    deliveryTimeText: str('deliveryTimeText'), storeClosedMessage: str('storeClosedMessage'),
  };
  for (const [k, v] of Object.entries(map)) if (v !== undefined) s[k] = v;

  const bmap = { isStoreOpen: bool('isStoreOpen') };
  for (const [k, v] of Object.entries(bmap)) if (v !== undefined) s[k] = v;

  const nmap = { minimumOrderAmount: num('minimumOrderAmount'), flatDeliveryCharge: num('flatDeliveryCharge'), freeDeliveryAbove: num('freeDeliveryAbove') };
  for (const [k, v] of Object.entries(nmap)) if (v !== undefined) s[k] = v;

  if (body.deliveryZones !== undefined) s.deliveryZones = parseZones(body.deliveryZones);
  if (body.deliveryAreas !== undefined) s.deliveryAreas = parseAreas(body.deliveryAreas);
  if (body.orderAlertEmails !== undefined) s.orderAlertEmails = parseEmails(body.orderAlertEmails);
  if (body.whatsappAlertNumbers !== undefined) s.whatsappAlertNumbers = parsePhones(body.whatsappAlertNumbers);
  if (body.whatsappNotifications !== undefined) s.whatsappNotifications = body.whatsappNotifications === true || body.whatsappNotifications === 'true';
  if (body.theme !== undefined) {
    s.theme = { ...(s.theme?.toObject?.() || s.theme || {}), ...parseTheme(body.theme) };
  }

  await s.save();
  return success(res, { ...s.toObject(), smtpConfigured: isConfigured(), cloudinaryConfigured }, 'Settings saved.');
});

exports.testEmail = asyncHandler(async (req, res) => {
  const to = String(req.body.to || '').trim();
  if (!to) throw AppError.badRequest('Recipient email is required.');
  const s = await Settings.getSingleton();
  const tpl = testEmail({ storeName: s.storeName || 'Ghar Tak', to });
  resetTransporter();
  const result = await sendMail({ to, subject: tpl.subject, html: tpl.html });
  if (result.skipped) throw AppError.badRequest(result.error || 'Email was not sent. Check SMTP configuration.', 'EMAIL_FAILED');
  return success(res, result, 'Test email sent.');
});

exports.testWhatsApp = asyncHandler(async (req, res) => {
  if (!whatsappConfigured()) {
    throw AppError.badRequest(
      'WhatsApp is not connected yet. Add UltraMsg or WhatsApp Cloud API keys on the server, then try again.',
      'WHATSAPP_NOT_CONFIGURED'
    );
  }
  const raw = req.body.to !== undefined
    ? req.body.to
    : (await Settings.getSingleton()).whatsappAlertNumbers || [];
  const targets = parsePhones(raw);
  const to = targets[0];
  if (!to) throw AppError.badRequest('Enter a WhatsApp number (for example 03148462530).');
  const message = whatsappMessages.testMessage(req.user?.name);
  const result = await sendWhatsApp({ to, message });
  if (!result.ok) throw AppError.badRequest(result.error || 'WhatsApp message was not sent.', 'WHATSAPP_FAILED');
  return success(res, result, `Test WhatsApp sent to ${to}.`);
});

exports.smtpStatus = asyncHandler(async (_req, res) => {
  try {
    const status = await verifyConnection();
    return success(res, status);
  } catch (err) {
    return success(res, { ok: false, configured: isConfigured(), message: err.message });
  }
});
