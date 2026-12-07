'use strict';

const Settings = require('../models/Settings');
const User = require('../models/User');
const { sendMail } = require('./emailService');
const templates = require('./emailTemplates');

function uniqueEmails(list = []) {
  const seen = new Set();
  return list
    .map((email) => String(email || '').trim().toLowerCase())
    .filter((email) => {
      if (!email || seen.has(email)) return false;
      seen.add(email);
      return true;
    });
}

async function getStoreName() {
  try {
    const s = await Settings.getSingleton();
    return s.storeName || process.env.STORE_NAME || 'Ghar Tak';
  } catch {
    return process.env.STORE_NAME || 'Ghar Tak';
  }
}

async function getAdminRecipients() {
  // 1. Admin alert list configured in Admin > Settings.
  try {
    const s = await Settings.getSingleton();
    const list = uniqueEmails(s.orderAlertEmails || []);
    if (list.length) return list;
  } catch {}

  // 2. If the alert list is empty, fall back to real admin accounts.
  try {
    const admins = await User.find({ role: 'admin', isBlocked: { $ne: true } }).select('email').lean();
    const list = uniqueEmails(admins.map((admin) => admin.email));
    if (list.length) return list;
  } catch {}

  // 3. Last resort: configured store inbox.
  const fallback = uniqueEmails([process.env.STORE_EMAIL]);
  return fallback;
}

function reportFailures(label, results) {
  const failures = [];
  for (const result of results) {
    if (result.status === 'rejected') {
      failures.push(result.reason?.message || 'unknown error');
      continue;
    }
    const value = result.value || {};
    if (value.skipped) failures.push(value.reason || 'skipped');
  }
  if (failures.length) console.warn(`[notify] ${label}: ${failures.join('; ')}`);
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
    adminRecipients.length
      ? sendMail({ to: adminRecipients, subject: adminTpl.subject, html: adminTpl.html })
      : Promise.resolve({ skipped: true, reason: 'no-admin-recipients' }),
  ]);
  reportFailures('order placed', results);
  return results;
}

async function sendStatusUpdate(order, status, note = '', { customer = true, admin = true } = {}) {
  const storeName = await getStoreName();
  let settings = null;
  try { settings = await Settings.getSingleton(); } catch {}

  const jobs = [];
  if (customer) {
    if (status === 'delivered') {
      const tpl = templates.orderDeliveredCustomer({
        order,
        storeName,
        storePhone: settings?.storePhone || '',
        storeEmail: settings?.storeEmail || process.env.STORE_EMAIL || '',
        ordersUrl: clientUrl(`/orders/${order._id}`),
      });
      jobs.push(sendMail({ to: order.customerSnapshot.email, subject: tpl.subject, html: tpl.html }));
    } else {
      const tpl = templates.statusUpdateCustomer({ order, status, note, storeName });
      jobs.push(sendMail({ to: order.customerSnapshot.email, subject: tpl.subject, html: tpl.html }));
    }
  }

  if (admin) {
    const adminRecipients = await getAdminRecipients();
    if (adminRecipients.length) {
      const tpl = templates.orderStatusAdmin({
        order,
        status,
        note,
        storeName,
        adminUrl: adminOrderUrl(order),
      });
      jobs.push(sendMail({ to: adminRecipients, subject: tpl.subject, html: tpl.html }));
    } else {
      jobs.push(Promise.resolve({ skipped: true, reason: 'no-admin-recipients' }));
    }
  }

  if (!jobs.length) return [];
  const results = await Promise.allSettled(jobs);
  reportFailures(`status ${status}`, results);
  return results;
}

async function sendRiderDeliveredAdmin(order, rider) {
  const storeName = await getStoreName();
  const tpl = templates.riderDeliveredAdmin({ order, rider, storeName, adminUrl: adminOrderUrl(order) });
  const recipients = await getAdminRecipients();
  if (!recipients.length) return { skipped: true, reason: 'no-admin-recipients' };
  const result = await sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
  if (result.skipped) console.warn(`[notify] rider delivered: ${result.reason || 'skipped'}`);
  return result;
}

async function sendRiderAssigned(order, rider) {
  const email = String(rider?.email || '').trim();
  if (!email) return { skipped: true, reason: 'no-rider-email' };
  const storeName = await getStoreName();
  const tpl = templates.riderAssigned({ order, rider, storeName });
  const result = await sendMail({ to: email, subject: tpl.subject, html: tpl.html });
  if (result.skipped) console.warn(`[notify] rider assigned: ${result.reason || 'skipped'}`);
  return result;
}

async function sendCustomerCancelled(order) {
  const storeName = await getStoreName();
  const tpl = templates.customerCancelledAdmin({ order, storeName });
  const recipients = await getAdminRecipients();
  if (!recipients.length) return { skipped: true, reason: 'no-admin-recipients' };
  const result = await sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
  if (result.skipped) console.warn(`[notify] customer cancelled: ${result.reason || 'skipped'}`);
  return result;
}

module.exports = {
  sendOrderPlaced,
  sendStatusUpdate,
  sendRiderDeliveredAdmin,
  sendRiderAssigned,
  sendCustomerCancelled,
};
