'use strict';

const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success, created } = require('../utils/apiResponse');
const { uploadMany, deleteMany } = require('../services/cloudinaryService');
const slugify = require('../utils/slugify');

function parseBool(v, fallback = undefined) {
  if (v === undefined) return fallback;
  if (typeof v === 'boolean') return v;
  const s = String(v).toLowerCase();
  if (['true', '1', 'yes'].includes(s)) return true;
  if (['false', '0', 'no'].includes(s)) return false;
  return fallback;
}

function toNum(v, fallback = undefined) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseTags(raw) {
  if (Array.isArray(raw)) return raw.map((t) => String(t).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(',').map((t) => t.trim()).filter(Boolean);
  return [];
}

function shapeProduct(p) {
  const obj = p.toObject ? p.toObject() : p;
  const marketPrice = Number(obj.marketPrice || 0);
  const price = Number(obj.price || 0);
  return {
    ...obj,
    savings: Math.max(0, marketPrice - price),
    savingsPercent: marketPrice > 0 ? Math.round(((marketPrice - price) / marketPrice) * 100) : 0,
  };
}

async function ensureCategory(categoryId) {
  if (!mongoose.isValidObjectId(categoryId)) throw AppError.badRequest('Invalid category.');
  const category = await Category.findById(categoryId);
  if (!category) throw AppError.badRequest('Category not found.');
  return category;
}

exports.listPublic = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();
  const minPrice = toNum(req.query.minPrice);
  const maxPrice = toNum(req.query.maxPrice);
  const inStock = parseBool(req.query.inStock, false);
  const featured = parseBool(req.query.featured, false);
  const sort = String(req.query.sort || 'most-ordered');

  const filter = { isActive: true };
  if (category && mongoose.isValidObjectId(category)) filter.category = category;
  if (featured) filter.isFeatured = true;
  if (inStock) filter.stock = { $gt: 0 };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { brand: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }

  const sortMap = {
    'most-ordered': { sold: -1, createdAt: -1 },
    newest: { createdAt: -1 },
    'price-low': { price: 1 },
    'price-high': { price: -1 },
    name: { name: 1 },
  };
  const sortBy = sortMap[sort] || sortMap['most-ordered'];

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).populate('category', 'name slug icon image').sort(sortBy).skip((page - 1) * limit).limit(limit).lean(),
  ]);

  const data = products.map((p) => shapeProduct(p));
  return success(res, data, 'OK', 200, { page, limit, total, pages: Math.ceil(total / limit) || 1 });
});

exports.getPublicBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  let product = null;
  if (mongoose.isValidObjectId(slug)) {
    product = await Product.findOne({ _id: slug, isActive: true }).populate('category', 'name slug icon image').lean();
  }
  if (!product) {
    product = await Product.findOne({ slug: String(slug).toLowerCase(), isActive: true }).populate('category', 'name slug icon image').lean();
  }
  if (!product) throw AppError.notFound('Product not found.');

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category?._id || product.category,
    isActive: true,
  }).populate('category', 'name slug icon image').sort({ sold: -1 }).limit(8).lean();

  return success(res, { ...shapeProduct(product), related: related.map(shapeProduct) });
});

exports.latestPrices = asyncHandler(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').map((s) => s.trim()).filter((id) => mongoose.isValidObjectId(id));
  if (!ids.length) return success(res, []);
  const products = await Product.find({ _id: { $in: ids } }).select('name slug price marketPrice stock isActive minQty maxQty unit images category').populate('category', 'name image icon').lean();
  return success(res, products.map(shapeProduct));
});

exports.listAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();
  const status = String(req.query.status || '').trim();

  const filter = {};
  if (category && mongoose.isValidObjectId(category)) filter.category = category;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).populate('category', 'name slug icon image').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);
  return success(res, products.map(shapeProduct), 'OK', 200, { page, limit, total, pages: Math.ceil(total / limit) || 1 });
});

exports.create = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) throw AppError.badRequest('Product name is required.');
  await ensureCategory(req.body.category);

  const marketPrice = toNum(req.body.marketPrice, 0);
  const price = toNum(req.body.price, 0);
  if (marketPrice < 0 || price < 0) throw AppError.badRequest('Prices cannot be negative.');
  if (price > marketPrice) throw AppError.badRequest('Wholesale price cannot be higher than bazaar price.');

  let slug = slugify(name);
  if (await Product.findOne({ slug })) slug = `${slug}-${Date.now().toString().slice(-5)}`;

  const files = req.files || [];
  const images = await uploadMany(files, 'ghartak/products');

  const product = await Product.create({
    name,
    slug,
    description: String(req.body.description || '').trim(),
    category: req.body.category,
    brand: String(req.body.brand || '').trim(),
    unit: String(req.body.unit || '').trim(),
    marketPrice,
    price,
    stock: Math.max(0, Math.floor(toNum(req.body.stock, 0))),
    minQty: Math.max(1, Math.floor(toNum(req.body.minQty, 1))),
    maxQty: Math.max(1, Math.floor(toNum(req.body.maxQty, 50))),
    isFeatured: parseBool(req.body.isFeatured, false),
    isActive: parseBool(req.body.isActive, true),
    tags: parseTags(req.body.tags),
    images,
  });
  return created(res, shapeProduct(product), 'Product created.');
});

