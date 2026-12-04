'use strict';

const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 6 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(AppError.badRequest('Only JPG, PNG, WEBP and AVIF images are allowed.', 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

function wrap(middleware) {
  return (req, res, next) => middleware(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(AppError.badRequest('Each image must be under 5 MB.', 'FILE_TOO_LARGE'));
      if (err.code === 'LIMIT_FILE_COUNT') return next(AppError.badRequest('You can upload up to 6 images.', 'TOO_MANY_FILES'));
      return next(AppError.badRequest(err.message, 'UPLOAD_ERROR'));
    }
    next(err);
  });
}

module.exports = {
  uploadImages: wrap(upload.array('images', 6)),
  uploadSingleImage: wrap(upload.single('image')),
};
