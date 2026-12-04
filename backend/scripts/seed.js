'use strict';

require('dotenv').config();

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Settings = require('../models/Settings');

// No default products or categories. Add them in Admin after seeding.
const zones = [
  { name: 'Nearby Area', areas: 'Orangi Town, Karachi', charge: 100, isActive: true },
  { name: 'City Area', areas: 'Within Karachi city limits', charge: 150, isActive: true },
  { name: 'Outer Area', areas: 'Outside Karachi city limits', charge: 220, isActive: true },
];

// Service area is limited to the whole of Orangi Town, Karachi.
const deliveryAreas = [
  { name: 'Orangi Town', city: 'Karachi', zone: 'Nearby Area', charge: 0, minOrder: 0 },
];

async function upsertAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'muhammadsoman757@gmail.com').toLowerCase().trim();
  let existing = await User.findOne({ email }).select('+password');
  if (!existing && email !== 'admin@ghartak.pk') {
    const legacy = await User.findOne({ email: 'admin@ghartak.pk', role: 'admin' }).select('+password');
    if (legacy) {
      legacy.email = email;
      existing = legacy;
    }
  }
  if (existing) {
    existing.role = 'admin';
    existing.name = process.env.SEED_ADMIN_NAME || existing.name;
    await existing.save({ validateBeforeSave: false });
    return existing;
  }
  return User.create({
    name: process.env.SEED_ADMIN_NAME || 'Ghar Tak Admin',
    email,
    phone: '03000000000',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    role: 'admin',
  });
}

async function upsertRider() {
  const email = (process.env.SEED_RIDER_EMAIL || 'rider@ghartak.pk').toLowerCase().trim();
  let rider = await User.findOne({ email }).select('+password');
  if (rider) {
    rider.role = 'rider';
    rider.name = process.env.SEED_RIDER_NAME || rider.name;
    await rider.save({ validateBeforeSave: false });
    return rider;
  }
  return User.create({
    name: process.env.SEED_RIDER_NAME || 'Ghar Tak Rider',
    email,
    phone: process.env.SEED_RIDER_PHONE || '03000000001',
    password: process.env.SEED_RIDER_PASSWORD || 'Rider@12345',
    role: 'rider',
  });
}

async function seed() {
  await connectDB();

  const admin = await upsertAdmin();

  let settings = await Settings.findOne({ singleton: 'main' });
  if (!settings) settings = new Settings({ singleton: 'main' });

  // The default rider is seeded only once. If an admin removes it, later seed
  // runs must not bring it back.
  let rider = null;
  if (!settings.seedFlags?.defaultRiderSeeded) {
    rider = await upsertRider();
    settings.seedFlags = { defaultRiderSeeded: true };
  } else {
    const email = (process.env.SEED_RIDER_EMAIL || 'rider@ghartak.pk').toLowerCase().trim();
    rider = await User.findOne({ email, role: 'rider' }).select('name email role').lean();
  }

  settings.storeName = settings.storeName || 'Ghar Tak';
  settings.storeNameUrdu = settings.storeNameUrdu || 'گھر تک';
  settings.storePhone = settings.storePhone || process.env.STORE_PHONE || '+92-300-0000000';
  settings.storeWhatsApp = settings.storeWhatsApp || process.env.STORE_WHATSAPP || '923000000000';
  settings.storeEmail = settings.storeEmail || process.env.STORE_EMAIL || 'hello@ghartak.pk';
  settings.storeAddress = settings.storeAddress || 'Orangi Town, Karachi, Pakistan';
  settings.storeAddress = settings.storeAddress === 'Lahore, Pakistan' ? 'Orangi Town, Karachi, Pakistan' : settings.storeAddress;
  if (!settings.deliveryZones || settings.deliveryZones.length === 0) settings.deliveryZones = zones;
  if (!settings.deliveryAreas || settings.deliveryAreas.length === 0) {
    const zoneByName = new Map(settings.deliveryZones.map((z) => [z.name, z]));
    settings.deliveryAreas = deliveryAreas.map((a) => ({
      name: a.name,
      city: a.city,
      zoneId: String(zoneByName.get(a.zone)?._id || ''),
      charge: a.charge,
      minOrder: a.minOrder,
      isActive: true,
      notes: 'Whole Orangi Town, Karachi',
    }));
  }
  if (!settings.orderAlertEmails || settings.orderAlertEmails.length === 0) {
    settings.orderAlertEmails = [process.env.STORE_EMAIL || 'hello@ghartak.pk'];
  }
  await settings.save();

  console.log('');
  console.log('Ghar Tak seed complete');
  console.log('-----------------------------------');
  console.log(`Admin:    ${admin.email} / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@12345'}`);
  console.log(rider
    ? `Rider:    ${rider.email} / ${process.env.SEED_RIDER_PASSWORD || 'Rider@12345'}`
    : 'Rider:    not recreated (default rider was removed by admin)');
  console.log('Products: 0 (add in Admin > Products)');
  console.log('Categories: 0 (add in Admin > Categories)');
  console.log(`Delivery zones: ${settings.deliveryZones.length}`);
  console.log(`Delivery areas: ${settings.deliveryAreas.length}`);
  console.log('-----------------------------------');
  console.log('');

  await disconnectDB();
}

seed().catch((err) => {
  console.error('[seed] failed:', err);
  process.exitCode = 1;
});
