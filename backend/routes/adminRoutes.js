'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

router.use(protect, requireAdmin);
router.get('/dashboard', ctrl.dashboard);
router.get('/customers', ctrl.customers);
router.get('/riders', ctrl.riders);
router.post('/riders', ctrl.createRider);
router.patch('/riders/:id', ctrl.updateRider);
router.delete('/riders/:id', ctrl.deleteRider);
router.patch('/customers/:id/block', ctrl.toggleBlock);
router.patch('/customers/:id/role', ctrl.changeRole);

module.exports = router;
