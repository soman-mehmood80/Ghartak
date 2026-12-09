'use strict';

// Plain-text WhatsApp messages for order events. Kept short so they read well
// in the WhatsApp notification preview.

const STATUS_LABELS = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function money(value) {
  return `Rs ${Math.max(0, Math.round(Number(value) || 0)).toLocaleString('en-PK')}`;
}

function when(date = new Date()) {
  return new Date(date).toLocaleString('en-PK', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function clientUrl(path = '') {
  const base = String(process.env.CLIENT_URL || '').replace(/\/$/, '');
  return base ? `${base}${path}` : '';
}

function adminOrderUrl(order) {
  return clientUrl(`/admin/orders/${order._id}`);
}

function riderAppUrl() {
  return clientUrl('/rider');
}

function addressLine(order) {
  const a = order.shippingAddress || {};
  return [a.line1, a.line2, a.area, a.city].filter(Boolean).join(', ');
}

function itemCount(order) {
  return (order.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function customerName(order) {
  return order.shippingAddress?.fullName || order.customerSnapshot?.name || 'Customer';
}

function customerPhone(order) {
  return order.shippingAddress?.phone || order.customerSnapshot?.phone || '';
}

function mapsPin(location) {
  if (location?.lat == null || location?.lng == null) return '';
  return `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`;
}

function lastNote(note) {
  const text = String(note || '').trim();
  return text ? `\n📝 ${text}` : '';
}

function storeName() {
  return process.env.STORE_NAME || 'Ghar Tak';
}

function adminNewOrder(order) {
  const pin = mapsPin(order.shippingAddress?.location);
  return [
    `🛒 New order ${order.orderNumber}`,
    `👤 ${customerName(order)}${customerPhone(order) ? ` — ${customerPhone(order)}` : ''}`,
    `📍 ${addressLine(order) || 'No address'}`,
    `📦 ${itemCount(order)} item(s) · Delivery ${money(order.deliveryCharge)}`,
    `💰 Collect ${money(order.totalAmount)} (Cash on Delivery)`,
    `🕒 ${when(order.placedAt || order.createdAt)}`,
    lastNote(order.note),
    pin ? `🗺️ Pin: ${pin}` : '',
    adminOrderUrl(order) ? `👉 ${adminOrderUrl(order)}` : '',
  ].filter(Boolean).join('\n');
}

function adminStatus(order, status, note = '') {
  const label = STATUS_LABELS[status] || status;
  const icon = status === 'cancelled' ? '❌' : status === 'delivered' ? '✅' : '📦';
  return [
    `${icon} ${order.orderNumber} → ${label}`,
    `👤 ${customerName(order)}${customerPhone(order) ? ` — ${customerPhone(order)}` : ''}`,
    `💰 ${money(order.totalAmount)}`,
    lastNote(note),
    adminOrderUrl(order) ? `👉 ${adminOrderUrl(order)}` : '',
  ].filter(Boolean).join('\n');
}

function adminCancelled(order) {
  return [
    `❌ Customer cancelled ${order.orderNumber}`,
    `👤 ${customerName(order)}${customerPhone(order) ? ` — ${customerPhone(order)}` : ''}`,
    `💰 ${money(order.totalAmount)}`,
    order.cancelReason ? `📝 ${order.cancelReason}` : '',
    adminOrderUrl(order) ? `👉 ${adminOrderUrl(order)}` : '',
  ].filter(Boolean).join('\n');
}

function riderAssigned(order, rider) {
  const pin = mapsPin(order.shippingAddress?.location);
  return [
    `🚚 New delivery assigned to you, ${rider?.name || 'rider'}`,
    `Order: ${order.orderNumber}`,
    `👤 ${customerName(order)}${customerPhone(order) ? ` — ${customerPhone(order)}` : ''}`,
    `📍 ${addressLine(order) || 'No address'}`,
    `📦 ${itemCount(order)} item(s)`,
    `💰 Collect ${money(order.totalAmount)} (Cash on Delivery)`,
    lastNote(order.note),
    pin ? `🗺️ Pin: ${pin}` : '',
    riderAppUrl() ? `👉 Open rider app: ${riderAppUrl()}` : '',
  ].filter(Boolean).join('\n');
}

function riderDeliveredAdmin(order, rider) {
  return [
    `✅ ${order.orderNumber} delivered`,
    `🛵 Rider: ${rider?.name || 'Rider'}${rider?.phone ? ` (${rider.phone})` : ''}`,
    `👤 ${customerName(order)}`,
    `💰 Cash collected: ${money(order.totalAmount)}`,
    adminOrderUrl(order) ? `👉 ${adminOrderUrl(order)}` : '',
  ].filter(Boolean).join('\n');
}

function customerStatus(order, status, note = '') {
  const track = clientUrl(`/orders/${order._id}`);
  const head = (() => {
    if (status === 'delivered') return `✅ Your ${storeName()} order ${order.orderNumber} has been delivered.`;
    if (status === 'out_for_delivery') return `🛵 Your ${storeName()} order ${order.orderNumber} is out for delivery.`;
    if (status === 'cancelled') return `❌ Your ${storeName()} order ${order.orderNumber} was cancelled.`;
    return `📦 Your ${storeName()} order ${order.orderNumber} is now ${(STATUS_LABELS[status] || status).toLowerCase()}.`;
  })();
  const lines = [head];
  if (status === 'delivered') {
    lines.push(`💰 Total paid on delivery: ${money(order.totalAmount)}`);
    lines.push('Thank you for shopping with us! 🙏');
  } else if (status === 'out_for_delivery') {
    lines.push(`💰 Please keep ${money(order.totalAmount)} ready (Cash on Delivery).`);
    lines.push('Our rider will reach you soon.');
  } else if (note) {
    lines.push(`📝 ${note}`);
  }
  if (track) lines.push(`🔗 Track: ${track}`);
  return lines.filter(Boolean).join('\n');
}

function testMessage(name) {
  return `✅ ${storeName()} WhatsApp alerts are working.\nHello ${name || 'Admin'}, you will now receive order updates on this number.`;
}

module.exports = {
  adminNewOrder,
  adminStatus,
  adminCancelled,
  riderAssigned,
  riderDeliveredAdmin,
  customerStatus,
  testMessage,
};
