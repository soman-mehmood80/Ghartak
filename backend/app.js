'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const AppError = require('./utils/AppError');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const geoRoutes = require('./routes/geoRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { connectDB } = require('./config/db');

const app = express();

// Serverless platforms (Vercel) reuse one process for many requests. Connect
// once per instance and retry on the next request if the connection failed.
let databaseReady = null;
async function ensureDatabase(_req, _res, next) {
  if (!databaseReady) {
    databaseReady = connectDB().catch((err) => {
      databaseReady = null;
      throw err;
    });
  }
  try {
    await databaseReady;
    next();
  } catch (err) {
    next(err);
  }
}

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(mongoSanitize({ replaceWith: '_' }));

const defaultOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost',
  'https://localhost',
  ...(process.env.CORS_ORIGINS || '').split(','),
].map((s) => (s || '').trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (no origin) and whitelisted origins.
    if (!origin || defaultOrigins.includes(origin)) return callback(null, true);
    // Allow Capacitor / Android WebView origins only on the official localhost hosts.
    if (origin === 'capacitor://localhost' || /^https:\/\/localhost(?::\d+)?$/.test(origin)) return callback(null, true);
    return callback(new AppError(`CORS blocked for origin: ${origin}`, 403, 'CORS_BLOCKED'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please try again later.' } },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Please try again later.' } },
});

app.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', service: 'ghartak-api', time: new Date().toISOString() });
});

app.use('/api', ensureDatabase, apiLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/geo', geoRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
