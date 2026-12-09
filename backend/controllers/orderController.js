'use strict';

const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Settings = require('../models/Settings');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success, created } = require('../utils/apiResponse');
const { makeOrderNumber } = require('../utils/orderNumber');
const { sanitizeLocation } = require('../utils/geo');
const { sendOrderPlaced, sendStatusUpdate, sendRiderDeliveredAdmin, sendRiderAssigned, sendCustomerCancelled } = require('../services/notificationService');

const STATUS_FLOW = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
const STATUS_TS = {
  confirmed: 'confirmedAt',
  packed: 'packedAt',
  out_for_delivery: 'outForDeliveryAt',
  delivered: 'deliveredAt',
  cancelled: 'cancelledAt',
};

function canTransition(from, to) {
  if (to === 'cancelled') return ['placed', 'confirmed'].includes(from);
  const fromIdx = STATUS_FLOW.indexOf(from);
  const toIdx = STATUS_FLOW.indexOf(to);
  return fromIdx !== -1 && toIdx === fromIdx + 1;
}

function sanitizeAddress(a = {}, area = null) {
  const address = {
    fullName: String(a.fullName || '').trim(),
    phone: String(a.phone || '').trim(),
    line1: String(a.line1 || '').trim(),
    line2: String(a.line2 || '').trim(),
    area: area ? String(area.name || '').trim() : String(a.area || '').trim(),
    city: area?.city ? String(area.city).trim() : String(a.city || '').trim(),
    postalCode: String(a.postalCode || '').trim(),
    location: sanitizeLocation(a.location),
  };
  for (const k of ['fullName', 'phone', 'line1']) {
    if (!address[k]) throw AppError.badRequest(`${k === 'fullName' ? 'Full name' : k === 'phone' ? 'Phone number' : 'Address line 1'} is required.`);
  }
  return address;
}

async function resolveDelivery(settings, deliveryZoneId, deliveryArea = null) {
  const zones = (settings.deliveryZones || []).filter((z) => z.isActive);
  if (zones.length > 0) {
    // A managed area can pin its own zone, so the client does not need to choose one.
    const zoneId = deliveryArea?.zoneId || deliveryZoneId;
    if (!zoneId) throw AppError.badRequest('Please select a delivery zone.');
    const zone = zones.find((z) => String(z._id) === String(zoneId));
    if (!zone) throw AppError.badRequest('Selected delivery zone is not available.');
    return { id: String(zone._id), name: zone.name, charge: Number(zone.charge || 0) };
  }
  return { id: '', name: 'Flat rate', charge: Number(settings.flatDeliveryCharge || 0) };
}

function resolveArea(settings, deliveryAreaId) {
  const areas = (settings.deliveryAreas || []).filter((a) => a.isActive);
  if (!areas.length) return null;
  if (!deliveryAreaId) throw AppError.badRequest('Please select a delivery area.');
  const area = areas.find((a) => String(a._id) === String(deliveryAreaId));
  if (!area) throw AppError.badRequest('Selected delivery area is not available in our delivery list.');
  return {
    id: String(area._id),
    name: String(area.name),
    city: String(area.city || ''),
    zoneId: String(area.zoneId || ''),
    charge: Number(area.charge || 0),
    minOrder: Number(area.minOrder || 0),
  };
}

function computeDeliveryCharge(settings, zone, itemsTotal, area = null) {
  const freeAbove = Number(settings.freeDeliveryAbove || 0);
  if (freeAbove > 0 && itemsTotal >= freeAbove) return 0;
  const base = area && Number(area.charge) > 0 ? Number(area.charge) : Number(zone.charge || 0);
  return base;
}

