'use strict';

const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

exports.dashboard = asyncHandler(async (req, res) => {
  const range = Math.min(90, Math.max(7, parseInt(req.query.range, 10) || 30));
  const since = new Date();
  since.setDate(since.getDate() - (range - 1));
  since.setHours(0, 0, 0, 0);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const todayStart = startOfDay();

  const [incomeAgg, monthAgg, awaitingAgg, todayOrders, newOrders, customers, stockAlerts, latestOrders, statusAgg, lowStock, bestSellers, dailyAgg] = await Promise.all([
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$deliveryCharge' }, count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: 'delivered', deliveredAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$deliveryCharge' } } }]),
    Order.aggregate([{ $match: { status: { $in: ['confirmed', 'packed', 'out_for_delivery'] } } }, { $group: { _id: null, total: { $sum: '$deliveryCharge' }, count: { $sum: 1 } } }]),
    Order.countDocuments({ createdAt: { $gte: todayStart } }),
    Order.countDocuments({ status: 'placed' }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: true, $or: [{ stock: 0 }, { stock: { $lte: 10 } }] }),
    Order.find().sort({ createdAt: -1 }).limit(8).select('orderNumber customerSnapshot totalAmount deliveryCharge status paymentStatus createdAt').lean(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Product.find({ isActive: true, stock: { $lte: 10 } }).sort({ stock: 1, sold: -1 }).limit(8).select('name stock unit price marketPrice images slug').lean(),
    Product.find({ isActive: true }).sort({ sold: -1 }).limit(6).select('name sold stock unit price marketPrice images slug').lean(),
    Order.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          goodsValue: { $sum: '$itemsTotal' },
          deliveryIncome: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$deliveryCharge', 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const dayMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const daily = [];
  for (let i = range - 1; i >= 0; i -= 1) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const row = dayMap.get(key) || {};
    daily.push({ date: key, orders: row.orders || 0, goodsValue: row.goodsValue || 0, deliveryIncome: row.deliveryIncome || 0 });
  }

  const statusMap = {};
  for (const s of statusAgg) statusMap[s._id] = s.count;

  return success(res, {
    stats: {
      totalDeliveryIncome: incomeAgg[0]?.total || 0,
      deliveredOrders: incomeAgg[0]?.count || 0,
      monthDeliveryIncome: monthAgg[0]?.total || 0,
      awaitingDeliveryIncome: awaitingAgg[0]?.total || 0,
      awaitingDeliveryCount: awaitingAgg[0]?.count || 0,
      ordersToday: todayOrders,
      newOrders,
      customers,
      stockAlerts,
    },
    daily,
    latestOrders,
    statusMap,
    lowStock,
    bestSellers,
  });
});

exports.customers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const q = String(req.query.q || '').trim();
  const filter = { role: { $in: ['customer', 'admin', 'rider'] } };
  if (q) filter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }, { phone: { $regex: q, $options: 'i' } }];

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-password').lean(),
  ]);
  const ids = users.map((u) => u._id);
  const stats = await Order.aggregate([
    { $match: { customer: { $in: ids } } },
    { $group: { _id: '$customer', orders: { $sum: 1 }, deliveredValue: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$totalAmount', 0] } } } },
  ]);
  const sMap = new Map(stats.map((s) => [String(s._id), s]));
  const data = users.map((u) => {
    const s = sMap.get(String(u._id)) || {};
    return { ...u, id: String(u._id), orderCount: s.orders || 0, deliveredValue: s.deliveredValue || 0 };
  });
  return success(res, data, 'OK', 200, { page, limit, total, pages: Math.ceil(total / limit) || 1 });
});

exports.toggleBlock = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) throw AppError.badRequest('You cannot block your own account.');
  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound('User not found.');
  user.isBlocked = !user.isBlocked;
  await user.save();
  return success(res, user.toSafeObject(), user.isBlocked ? 'User blocked.' : 'User unblocked.');
});

exports.changeRole = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) throw AppError.badRequest('You cannot change your own role.');
  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound('User not found.');
  const role = String(req.body.role || '').trim();
  if (!['customer', 'admin', 'rider'].includes(role)) throw AppError.badRequest('Invalid role.');
  user.role = role;
  await user.save();
  return success(res, user.toSafeObject(), 'Role updated.');
});

exports.riders = asyncHandler(async (_req, res) => {
  const riders = await User.find({ role: 'rider' }).sort({ name: 1 }).select('-password').lean();
  return success(res, riders.map((r) => ({ ...r, id: String(r._id) })));
});

exports.createRider = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');
  if (!name || !email || !password) throw AppError.badRequest('Name, email and password are required.');
  if (password.length < 8) throw AppError.badRequest('Password must be at least 8 characters.');
  if (await User.exists({ email })) throw AppError.badRequest('An account with this email already exists.');
  const rider = await User.create({ name, email, phone, password, role: 'rider' });
  return success(res, rider.toSafeObject(), 'Rider account created.', 201);
});

exports.updateRider = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw AppError.badRequest('Invalid rider.');
  const rider = await User.findOne({ _id: req.params.id, role: 'rider' }).select('+password');
  if (!rider) throw AppError.notFound('Rider not found.');

  if (req.body.name !== undefined) {
    const name = String(req.body.name || '').trim();
    if (!name) throw AppError.badRequest('Rider name cannot be empty.');
    rider.name = name;
  }
  if (req.body.phone !== undefined) {
    // This is the WhatsApp number that receives new delivery details.
    rider.phone = String(req.body.phone || '').trim();
  }
  if (req.body.password) {
    const password = String(req.body.password);
    if (password.length < 8) throw AppError.badRequest('Password must be at least 8 characters.');
    rider.password = password;
  }

  await rider.save();
  return success(res, rider.toSafeObject(), 'Rider updated.');
});

exports.deleteRider = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) throw AppError.badRequest('You cannot remove your own account.');
  if (!mongoose.isValidObjectId(req.params.id)) throw AppError.badRequest('Invalid rider.');
  const rider = await User.findOne({ _id: req.params.id, role: 'rider' });
  if (!rider) throw AppError.notFound('Rider not found.');

  // Clear every assignment so no order points at a deleted account.
  const orders = await Order.find({ rider: rider._id }).select('status statusHistory');
  for (const order of orders) {
    order.rider = null;
    order.statusHistory.push({
      status: order.status,
      note: `Rider ${rider.name} was removed`,
      changedBy: req.user._id,
    });
    await order.save();
  }
  await rider.deleteOne();

  return success(res, { id: String(rider._id), unassignedOrders: orders.length }, 'Rider removed and assignments cleared.');
});
