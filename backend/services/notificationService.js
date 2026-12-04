'use strict';

const Settings = require('../models/Settings');
const { sendMail } = require('./emailService');
const templates = require('./emailTemplates');

async function getStoreName() {
  try {
    const s = await Settings.getSingleton();
    return s.storeName || process.env.STORE_NAME || 'Ghar Tak';
  } catch {
    return process.env.STORE_NAME || 'Ghar Tak';
  }
}

async function getAdminRecipients() {
  try {
    const s = await Settings.getSingleton();
    const list = (s.orderAlertEmails || []).map((e) => String(e).trim()).filter(Boolean);
    if (list.length) return list;
  } catch {}
  const fallback = process.env.STORE_EMAIL;
  return fallback ? [fallback] : [];
}

function clientUrl(path = '') {
  const base = (process.env.CLIENT_URL || '').replace(/\/$/, '');
  return base ? `${base}${path}` : '';
}

function adminOrderUrl(order) {
  return clientUrl(`/admin/orders/${order._id}`);
}

async function sendOrderPlaced(order) {
  const storeName = await getStoreName();
  const customerTpl = templates.orderPlacedCustomer({ order, storeName });
  const adminTpl = templates.orderPlacedAdmin({ order, storeName, adminUrl: adminOrderUrl(order) });
  const adminRecipients = await getAdminRecipients();

  const results = await Promise.allSettled([
    sendMail({ to: order.customerSnapshot.email, subject: customerTpl.subject, html: customerTpl.html }),
    adminRecipients.length ? sendMail({ to: adminRecipients, subject: adminTpl.subject, html: adminTpl.html }) : Promise.resolve({ skipped: true, reason: 'no-admin-recipients' }),
  ]);
  return results;
}

async function sendStatusUpdate(order, status, note = '') {
  const storeName = await getStoreName();
  if (status === 'delivered') {
    let settings = null;
    try { settings = await Settings.getSingleton(); } catch {}
    const tpl = templates.orderDeliveredCustomer({
      order,
      storeName,
      storePhone: settings?.storePhone || '',
      storeEmail: settings?.storeEmail || process.env.STORE_EMAIL || '',
      ordersUrl: clientUrl(`/orders/${order._id}`),
    });
    return sendMail({ to: order.customerSnapshot.email, subject: tpl.subject, html: tpl.html });
  }
  const tpl = templates.statusUpdateCustomer({ order, status, note, storeName });
  return sendMail({ to: order.customerSnapshot.email, subject: tpl.subject, html: tpl.html });
}

async function sendRiderDeliveredAdmin(order, rider) {
  const storeName = await getStoreName();
  const tpl = templates.riderDeliveredAdmin({ order, rider, storeName, adminUrl: adminOrderUrl(order) });
  const recipients = await getAdminRecipients();
  if (!recipients.length) return { skipped: true, reason: 'no-admin-recipients' };
  return sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
}

async function sendCustomerCancelled(order) {
  const storeName = await getStoreName();
  const tpl = templates.customerCancelledAdmin({ order, storeName });
  const recipients = await getAdminRecipients();
  if (!recipients.length) return { skipped: true, reason: 'no-admin-recipients' };
  return sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
}

module.exports = { sendOrderPlaced, sendStatusUpdate, sendRiderDeliveredAdmin, sendCustomerCancelled };
