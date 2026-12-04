'use strict';

class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, code = 'BAD_REQUEST', details) { return new AppError(message, 400, code, details); }
  static unauthorized(message = 'Authentication required') { return new AppError(message, 401, 'UNAUTHORIZED'); }
  static forbidden(message = 'You do not have permission to perform this action') { return new AppError(message, 403, 'FORBIDDEN'); }
  static notFound(message = 'Resource not found') { return new AppError(message, 404, 'NOT_FOUND'); }
  static conflict(message, code = 'CONFLICT') { return new AppError(message, 409, code); }
}

module.exports = AppError;
