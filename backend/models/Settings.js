'use strict';

const mongoose = require('mongoose');

const deliveryZoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    areas: { type: String, trim: true, default: '' },
    charge: { type: Number, required: true, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const deliveryAreaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, trim: true, default: '' },
    zoneId: { type: String, trim: true, default: '' },
    charge: { type: Number, min: 0, default: 0 }, // 0 = use the selected zone charge
    minOrder: { type: Number, min: 0, default: 0 }, // 0 = use the global minimum only
    isActive: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const themeSchema = new mongoose.Schema(
  {
    primary: { type: String, default: '#0E6B3B' },
    primaryDark: { type: String, default: '#08381F' },
    accent: { type: String, default: '#F2B705' },
    accentDark: { type: String, default: '#B88900' },
    danger: { type: String, default: '#D7392B' },
    ink: { type: String, default: '#17301F' },
    muted: { type: String, default: '#5C6B61' },
    canvas: { type: String, default: '#F6F8F4' },
    line: { type: String, default: '#E5ECD9' },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    singleton: { type: String, default: 'main', unique: true, immutable: true },
    storeName: { type: String, default: 'Ghar Tak' },
    storeNameUrdu: { type: String, default: 'گھر تک' },
    storePhone: { type: String, default: '' },
    storeWhatsApp: { type: String, default: '' },
    storeEmail: { type: String, default: '' },
    storeAddress: { type: String, default: '' },
    deliveryTimeText: { type: String, default: 'Same day in nearby areas, next day otherwise' },
    isStoreOpen: { type: Boolean, default: true },
    storeClosedMessage: { type: String, default: 'We are currently closed. Please check back soon.' },
    minimumOrderAmount: { type: Number, default: 0, min: 0 },
    flatDeliveryCharge: { type: Number, default: 150, min: 0 },
    freeDeliveryAbove: { type: Number, default: 0, min: 0 }, // 0 = off
    deliveryZones: { type: [deliveryZoneSchema], default: [] },
    deliveryAreas: { type: [deliveryAreaSchema], default: [] },
    orderAlertEmails: { type: [String], default: [] },
    // WhatsApp numbers that receive admin order alerts (e.g. ["03148462530"]).
    whatsappAlertNumbers: { type: [String], default: [] },
    whatsappNotifications: { type: Boolean, default: true },
    theme: { type: themeSchema, default: () => ({}) },
    seedFlags: {
      defaultRiderSeeded: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

settingsSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne({ singleton: 'main' });
  if (!doc) doc = await this.create({ singleton: 'main' });
  return doc;
};

module.exports = mongoose.model('Settings', settingsSchema);