async function reserveStock(items) {
  const reserved = [];
  try {
    for (const item of items) {
      const res = await Product.updateOne(
        { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, sold: item.quantity } }
      );
      if (res.modifiedCount !== 1) {
        const p = await Product.findById(item.productId).select('name stock isActive').lean();
        if (!p || !p.isActive) throw AppError.badRequest(`${item.name || 'A product'} is no longer available.`);
        throw AppError.badRequest(`Insufficient stock for ${p.name}. Only ${p.stock} left.`);
      }
      reserved.push(item);
    }
  } catch (err) {
    // Roll back any reserved items.
    for (const r of reserved) {
      await Product.updateOne({ _id: r.productId }, { $inc: { stock: r.quantity, sold: -r.quantity } }).catch(() => {});
    }
    throw err;
  }
}

async function restoreStock(order) {
  if (order.stockRestored) return;
  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity, sold: -item.quantity } }).catch(() => {});
  }
  order.stockRestored = true;
}

exports.preview = asyncHandler(async (req, res) => {
  // Riders are delivery staff only; they cannot shop or place orders.
  if (req.user.role === 'rider') throw AppError.forbidden('Rider accounts cannot place orders. Use the rider dashboard to manage deliveries.');
  // Validates cart/pricing for checkout display without placing order.
  const result = await buildOrderQuote(req.user, req.body, { preview: true });
  return success(res, result);
});

async function buildOrderQuote(user, body, { preview = false } = {}) {
  const settings = await Settings.getSingleton();
  if (!settings.isStoreOpen) throw AppError.badRequest(settings.storeClosedMessage || 'Store is currently closed.');

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (!rawItems.length) throw AppError.badRequest('Your cart is empty.');

  // Merge duplicate product IDs.
  const qtyMap = new Map();
  for (const it of rawItems) {
    const pid = String(it.productId || it.product || '').trim();
    const qty = Math.max(1, Math.floor(Number(it.quantity || 0)));
    if (!mongoose.isValidObjectId(pid)) throw AppError.badRequest('Invalid product in cart.');
    qtyMap.set(pid, (qtyMap.get(pid) || 0) + qty);
  }

  const ids = [...qtyMap.keys()];
  const products = await Product.find({ _id: { $in: ids } }).populate('category', 'name image').lean();
  const pMap = new Map(products.map((p) => [String(p._id), p]));

  const items = [];
  for (const pid of ids) {
    const p = pMap.get(pid);
    const requestedQty = qtyMap.get(pid);
    if (!p || !p.isActive) throw AppError.badRequest(`A product in your cart is no longer available.`);
    if (requestedQty < p.minQty) throw AppError.badRequest(`Minimum quantity for ${p.name} is ${p.minQty}.`);
    if (requestedQty > p.maxQty) throw AppError.badRequest(`Maximum quantity for ${p.name} is ${p.maxQty}.`);
    if (p.stock < requestedQty) throw AppError.badRequest(`Insufficient stock for ${p.name}. Only ${p.stock} left.`);

    const marketPrice = Number(p.marketPrice || 0);
    const unitPrice = Number(p.price || 0);
    const lineTotal = unitPrice * requestedQty;
    const lineSavings = Math.max(0, (marketPrice - unitPrice) * requestedQty);
    items.push({
      productId: p._id,
      product: p._id,
      nameSnapshot: p.name,
      slugSnapshot: p.slug,
      unitSnapshot: p.unit || '',
      imageSnapshot: p.images?.[0]?.url || '',
      categoryNameSnapshot: p.category?.name || '',
      categoryImageSnapshot: p.category?.image?.url || '',
      quantity: requestedQty,
      marketPrice,
      unitPrice,
      lineTotal,
      lineSavings,
      name: p.name,
    });
  }

  const itemsTotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const totalSavings = items.reduce((s, i) => s + i.lineSavings, 0);

  const area = resolveArea(settings, body.deliveryAreaId);
  const zone = await resolveDelivery(settings, body.deliveryZoneId, area);
  const globalMin = Number(settings.minimumOrderAmount || 0);
  const areaMin = Number(area?.minOrder || 0);
  const minOrder = Math.max(globalMin, areaMin);
  if (itemsTotal < minOrder) {
    const scope = areaMin > globalMin && area ? ` for ${area.name}` : '';
    throw AppError.badRequest(`Minimum order amount${scope} is Rs ${minOrder.toLocaleString('en-PK')}. Add more items to continue.`);
  }

  const deliveryCharge = computeDeliveryCharge(settings, zone, itemsTotal, area);
  const totalAmount = itemsTotal + deliveryCharge;

  return {
    items: items.map(({ name, ...rest }) => rest),
    deliveryZone: { ...zone, charge: deliveryCharge, baseCharge: zone.charge },
    deliveryArea: area ? { id: area.id, name: area.name, city: area.city, charge: area.charge, minOrder: area.minOrder } : null,
    itemsTotal,
    totalSavings,
    deliveryCharge,
    totalAmount,
    minimumOrderAmount: minOrder,
    freeDeliveryAbove: Number(settings.freeDeliveryAbove || 0),
  };
}

