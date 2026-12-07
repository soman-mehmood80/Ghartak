'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/orderController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

router.post('/preview', protect, ctrl.preview);
router.post('/', protect, ctrl.create);
router.get('/my', protect, ctrl.myOrders);
router.get('/admin/all', protect, requireAdmin, ctrl.adminList);
router.patch('/admin/:id/status', protect, requireAdmin, ctrl.adminUpdateStatus);
router.patch('/admin/:id/pay', protect, requireAdmin, ctrl.adminMarkPaid);
router.patch('/admin/:id/assign', protect, requireAdmin, ctrl.adminAssignRider);
router.get('/rider', protect, ctrl.riderOrders);
router.patch('/rider/:id/status', protect, ctrl.riderUpdateStatus);
router.patch('/rider/:id/location', protect, ctrl.riderUpdateLocation);
router.get('/:id', protect, ctrl.getById);
router.patch('/:id/cancel', protect, ctrl.cancelMyOrder);

module.exports = router;
