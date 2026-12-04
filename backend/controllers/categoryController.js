'use strict';

const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success, created } = require('../utils/apiResponse');
const { uploadBuffer, deleteMany } = require('../services/cloudinaryService');
const slugify = require('../utils/slugify');

exports.listPublic = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  return success(res, categories);
});

exports.listAdmin = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const data = categories.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 }));
  return success(res, data);
});

exports.create = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) throw AppError.badRequest('Category name is required.');
  const slug = slugify(name);
  const exists = await Category.findOne({ slug });
  if (exists) throw AppError.conflict('A category with this name already exists.');

  let image = { url: '', publicId: '' };
  if (req.file) image = await uploadBuffer(req.file.buffer, 'ghartak/categories');

  const category = await Category.create({
    name,
    slug,
    description: String(req.body.description || '').trim(),
    icon: String(req.body.icon || '').trim(),
    sortOrder: Number(req.body.sortOrder || 0),
    isActive: req.body.isActive !== 'false' && req.body.isActive !== false,
    image,
  });
  return created(res, category, 'Category created.');
});

exports.update = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw AppError.notFound('Category not found.');

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw AppError.badRequest('Category name is required.');
    const slug = slugify(name);
    const exists = await Category.findOne({ slug, _id: { $ne: category._id } });
    if (exists) throw AppError.conflict('Another category with this name exists.');
    category.name = name;
    category.slug = slug;
  }
  if (req.body.description !== undefined) category.description = String(req.body.description).trim();
  if (req.body.icon !== undefined) category.icon = String(req.body.icon).trim();
  if (req.body.sortOrder !== undefined) category.sortOrder = Number(req.body.sortOrder || 0);
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;

  if (req.body.removeImage === 'true' || req.body.removeImage === true) {
    if (category.image?.publicId) await deleteMany([category.image.publicId]);
    category.image = { url: '', publicId: '' };
  }
  if (req.file) {
    const oldId = category.image?.publicId;
    category.image = await uploadBuffer(req.file.buffer, 'ghartak/categories');
    if (oldId) await deleteMany([oldId]);
  }

  await category.save();
  return success(res, category, 'Category updated.');
});

exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw AppError.notFound('Category not found.');
  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    throw AppError.badRequest(`Cannot delete category while ${productCount} product(s) exist in it. Move or delete products first.`, 'CATEGORY_HAS_PRODUCTS');
  }
  if (category.image?.publicId) await deleteMany([category.image.publicId]);
  await category.deleteOne();
  return success(res, null, 'Category deleted.');
});