exports.create = asyncHandler(async (req, res) => {
  // Riders are delivery staff only; they cannot shop or place orders.
  if (req.user.role === 'rider') throw AppError.forbidden('Rider accounts cannot place orders. Use the rider dashboard to manage deliveries.');
  const quote = await buildOrderQuote(req.user, req.body);
  const shippingAddress = sanitizeAddress(req.body.shippingAddress, quote.deliveryArea);
  const note = String(req.body.note || '').trim().slice(0, 1000);
  const paymentMethod = 'cod';
  if (req.body.paymentMethod && req.body.paymentMethod !== 'cod') {
    throw AppError.badRequest('Only Cash on Delivery is available right now.');
  }

  await reserveStock(quote.items);

  let order;
  try {
    // Ensure unique order number (retry on rare collision).
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const orderNumber = makeOrderNumber();
      try {
        order = await Order.create({
          orderNumber,
          customer: req.user._id,
          customerSnapshot: { name: req.user.name, email: req.user.email, phone: req.user.phone || shippingAddress.phone || '' },
          items: quote.items,
          shippingAddress,
          deliveryZone: quote.deliveryZone,
          deliveryArea: quote.deliveryArea || { id: '', name: '', city: '', charge: 0, minOrder: 0 },
          deliveryCharge: quote.deliveryCharge,
          itemsTotal: quote.itemsTotal,
          totalSavings: quote.totalSavings,
          totalAmount: quote.totalAmount,
          status: 'placed',
          statusHistory: [{ status: 'placed', note: 'Order placed by customer', changedBy: req.user._id }],
          paymentMethod,
          paymentStatus: 'pending',
          note,
          placedAt: new Date(),
        });
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern?.orderNumber && attempt < 4) continue;
        throw err;
      }
    }
  } catch (err) {
    // Roll back stock if order creation failed.
    for (const item of quote.items) {
      await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity, sold: -item.quantity } }).catch(() => {});
    }
    throw err;
  }

  // Save address to profile if requested, and always remember the latest pin so
  // the next order can prefill the customer's location automatically.
  if (req.body.saveAddress || shippingAddress.location) {
    if (req.body.saveAddress) {
      req.user.address = {
        label: 'Home',
        fullName: shippingAddress.fullName,
        phone: shippingAddress.phone,
        line1: shippingAddress.line1,
        line2: shippingAddress.line2,
        area: shippingAddress.area,
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode,
        deliveryNote: note,
        location: shippingAddress.location,
      };
    }
    if (shippingAddress.location) req.user.location = shippingAddress.location;
    if (!req.user.phone) req.user.phone = shippingAddress.phone;
    await req.user.save({ validateBeforeSave: false }).catch(() => {});
  }

  // Await notifications so Vercel/serverless does not freeze before SMTP finishes.
  await sendOrderPlaced(order).catch((e) => console.error('[notify] order placed failed', e.message));
  return created(res, order, 'Order placed successfully.');
});

exports.myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 }).lean();
  return success(res, orders);
});

