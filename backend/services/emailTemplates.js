'use strict';

const { formatPKR } = require('../utils/money');

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout({ title, preheader = '', body, storeName = 'Ghar Tak' }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#F6F8F4;font-family:Arial,sans-serif;color:#17301F;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F8F4;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E5ECD9;">
        <tr><td style="background:#0E6B3B;padding:24px;text-align:center;">
          <div style="font-size:28px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">${escapeHtml(storeName)}</div>
          <div style="color:#DDEFE3;font-size:14px;margin-top:4px;">Wholesale rates, delivered ghar tak.</div>
        </td></tr>
        <tr><td style="padding:28px 24px;">${body}</td></tr>
        <tr><td style="padding:18px 24px;background:#F6F8F4;color:#5C6B61;font-size:12px;line-height:1.6;">
          ${escapeHtml(storeName)} • Pakistan • Prices in PKR<br>
          This is an automated message. Please do not reply directly unless instructed.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function button(text, href) {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:#0E6B3B;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;">${escapeHtml(text)}</a>`;
}

function itemsTable(order) {
  const rows = (order.items || []).map((item) => {
    const thumb = item.imageSnapshot || item.categoryImageSnapshot || '';
    const initial = escapeHtml(String(item.nameSnapshot || 'G').charAt(0).toUpperCase());
    const meta = [item.unitSnapshot, item.categoryNameSnapshot].filter(Boolean).map(escapeHtml).join(' • ');
    return `
    <tr>
      <td width="58" style="padding:10px 10px 10px 0;border-bottom:1px solid #EEF2E8;vertical-align:top;">
        ${thumb
          ? `<img src="${escapeHtml(thumb)}" width="48" height="48" alt="" style="display:block;width:48px;height:48px;object-fit:cover;border-radius:9px;border:1px solid #EEF2E8;">`
          : `<div style="width:48px;height:48px;border-radius:9px;background:#E8F3EC;color:#0E6B3B;font-size:20px;font-weight:700;line-height:48px;text-align:center;">${initial}</div>`}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #EEF2E8;">
        <div style="font-weight:600;color:#17301F;">${escapeHtml(item.nameSnapshot)}</div>
        <div style="font-size:12px;color:#5C6B61;">${meta ? `${meta} • ` : ''}${item.quantity} × ${formatPKR(item.unitPrice)}</div>
      </td>
      <td align="right" style="padding:10px 0;border-bottom:1px solid #EEF2E8;font-weight:600;">${formatPKR(item.lineTotal)}</td>
    </tr>`;
  }).join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;">${rows}
    <tr><td></td><td style="padding-top:12px;color:#5C6B61;">Items total</td><td align="right" style="padding-top:12px;">${formatPKR(order.itemsTotal)}</td></tr>
    <tr><td></td><td style="color:#5C6B61;">Delivery</td><td align="right">${formatPKR(order.deliveryCharge)}</td></tr>
    <tr><td></td><td style="padding-top:8px;font-weight:700;font-size:18px;">Total</td><td align="right" style="padding-top:8px;font-weight:700;font-size:18px;color:#0E6B3B;">${formatPKR(order.totalAmount)}</td></tr>
    <tr><td></td><td style="color:#0E6B3B;font-size:13px;">You saved</td><td align="right" style="color:#0E6B3B;font-size:13px;font-weight:700;">${formatPKR(order.totalSavings)}</td></tr>
  </table>`;
}

function addressBlock(order) {
  const a = order.shippingAddress || {};
  return `<div style="background:#F6F8F4;border-radius:12px;padding:14px;font-size:14px;line-height:1.7;">
    <strong>${escapeHtml(a.fullName || '')}</strong><br>${escapeHtml(a.phone || '')}<br>
    ${escapeHtml([a.line1, a.line2, a.area, a.city, a.postalCode].filter(Boolean).join(', '))}
  </div>`;
}

function deliveryDirectionsUrl(order) {
  const location = order?.shippingAddress?.location;
  if (location?.lat == null || location?.lng == null) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${location.lat},${location.lng}`)}`;
}

function orderPlacedCustomer({ order, storeName }) {
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Order confirmed</h2>
    <p style="margin:0 0 16px;color:#5C6B61;">Thanks for ordering from ${escapeHtml(storeName)}. We received your order and will confirm it shortly.</p>
    <div style="background:#E8F3EC;border-radius:12px;padding:14px;margin-bottom:16px;">
      <div style="font-size:13px;color:#5C6B61;">Order number</div>
      <div style="font-size:22px;font-weight:800;color:#0E6B3B;">${escapeHtml(order.orderNumber)}</div>
    </div>
    ${itemsTable(order)}
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivery address</h3>
    ${addressBlock(order)}
    <p style="margin:18px 0 0;font-size:14px;color:#5C6B61;">Payment: <strong>Cash on Delivery</strong></p>`;
  return { subject: `${storeName}: Order ${order.orderNumber} placed`, html: layout({ title: 'Order placed', preheader: `We received your order ${order.orderNumber}`, body, storeName }) };
}

