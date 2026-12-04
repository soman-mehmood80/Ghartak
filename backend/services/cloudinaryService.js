'use strict';

const { cloudinary, configured } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

function assertConfigured() {
  if (!configured) {
    throw AppError.badRequest(
      'Image storage is not configured. Add Cloudinary credentials in Admin > Settings / .env.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }
}

function uploadBuffer(buffer, folder = 'ghartak/products', publicId) {
  assertConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        public_id: publicId,
        overwrite: Boolean(publicId),
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

async function uploadMany(files = [], folder = 'ghartak/products') {
  if (!files.length) return [];
  assertConfigured();
  const uploaded = [];
  for (const file of files) {
    // Sequential to keep memory predictable for larger images.
    // eslint-disable-next-line no-await-in-loop
    uploaded.push(await uploadBuffer(file.buffer, folder));
  }
  return uploaded;
}

async function deleteMany(publicIds = []) {
  const ids = [...new Set(publicIds.filter(Boolean))];
  if (!ids.length || !configured) return;
  await Promise.allSettled(ids.map((id) => cloudinary.uploader.destroy(id, { resource_type: 'image' })));
}

module.exports = { uploadBuffer, uploadMany, deleteMany, configured };
