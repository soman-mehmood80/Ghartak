'use strict';

const mongoose = require('mongoose');
const locationSchema = require('./locationSchema');

const ORDER_STATUSES = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    nameSnapshot: { type: String, required: true },
    slugSnapshot: { type: String, default: '' },
    unitSnapshot: { type: String, default: '' },
    imageSnapshot: { type: String, default: '' },
    categoryNameSnapshot: { type: String, default: '' },
    categoryImageSnapshot: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    marketPrice: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    lineSavings: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    // Latest live position shared by the assigned rider while out for delivery.
    riderLocation: { type: locationSchema, default: null },
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
    },
    items: { type: [orderItemSchema], required: true, validate: [(v) => v.length > 0, 'Order must contain items'] },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String, default: '' },
      area: { type: String, default: '' },
      city: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      location: { type: locationSchema, default: null },
    },
    deliveryZone: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      charge: { type: Number, default: 0, min: 0 },
    },
    deliveryArea: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      city: { type: String, default: '' },
      charge: { type: Number, default: 0, min: 0 },
      minOrder: { type: Number, default: 0, min: 0 },
    },
    deliveryCharge: { type: Number, required: true, min: 0, default: 0 },
    itemsTotal: { type: Number, required: true, min: 0 },
    totalSavings: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed', index: true },
    statusHistory: { type: [statusHistorySchema], default: [] },
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
    note: { type: String, default: '', maxlength: 1000 },
    adminNote: { type: String, default: '', maxlength: 1000 },
    cancelReason: { type: String, default: '' },
    stockRestored: { type: Boolean, default: false },
    placedAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date },
    packedAt: { type: Date },
    outForDeliveryAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