exports.getById = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.customer = req.user._id;
  const riderFields = req.user.role === 'admin' ? 'name phone email' : 'name phone';
  const order = await Order.findOne(filter)
    .populate('statusHistory.changedBy', 'name role')
    .populate('rider', riderFields)
    .lean();
  if (!order) throw AppError.notFound('Order not found.');
  return success(res, order);
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw AppError.notFound('Order not found.');
  if (!['placed', 'confirmed'].includes(order.status)) {
    throw AppError.badRequest('This order can no longer be cancelled. Please contact support.');
  }
  const reason = String(req.body.reason || 'Cancelled by customer').trim().slice(0, 300);
  order.status = 'cancelled';
  order.cancelReason = reason;
  order.cancelledAt = new Date();
  order.riderLocation = null;
  order.statusHistory.push({ status: 'cancelled', note: reason, changedBy: req.user._id });
  await restoreStock(order);
  await order.save();
  await Promise.allSettled([
    sendCustomerCancelled(order),
    sendStatusUpdate(order, 'cancelled', reason, { admin: false }),
  ]);
  return success(res, order, 'Order cancelled.');
});

// Admin
exports.adminList = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const status = String(req.query.status || '').trim();
  const q = String(req.query.q || req.query.search || '').trim();

  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (q) {
    filter.$or = [
      { orderNumber: { $regex: q, $options: 'i' } },
      { 'customerSnapshot.name': { $regex: q, $options: 'i' } },
      { 'customerSnapshot.email': { $regex: q, $options: 'i' } },
      { 'customerSnapshot.phone': { $regex: q, $options: 'i' } },
    ];
  }

  const [total, orders, countsAgg] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const counts = { all: 0 };
  for (const c of countsAgg) { counts[c._id] = c.count; counts.all += c.count; }
  return success(res, orders, 'OK', 200, { page, limit, total, pages: Math.ceil(total / limit) || 1, counts });
});

exports.adminUpdateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw AppError.notFound('Order not found.');
  const nextStatus = String(req.body.status || '').trim();
  const note = String(req.body.note || '').trim().slice(0, 500);
  const notifyCustomer = req.body.notifyCustomer !== false && req.body.notifyCustomer !== 'false';

  if (!nextStatus) throw AppError.badRequest('Status is required.');
  if (nextStatus === order.status) return success(res, order, 'Status unchanged.');
  if (!canTransition(order.status, nextStatus)) {
    throw AppError.badRequest(`Cannot change status from ${order.status} to ${nextStatus}.`);
  }

  order.status = nextStatus;
  if (STATUS_TS[nextStatus]) order[STATUS_TS[nextStatus]] = new Date();
  if (nextStatus === 'cancelled') {
    order.cancelReason = note || 'Cancelled by admin';
    order.riderLocation = null;
    await restoreStock(order);
  }
  if (nextStatus === 'delivered') {
    order.paymentStatus = 'paid';
  }
  if (req.body.adminNote !== undefined) order.adminNote = String(req.body.adminNote).slice(0, 1000);

  order.statusHistory.push({ status: nextStatus, note, changedBy: req.user._id });
  await order.save();

  // The admin alert list always hears about status changes; the customer email is optional.
  await sendStatusUpdate(order, nextStatus, note, { customer: notifyCustomer, admin: true }).catch((e) => {
    console.error('[notify] admin status update failed', e.message);
  });
  return success(res, order, `Order marked as ${nextStatus.replace(/_/g, ' ')}.`);
});

exports.adminMarkPaid = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw AppError.notFound('Order not found.');
  if (order.paymentStatus === 'paid') return success(res, order, 'Order already marked as paid.');
  order.paymentStatus = 'paid';
  order.statusHistory.push({ status: order.status, note: 'Cash received / marked paid', changedBy: req.user._id });
  await order.save();
  return success(res, order, 'Order marked as paid.');
});

