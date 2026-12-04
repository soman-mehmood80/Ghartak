'use strict';

const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, default: '' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    brand: { type: String, trim: true, default: '' },
    unit: { type: String, trim: true, default: '' }, // e.g. 5 kg, 1 L, 12 pcs
    marketPrice: { type: Number, required: true, min: 0 }, // bazaar price
    price: { type: Number, required: true, min: 0 }, // Ghar Tak wholesale price
    stock: { type: Number, required: true, min: 0, default: 0 },
    minQty: { type: Number, default: 1, min: 1 },
    maxQty: { type: Number, default: 50, min: 1 },
    sold: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    images: { type: [imageSchema], default: [] },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

productSchema.pre('validate', function ensure(next) {
  if (this.name && (!this.slug || this.isModified('name'))) this.slug = slugify(this.name);
  if (this.maxQty < this.minQty) this.maxQty = this.minQty;
  if (this.marketPrice < this.price) this.marketPrice = this.price;
  next();
});

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);