function orderPlacedAdmin({ order, storeName, adminUrl }) {
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">New order received</h2>
    <p style="margin:0 0 16px;color:#5C6B61;">A new COD order needs confirmation.</p>
    <div style="background:#FFF8E1;border:1px solid #F2B705;border-radius:12px;padding:14px;margin-bottom:16px;">
      <div style="font-size:22px;font-weight:800;color:#17301F;">${escapeHtml(order.orderNumber)}</div>
      <div style="font-size:14px;color:#5C6B61;margin-top:4px;">${escapeHtml(order.customerSnapshot?.name || '')} • ${escapeHtml(order.customerSnapshot?.phone || '')} • ${escapeHtml(order.customerSnapshot?.email || '')}</div>
    </div>
    ${itemsTable(order)}
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivery address</h3>
    ${addressBlock(order)}
    ${order.note ? `<p style="margin-top:14px;font-size:14px;"><strong>Note:</strong> ${escapeHtml(order.note)}</p>` : ''}
    ${adminUrl ? `<p style="margin-top:20px;">${button('View order in admin', adminUrl)}</p>` : ''}`;
  return { subject: `New order ${order.orderNumber} - ${formatPKR(order.totalAmount)}`, html: layout({ title: 'New order', preheader: `New order ${order.orderNumber}`, body, storeName }) };
}

const STATUS_LABELS = {
  placed: 'Placed', confirmed: 'Confirmed', packed: 'Packed', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

function statusUpdateCustomer({ order, status, note, storeName }) {
  const label = STATUS_LABELS[status] || status;
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Order ${escapeHtml(label.toLowerCase())}</h2>
    <p style="margin:0 0 16px;color:#5C6B61;">Your order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(label)}</strong>.</p>
    ${note ? `<div style="background:#F6F8F4;border-radius:12px;padding:14px;margin-bottom:16px;font-size:14px;"><strong>Update:</strong> ${escapeHtml(note)}</div>` : ''}
    ${itemsTable(order)}
    ${status === 'delivered' ? `<p style="font-size:14px;color:#0E6B3B;font-weight:700;">Thank you for shopping with ${escapeHtml(storeName)}.</p>` : ''}`;
  return { subject: `${storeName}: Order ${order.orderNumber} ${label.toLowerCase()}`, html: layout({ title: `Order ${label}`, preheader: `Order ${order.orderNumber} is ${label}`, body, storeName }) };
}

