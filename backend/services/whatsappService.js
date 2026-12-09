'use strict';

// WhatsApp delivery helpers for order alerts.
//
// Two automated providers are supported and picked automatically from env:
//   1. UltraMsg  -> WHATSAPP_PROVIDER=ultramsg, ULTRAMSG_INSTANCE_ID, ULTRAMSG_TOKEN
//      (link the shop WhatsApp once by scanning a QR code; works for any number)
//   2. Meta WhatsApp Cloud API -> WHATSAPP_PROVIDER=cloud, WHATSAPP_TOKEN,
//      WHATSAPP_PHONE_NUMBER_ID (official; cold contacts need approved templates)
//
// When neither is configured every send is skipped cleanly and the app keeps
// working. `waLink()` always works and is used for click-to-send buttons.

const DEFAULT_COUNTRY = '92'; // Pakistan
const REQUEST_TIMEOUT_MS = 12000;

function digitsOnly(value) {
  return String(value || '').replace(/[^\d]/g, '');
}

// Turns 03148462530 / +92 314 8462530 / 923148462530 / 3148462530
// into 923148462530. Returns '' for values that cannot be a phone number.
function normalizePhone(raw) {
  let digits = digitsOnly(raw);
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = DEFAULT_COUNTRY + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith('3')) digits = DEFAULT_COUNTRY + digits;
  else if (!digits.startsWith(DEFAULT_COUNTRY) && digits.length <= 11) digits = DEFAULT_COUNTRY + digits;
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

function whatsappProvider() {
  const requested = String(process.env.WHATSAPP_PROVIDER || '').toLowerCase();
  const ultraReady = Boolean(process.env.ULTRAMSG_INSTANCE_ID && process.env.ULTRAMSG_TOKEN);
  const cloudReady = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  if (requested === 'ultramsg') return ultraReady ? 'ultramsg' : '';
  if (requested === 'cloud') return cloudReady ? 'cloud' : '';
  if (ultraReady) return 'ultramsg';
  if (cloudReady) return 'cloud';
  return '';
}

function whatsappConfigured() {
  return Boolean(whatsappProvider());
}

async function postJson(url, body, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) {
      const reason = data?.error?.message || data?.message || data?.error || `HTTP ${res.status}`;
      throw new Error(String(reason).slice(0, 300));
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaUltraMsg(to, message) {
  const instance = String(process.env.ULTRAMSG_INSTANCE_ID || '').trim();
  const base = String(process.env.ULTRAMSG_API_BASE || 'https://api.ultramsg.com').replace(/\/$/, '');
  const data = await postJson(`${base}/${instance}/messages/chat`, {
    token: process.env.ULTRAMSG_TOKEN,
    to,
    body: message,
    priority: 1,
  });
  return { id: data?.id || data?.messageId || '' };
}

async function sendViaCloud(to, message) {
  const version = String(process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const phoneId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const base = String(process.env.WHATSAPP_API_BASE || 'https://graph.facebook.com').replace(/\/$/, '');
  const data = await postJson(
    `${base}/${version}/${phoneId}/messages`,
    {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { preview_url: true, body: message },
    },
    { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` }
  );
  return { id: data?.messages?.[0]?.id || '' };
}

// Sends one WhatsApp message. Never throws: returns a result object so callers
// can log a soft failure and still finish the request.
async function sendWhatsApp({ to, message }) {
  const phone = normalizePhone(to);
  if (!phone) return { skipped: true, reason: 'invalid-phone' };
  const text = String(message || '').trim();
  if (!text) return { skipped: true, reason: 'empty-message' };

  const provider = whatsappProvider();
  if (!provider) return { skipped: true, reason: 'whatsapp-not-configured' };

  try {
    const result = provider === 'ultramsg'
      ? await sendViaUltraMsg(phone, text)
      : await sendViaCloud(phone, text);
    return { ok: true, provider, to: phone, id: result.id || '' };
  } catch (err) {
    return { ok: false, provider, to: phone, error: err?.message || 'send-failed' };
  }
}

// Click-to-send link used by the UI buttons. Always available, no setup needed.
function waLink(phone, text = '') {
  const digits = normalizePhone(phone);
  if (!digits) return '';
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

function providerLabel() {
  return whatsappProvider() === 'ultramsg'
    ? 'UltraMsg'
    : whatsappProvider() === 'cloud'
      ? 'WhatsApp Cloud API'
      : 'not connected';
}

module.exports = {
  normalizePhone,
  whatsappConfigured,
  whatsappProvider,
  providerLabel,
  sendWhatsApp,
  waLink,
};
