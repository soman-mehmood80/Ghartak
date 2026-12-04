'use strict';

const nodemailer = require('nodemailer');

let transporter = null;
let loggedMissingConfig = false;

function smtpConfig() {
  return {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
  };
}

function isConfigured() {
  const c = smtpConfig();
  return Boolean(c.host && c.user && c.pass && c.from);
}

function getTransporter() {
  if (!isConfigured()) throw new Error('SMTP is not configured');
  if (transporter) return transporter;
  const c = smtpConfig();
  transporter = nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.secure,
    auth: { user: c.user, pass: c.pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  const recipients = (Array.isArray(to) ? to : [to]).map((v) => String(v || '').trim()).filter(Boolean);
  if (!recipients.length) return { skipped: true, reason: 'no-recipient' };
  if (!isConfigured()) {
    if (!loggedMissingConfig) {
      console.warn('[email] SMTP not configured; email delivery skipped.');
      loggedMissingConfig = true;
    }
    return { skipped: true, reason: 'smtp-not-configured' };
  }
  try {
    const info = await getTransporter().sendMail({
      from: smtpConfig().from,
      to: recipients.join(', '),
      subject,
      html,
      text: text || subject,
    });
    return { skipped: false, messageId: info.messageId, accepted: info.accepted || [] };
  } catch (err) {
    console.error('[email] send failed:', err.message);
    return { skipped: true, reason: 'send-failed', error: err.message };
  }
}

async function verifyConnection() {
  if (!isConfigured()) return { ok: false, configured: false, message: 'SMTP is not configured.' };
  await getTransporter().verify();
  return { ok: true, configured: true, message: 'SMTP connection successful.' };
}

function resetTransporter() { transporter = null; }

module.exports = { sendMail, verifyConnection, isConfigured, resetTransporter };
