'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/categoryController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { uploadSingleImage } = require('../middleware/uploadMiddleware');

router.get('/', ctrl.listPublic);
router.get('/admin/all', protect, requireAdmin, ctrl.listAdmin);
router.post('/', protect, requireAdmin, uploadSingleImage, ctrl.create);
router.put('/:id', protect, requireAdmin, uploadSingleImage, ctrl.update);
router.delete('/:id', protect, requireAdmin, ctrl.remove);

module.exports = router;
