'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/productController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { uploadImages } = require('../middleware/uploadMiddleware');

router.get('/', ctrl.listPublic);
router.get('/latest-prices', ctrl.latestPrices);
router.get('/admin/all', protect, requireAdmin, ctrl.listAdmin);
router.get('/:slug', ctrl.getPublicBySlug);
router.post('/', protect, requireAdmin, uploadImages, ctrl.create);
router.put('/:id', protect, requireAdmin, uploadImages, ctrl.update);
router.patch('/:id/quick', protect, requireAdmin, ctrl.quickUpdate);
router.delete('/:id', protect, requireAdmin, ctrl.remove);

module.exports = router;