exports.update = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw AppError.notFound('Product not found.');

  if (req.body.category) await ensureCategory(req.body.category);
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw AppError.badRequest('Product name is required.');
    let slug = slugify(name);
    const exists = await Product.findOne({ slug, _id: { $ne: product._id } });
    if (exists) slug = `${slug}-${Date.now().toString().slice(-5)}`;
    product.name = name;
    product.slug = slug;
  }

  const assign = ['description', 'brand', 'unit'];
  for (const k of assign) if (req.body[k] !== undefined) product[k] = String(req.body[k]).trim();
  if (req.body.category !== undefined) product.category = req.body.category;
  if (req.body.marketPrice !== undefined) product.marketPrice = Math.max(0, toNum(req.body.marketPrice, product.marketPrice));
  if (req.body.price !== undefined) product.price = Math.max(0, toNum(req.body.price, product.price));
  if (product.price > product.marketPrice) throw AppError.badRequest('Wholesale price cannot be higher than bazaar price.');
  if (req.body.stock !== undefined) product.stock = Math.max(0, Math.floor(toNum(req.body.stock, product.stock)));
  if (req.body.minQty !== undefined) product.minQty = Math.max(1, Math.floor(toNum(req.body.minQty, product.minQty)));
  if (req.body.maxQty !== undefined) product.maxQty = Math.max(product.minQty, Math.floor(toNum(req.body.maxQty, product.maxQty)));
  if (req.body.isFeatured !== undefined) product.isFeatured = parseBool(req.body.isFeatured, product.isFeatured);
  if (req.body.isActive !== undefined) product.isActive = parseBool(req.body.isActive, product.isActive);
  if (req.body.tags !== undefined) product.tags = parseTags(req.body.tags);

  // Image management: keepImages is a JSON array of publicIds/urls to retain.
  let keepImages = product.images;
  if (req.body.keepImages !== undefined) {
    try {
      const parsed = typeof req.body.keepImages === 'string' ? JSON.parse(req.body.keepImages) : req.body.keepImages;
      const keepSet = new Set((Array.isArray(parsed) ? parsed : []).map((img) => (typeof img === 'string' ? img : img.publicId || img.url)));
      const removeIds = product.images.filter((img) => !keepSet.has(img.publicId) && !keepSet.has(img.url)).map((img) => img.publicId);
      keepImages = product.images.filter((img) => keepSet.has(img.publicId) || keepSet.has(img.url));
      if (removeIds.length) await deleteMany(removeIds);
    } catch {
      throw AppError.badRequest('Invalid keepImages format.');
    }
  }

  const newFiles = req.files || [];
  const newImages = await uploadMany(newFiles, 'ghartak/products');
  product.images = [...keepImages, ...newImages].slice(0, 6);

  await product.save();
  return success(res, shapeProduct(product), 'Product updated.');
});

exports.remove = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw AppError.notFound('Product not found.');
  await deleteMany(product.images.map((i) => i.publicId));
  await product.deleteOne();
  return success(res, null, 'Product deleted.');
});

exports.quickUpdate = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw AppError.notFound('Product not found.');
  if (req.body.stock !== undefined) product.stock = Math.max(0, Math.floor(toNum(req.body.stock, product.stock)));
  if (req.body.isActive !== undefined) product.isActive = parseBool(req.body.isActive, product.isActive);
  if (req.body.isFeatured !== undefined) product.isFeatured = parseBool(req.body.isFeatured, product.isFeatured);
  // "Aaj ka Rate" editing: admins can update today's bazaar and wholesale prices
  // directly from the rate board without opening the full product form.
  if (req.body.marketPrice !== undefined) product.marketPrice = toNum(req.body.marketPrice, product.marketPrice);
  if (req.body.price !== undefined) product.price = toNum(req.body.price, product.price);
  if (product.marketPrice < 0 || product.price < 0) throw AppError.badRequest('Prices cannot be negative.');
  if (product.price > product.marketPrice) throw AppError.badRequest('Wholesale price cannot be higher than bazaar price.');
  await product.save();
  return success(res, shapeProduct(product), 'Product updated.');
});
