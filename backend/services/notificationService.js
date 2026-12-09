'use strict';

const Settings = require('../models/Settings');
const User = require('../models/User');
const { sendMail } = require('./emailService');
const templates = require('./emailTemplates');
const { normalizePhone, whatsappConfigured, sendWhatsApp } = require('./whatsappService');
const whatsapp = require('./whatsappMessages');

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

function uniquePhones(list = []) {
  const seen = new Set();
  return list
    .map((phone) => normalizePhone(phone))
    .filter((phone) => {
      if (!phone || seen.has(phone)) return false;
      seen.add(phone);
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

async function getAdminWhatsAppNumbers() {
  // 1. Numbers configured in Admin > Settings.
  try {
    const s = await Settings.getSingleton();
    const list = uniquePhones(s.whatsappAlertNumbers || []);
    if (list.length) return list;
  } catch {}

  // 2. Numbers on admin accounts.
  try {
    const admins = await User.find({ role: 'admin', isBlocked: { $ne: true } }).select('phone').lean();
    const list = uniquePhones(admins.map((admin) => admin.phone));
    if (list.length) return list;
  } catch {}

  // 3. Server-side default.
  return uniquePhones([process.env.ADMIN_WHATSAPP]);
}

// WhatsApp is only attempted when a provider is connected and alerts are on.
async function whatsappOn() {
  if (!whatsappConfigured()) return false;
  try {
    const s = await Settings.getSingleton();
    return s.whatsappNotifications !== false;
  } catch {
    return true;
  }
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
    else if (value.ok === false) failures.push(value.error || 'failed');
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

  const jobs = [
    sendMail({ to: order.customerSnapshot.email, subject: customerTpl.subject, html: customerTpl.html }),
    adminRecipients.length
      ? sendMail({ to: adminRecipients, subject: adminTpl.subject, html: adminTpl.html })
      : Promise.resolve({ skipped: true, reason: 'no-admin-recipients' }),
  ];

  // WhatsApp alert to the shop admin for every new order.
  const adminWhatsApp = [];
  if (await whatsappOn()) {
    const numbers = await getAdminWhatsAppNumbers();
    if (numbers.length) {
      const message = whatsapp.adminNewOrder(order);
      numbers.forEach((to) => adminWhatsApp.push(sendWhatsApp({ to, message })));
    }
  }

  const results = await Promise.allSettled(jobs);
  reportFailures('order placed', results);

  if (adminWhatsApp.length) {
    const waResults = await Promise.allSettled(adminWhatsApp);
    reportFailures('order placed whatsapp', waResults);
    return [...results, ...waResults];
  }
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

  // WhatsApp: admin on every status change; customer when the order is on the
  // way, delivered or cancelled (the moments a WhatsApp update really helps).
  const waJobs = [];
  if (await whatsappOn()) {
    if (admin) {
      const numbers = await getAdminWhatsAppNumbers();
      const message = whatsapp.adminStatus(order, status, note);
      numbers.forEach((to) => waJobs.push(sendWhatsApp({ to, message })));
    }
    if (customer && ['out_for_delivery', 'delivered', 'cancelled'].includes(status)) {
      const phone = order.shippingAddress?.phone || order.customerSnapshot?.phone;
      if (phone) waJobs.push(sendWhatsApp({ to: phone, message: whatsapp.customerStatus(order, status, note) }));
    }
  }

  if (!jobs.length && !waJobs.length) return [];
  const results = await Promise.allSettled(jobs);
  reportFailures(`status ${status}`, results);

  if (waJobs.length) {
    const waResults = await Promise.allSettled(waJobs);
    reportFailures(`status ${status} whatsapp`, waResults);
    return [...results, ...waResults];
  }
  return results;
}

async function sendRiderDeliveredAdmin(order, rider) {
  const storeName = await getStoreName();
  const tpl = templates.riderDeliveredAdmin({ order, rider, storeName, adminUrl: adminOrderUrl(order) });
  const recipients = await getAdminRecipients();
  let result = { skipped: true, reason: 'no-admin-recipients' };
  if (recipients.length) {
    result = await sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
    if (result.skipped) console.warn(`[notify] rider delivered: ${result.reason || 'skipped'}`);
  }

  if (await whatsappOn()) {
    const numbers = await getAdminWhatsAppNumbers();
    if (numbers.length) {
      const message = whatsapp.riderDeliveredAdmin(order, rider);
      const waResults = await Promise.allSettled(numbers.map((to) => sendWhatsApp({ to, message })));
      reportFailures('rider delivered whatsapp', waResults);
    }
  }
  return result;
}

async function sendRiderAssigned(order, rider) {
  const storeName = await getStoreName();
  const jobs = [];

  const email = String(rider?.email || '').trim();
  if (email) {
    const tpl = templates.riderAssigned({ order, rider, storeName });
    jobs.push(sendMail({ to: email, subject: tpl.subject, html: tpl.html }));
  } else {
    jobs.push(Promise.resolve({ skipped: true, reason: 'no-rider-email' }));
  }

  // WhatsApp the assigned rider about their new delivery.
  if (await whatsappOn()) {
    const phone = normalizePhone(rider?.phone);
    if (phone) jobs.push(sendWhatsApp({ to: phone, message: whatsapp.riderAssigned(order, rider) }));
  }

  const results = await Promise.allSettled(jobs);
  reportFailures('rider assigned', results);
  return results;
}

async function sendCustomerCancelled(order) {
  const storeName = await getStoreName();
  const tpl = templates.customerCancelledAdmin({ order, storeName });
  const recipients = await getAdminRecipients();
  let result = { skipped: true, reason: 'no-admin-recipients' };
  if (recipients.length) {
    result = await sendMail({ to: recipients, subject: tpl.subject, html: tpl.html });
    if (result.skipped) console.warn(`[notify] customer cancelled: ${result.reason || 'skipped'}`);
  }

  if (await whatsappOn()) {
    const numbers = await getAdminWhatsAppNumbers();
    if (numbers.length) {
      const message = whatsapp.adminCancelled(order);
      const waResults = await Promise.allSettled(numbers.map((to) => sendWhatsApp({ to, message })));
      reportFailures('customer cancelled whatsapp', waResults);
    }
  }
  return result;
}

module.exports = {
  sendOrderPlaced,
  sendStatusUpdate,
  sendRiderDeliveredAdmin,
  sendRiderAssigned,
  sendCustomerCancelled,
};
