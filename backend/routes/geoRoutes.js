'use strict';

const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/geoController');

const geoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 80,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many location lookups. Please try again later.' } },
});

router.get('/reverse', geoLimiter, ctrl.reverse);

module.exports = router;
