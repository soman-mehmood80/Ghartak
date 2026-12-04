'use strict';

function sanitizeLocation(value) {
  if (!value || typeof value !== 'object') return null;
  if (value.lat == null || value.lng == null || value.lat === '' || value.lng === '') return null;

  const lat = Number(value.lat);
  const lng = Number(value.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  const accuracy = Number(value.accuracy);
  return {
    lat,
    lng,
    accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null,
    capturedAt: new Date(),
  };
}

module.exports = { sanitizeLocation };