exports.adminAssignRider = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw AppError.notFound('Order not found.');
  if (['delivered', 'cancelled'].includes(order.status)) throw AppError.badRequest('Cannot assign a rider to a completed order.');

  const riderId = String(req.body.riderId || '').trim();
  let rider = null;
  if (riderId) {
    if (!mongoose.isValidObjectId(riderId)) throw AppError.badRequest('Invalid rider.');
    rider = await User.findOne({ _id: riderId, role: 'rider' }).select('name email phone');
    if (!rider) throw AppError.badRequest('Rider not found.');
  }
  const previous = order.rider ? String(order.rider) : '';
  if (previous === riderId) return success(res, order, 'Rider assignment unchanged.');

  order.rider = rider ? rider._id : null;
  order.riderLocation = null;
  order.statusHistory.push({ status: order.status, note: rider ? `Rider assigned: ${rider.name}` : 'Rider unassigned', changedBy: req.user._id });
  await order.save();

  // Notify the selected rider so they know a new order is waiting for them.
  if (rider) {
    await sendRiderAssigned(order, rider).catch((e) => {
      console.error('[notify] rider assignment email failed', e.message);
    });
  }

  return success(res, order, rider ? `Rider ${rider.name} assigned.` : 'Rider unassigned.');
});

exports.riderOrders = asyncHandler(async (req, res) => {
  if (req.user.role !== 'rider') throw AppError.forbidden('Rider access only.');
  const orders = await Order.find({ rider: req.user._id }).sort({ createdAt: -1 }).lean();
  return success(res, orders);
});

exports.riderUpdateStatus = asyncHandler(async (req, res) => {
  if (req.user.role !== 'rider') throw AppError.forbidden('Rider access only.');
  const order = await Order.findOne({ _id: req.params.id, rider: req.user._id });
  if (!order) throw AppError.notFound('Assigned order not found.');
  const nextStatus = String(req.body.status || '').trim();
  if (!['out_for_delivery', 'delivered'].includes(nextStatus)) throw AppError.badRequest('Riders can only mark orders out for delivery or delivered.');
  if (nextStatus === order.status) return success(res, order, 'Status unchanged.');
  if (!canTransition(order.status, nextStatus)) throw AppError.badRequest(`Cannot change status from ${order.status} to ${nextStatus}.`);

  const note = String(req.body.note || '').trim().slice(0, 500);
  order.status = nextStatus;
  if (STATUS_TS[nextStatus]) order[STATUS_TS[nextStatus]] = new Date();
  if (nextStatus === 'delivered') order.paymentStatus = 'paid';
  order.statusHistory.push({ status: nextStatus, note: note || `Updated by rider ${req.user.name}`, changedBy: req.user._id });
  await order.save();

  // Out-for-delivery goes to both customer and admin. Delivered uses the richer
  // rider-delivered admin email below, so avoid sending the generic admin one twice.
  await sendStatusUpdate(order, nextStatus, note, { admin: nextStatus !== 'delivered' }).catch((e) => {
    console.error('[notify] rider status update failed', e.message);
  });
  if (nextStatus === 'delivered') {
    await sendRiderDeliveredAdmin(order, req.user).catch((e) => console.error('[notify] rider delivered admin email failed', e.message));
  }
  return success(res, order, `Order marked as ${nextStatus.replace(/_/g, ' ')}.`);
});

exports.riderUpdateLocation = asyncHandler(async (req, res) => {
  if (req.user.role !== 'rider') throw AppError.forbidden('Rider access only.');
  const order = await Order.findOne({ _id: req.params.id, rider: req.user._id }).select('status riderLocation orderNumber');
  if (!order) throw AppError.notFound('Assigned order not found.');
  if (order.status !== 'out_for_delivery') {
    throw AppError.badRequest('Live location can only be shared while the order is out for delivery.');
  }

  const location = sanitizeLocation(req.body.location || req.body);
  if (!location) throw AppError.badRequest('A valid location is required.');

  order.riderLocation = location;
  await order.save({ validateBeforeSave: false });
  return success(res, { orderId: order._id, riderLocation: order.riderLocation }, 'Live location updated.');
});
