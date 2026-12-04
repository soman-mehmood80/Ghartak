'use strict';

const AppError = require('../utils/AppError');
const { fail } = require('../utils/apiResponse');

function notFound(req, _res, next) {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
}

function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err.name === 'CastError') {
    error = AppError.badRequest(`Invalid ${err.path}`, 'INVALID_ID');
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    error = AppError.conflict(`${field} already exists`, 'DUPLICATE_VALUE');
  } else if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message }));
    error = AppError.badRequest('Validation failed', 'VALIDATION_ERROR', details);
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    error = AppError.badRequest('Image is too large. Maximum size is 5 MB.', 'FILE_TOO_LARGE');
  } else if (!(err instanceof AppError) && !err.statusCode) {
    if (process.env.NODE_ENV !== 'test') console.error('[unhandled]', err);
  }

  return fail(res, error);
}

module.exports = { notFound, errorHandler };
