'use strict';

function success(res, data = null, message = 'OK', statusCode = 200, meta) {
  const body = { success: true, message, data };
  if (meta !== undefined) body.meta = meta;
  return res.status(statusCode).json(body);
}

function created(res, data = null, message = 'Created') {
  return success(res, data, message, 201);
}

function fail(res, error) {
  const status = error.statusCode || 500;
  const body = {
    success: false,
    error: {
      code: error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED'),
      message: error.isOperational ? error.message : 'Something went wrong. Please try again.',
    },
  };
  if (error.details) body.error.details = error.details;
  if (process.env.NODE_ENV === 'development' && !error.isOperational && error.stack) body.error.stack = error.stack;
  return res.status(status).json(body);
}

module.exports = { success, created, fail };