function deliveredAtText(order) {
  const d = order.deliveredAt ? new Date(order.deliveredAt) : new Date();
  try {
    return d.toLocaleString('en-PK', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return d.toISOString();
  }
}

function orderDeliveredCustomer({ order, storeName, storePhone = '', storeEmail = '', ordersUrl = '' }) {
  const when = deliveredAtText(order);
  const paid = order.paymentStatus === 'paid';
  const contact = [storePhone, storeEmail].filter(Boolean).map(escapeHtml).join(' • ');
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Thank you for ordering with ${escapeHtml(storeName)}!</h2>
    <p style="margin:0 0 8px;color:#5C6B61;">Assalam-o-Alaikum ${escapeHtml(order.customerSnapshot?.name || 'customer')},</p>
    <p style="margin:0 0 16px;color:#5C6B61;line-height:1.7;">Your order <strong>${escapeHtml(order.orderNumber)}</strong> was delivered successfully on ${escapeHtml(when)}. Thank you for choosing ${escapeHtml(storeName)}. We hope you enjoy your groceries and look forward to serving you again.</p>
    <div style="background:#E8F3EC;border-radius:12px;padding:14px;margin-bottom:16px;">
      <div style="font-size:13px;color:#5C6B61;">Delivered order</div>
      <div style="font-size:22px;font-weight:800;color:#0E6B3B;">${escapeHtml(order.orderNumber)}</div>
      <div style="font-size:13px;color:#5C6B61;margin-top:4px;">Delivered ${escapeHtml(when)}</div>
    </div>
    ${itemsTable(order)}
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivered to</h3>
    ${addressBlock(order)}
    <p style="margin:18px 0 0;font-size:14px;color:#5C6B61;">Payment: <strong>Cash on Delivery — ${paid ? 'paid' : 'pending'}</strong></p>
    ${ordersUrl ? `<p style="margin-top:20px;">${button('View my order', ordersUrl)}</p>` : ''}
    ${contact ? `<p style="margin:20px 0 0;font-size:13px;color:#5C6B61;">Need help? Contact us: ${contact}</p>` : ''}
    <p style="margin:16px 0 0;font-size:15px;color:#0E6B3B;font-weight:700;">Thanks again for shopping with ${escapeHtml(storeName)}.</p>`;
  return {
    subject: `${storeName}: Order ${order.orderNumber} delivered — thank you!`,
    html: layout({ title: 'Order delivered', preheader: `Your ${storeName} order ${order.orderNumber} has been delivered`, body, storeName }),
  };
}

function riderDeliveredAdmin({ order, rider, storeName, adminUrl = '' }) {
  const when = deliveredAtText(order);
  const r = rider || {};
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Rider marked an order delivered</h2>
    <p style="margin:0 0 16px;color:#5C6B61;line-height:1.7;"><strong>${escapeHtml(r.name || 'Rider')}</strong>${r.phone ? ` (${escapeHtml(r.phone)})` : ''} marked order <strong>${escapeHtml(order.orderNumber)}</strong> as delivered on ${escapeHtml(when)}.</p>
    <div style="background:#FFF8E1;border:1px solid #F2B705;border-radius:12px;padding:14px;margin-bottom:16px;font-size:14px;line-height:1.8;">
      <div><span style="color:#5C6B61;">Rider:</span> <strong>${escapeHtml(r.name || '—')}</strong>${r.email ? ` • ${escapeHtml(r.email)}` : ''}</div>
      <div><span style="color:#5C6B61;">Customer:</span> <strong>${escapeHtml(order.customerSnapshot?.name || '—')}</strong> • ${escapeHtml(order.customerSnapshot?.phone || '—')}</div>
      <div><span style="color:#5C6B61;">Cash collected:</span> <strong style="color:#0E6B3B;">${formatPKR(order.totalAmount)}</strong></div>
    </div>
    ${itemsTable(order)}
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivery address</h3>
    ${addressBlock(order)}
    ${adminUrl ? `<p style="margin-top:20px;">${button('View order in admin', adminUrl)}</p>` : ''}`;
  return {
    subject: `Rider delivered ${order.orderNumber} — ${formatPKR(order.totalAmount)}`,
    html: layout({ title: 'Order delivered by rider', preheader: `${r.name || 'Rider'} delivered ${order.orderNumber}`, body, storeName }),
  };
}

function customerCancelledAdmin({ order, storeName }) {
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Customer cancelled an order</h2>
    <p style="margin:0 0 16px;color:#5C6B61;">Order <strong>${escapeHtml(order.orderNumber)}</strong> was cancelled by the customer.</p>
    <div style="font-size:14px;line-height:1.7;"><strong>Customer:</strong> ${escapeHtml(order.customerSnapshot?.name || '')} (${escapeHtml(order.customerSnapshot?.phone || '')})<br><strong>Total:</strong> ${formatPKR(order.totalAmount)}<br><strong>Reason:</strong> ${escapeHtml(order.cancelReason || 'Not specified')}</div>`;
  return { subject: `Customer cancelled ${order.orderNumber}`, html: layout({ title: 'Order cancelled', preheader: `${order.orderNumber} cancelled`, body, storeName }) };
}

function orderStatusAdmin({ order, status, note = '', storeName, adminUrl = '' }) {
  const label = STATUS_LABELS[status] || status;
  const rider = order.rider && typeof order.rider === 'object' ? order.rider : null;
  const directions = deliveryDirectionsUrl(order);
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">Order ${escapeHtml(label)}</h2>
    <p style="margin:0 0 16px;color:#5C6B61;">Order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(label)}</strong>.</p>
    <div style="background:#FFF8E1;border:1px solid #F2B705;border-radius:12px;padding:14px;margin-bottom:16px;font-size:14px;line-height:1.8;">
      <div><span style="color:#5C6B61;">Customer:</span> <strong>${escapeHtml(order.customerSnapshot?.name || '')}</strong> · ${escapeHtml(order.customerSnapshot?.phone || '')}</div>
      <div><span style="color:#5C6B61;">Total / payment:</span> <strong>${formatPKR(order.totalAmount)}</strong> · ${order.paymentStatus === 'paid' ? 'Paid' : 'Cash on Delivery'}</div>
      ${rider ? `<div><span style="color:#5C6B61;">Rider:</span> <strong>${escapeHtml(rider.name || '')}</strong>${rider.phone ? ` · ${escapeHtml(rider.phone)}` : ''}</div>` : ''}
    </div>
    ${note ? `<div style="background:#F6F8F4;border-radius:12px;padding:14px;margin-bottom:16px;font-size:14px;"><strong>Update:</strong> ${escapeHtml(note)}</div>` : ''}
    ${itemsTable(order)}
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivery address</h3>
    ${addressBlock(order)}
    ${directions ? `<p style="margin-top:20px;">${button('Open delivery pin', directions)}</p>` : ''}
    ${adminUrl ? `<p style="margin-top:12px;">${button('View order in admin', adminUrl)}</p>` : ''}`;
  return {
    subject: `Order ${order.orderNumber} ${label.toLowerCase()} - ${formatPKR(order.totalAmount)}`,
    html: layout({ title: `Order ${label}`, preheader: `Order ${order.orderNumber} is ${label}`, body, storeName }),
  };
}

function riderAssigned({ order, rider, storeName, adminUrl = '' }) {
  const r = rider || {};
  const directions = deliveryDirectionsUrl(order);
  const body = `
    <h2 style="margin:0 0 8px;color:#17301F;">You have been selected for a delivery</h2>
    <p style="margin:0 0 16px;color:#5C6B61;line-height:1.7;">Assalam-o-Alaikum ${escapeHtml(r.name || 'Rider')}, you are now the delivery rider for order <strong>${escapeHtml(order.orderNumber)}</strong>.</p>
    <div style="background:#E8F3EC;border-radius:12px;padding:14px;margin-bottom:16px;font-size:14px;line-height:1.8;">
      <div><span style="color:#5C6B61;">Order:</span> <strong>${escapeHtml(order.orderNumber)}</strong> · ${escapeHtml(STATUS_LABELS[order.status] || order.status)}</div>
      <div><span style="color:#5C6B61;">Customer:</span> <strong>${escapeHtml(order.shippingAddress?.fullName || order.customerSnapshot?.name || '')}</strong></div>
      <div><span style="color:#5C6B61;">Phone:</span> <strong>${escapeHtml(order.shippingAddress?.phone || order.customerSnapshot?.phone || '')}</strong></div>
      <div><span style="color:#5C6B61;">Collect (COD):</span> <strong style="color:#0E6B3B;">${formatPKR(order.totalAmount)}</strong></div>
    </div>
    <h3 style="margin:20px 0 8px;font-size:15px;">Delivery address</h3>
    ${addressBlock(order)}
    ${order.note ? `<p style="margin:14px 0 0;font-size:14px;"><strong>Customer note:</strong> ${escapeHtml(order.note)}</p>` : ''}
    ${directions ? `<p style="margin-top:20px;">${button('Open directions to customer', directions)}</p>` : ''}
    <p style="margin:20px 0 0;font-size:14px;color:#5C6B61;line-height:1.7;">Please contact the customer before arriving. In the rider dashboard, tap <strong>Start delivery</strong> when you leave and <strong>Mark delivered</strong> after handover.</p>
    ${adminUrl ? `<p style="margin-top:12px;">${button('View order in admin', adminUrl)}</p>` : ''}`;
  return {
    subject: `${storeName}: You are assigned to order ${order.orderNumber}`,
    html: layout({ title: 'New delivery assigned', preheader: `Order ${order.orderNumber} assigned to you`, body, storeName }),
  };
}

function welcomeEmail({ user, storeName }) {
  const body = `<h2 style="margin:0 0 8px;">Welcome to ${escapeHtml(storeName)}</h2>
    <p style="color:#5C6B61;line-height:1.7;">Hi ${escapeHtml(user.name || 'there')}, your account is ready. You can now order wholesale grocery essentials at bazaar-beating rates, delivered to your home.</p>
    <p style="margin-top:20px;">${button('Start shopping', process.env.CLIENT_URL || '#')}</p>`;
  return { subject: `Welcome to ${storeName}`, html: layout({ title: 'Welcome', preheader: `Welcome to ${storeName}`, body, storeName }) };
}

function passwordResetEmail({ user, resetUrl, storeName, minutes = 30 }) {
  const body = `<h2 style="margin:0 0 8px;">Reset your password</h2>
    <p style="color:#5C6B61;line-height:1.7;">We received a request to reset the password for ${escapeHtml(user.email)}. This link is valid for ${minutes} minutes.</p>
    <p style="margin:20px 0;">${button('Reset password', resetUrl)}</p>
    <p style="font-size:13px;color:#5C6B61;line-height:1.7;">If you didn't request this, you can ignore this email. Your password will not change.</p>`;
  return { subject: `${storeName}: Reset your password`, html: layout({ title: 'Reset password', preheader: 'Reset your password', body, storeName }) };
}

function testEmail({ storeName, to }) {
  const body = `<h2 style="margin:0 0 8px;">Test email successful</h2>
    <p style="color:#5C6B61;line-height:1.7;">This is a test email from ${escapeHtml(storeName)} to ${escapeHtml(to)}. Your SMTP settings are working.</p>`;
  return { subject: `${storeName}: Test email`, html: layout({ title: 'Test email', preheader: 'SMTP test', body, storeName }) };
}

module.exports = {
  orderPlacedCustomer,
  orderPlacedAdmin,
  statusUpdateCustomer,
  orderDeliveredCustomer,
  riderDeliveredAdmin,
  customerCancelledAdmin,
  orderStatusAdmin,
  riderAssigned,
  welcomeEmail,
  passwordResetEmail,
  testEmail,
  STATUS_LABELS,
};
