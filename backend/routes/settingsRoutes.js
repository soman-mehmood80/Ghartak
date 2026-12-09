'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/settingsController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

router.get('/public', ctrl.getPublic);
router.get('/admin', protect, requireAdmin, ctrl.getAdmin);
router.put('/', protect, requireAdmin, ctrl.update);
router.post('/test-email', protect, requireAdmin, ctrl.testEmail);
router.post('/test-whatsapp', protect, requireAdmin, ctrl.testWhatsApp);
router.get('/smtp-status', protect, requireAdmin, ctrl.smtpStatus);

module.exports = router;
