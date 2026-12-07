'use strict';

const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { success } = require('../utils/apiResponse');

// Orangi Town, Karachi - the only area Ghar Tak currently delivers to.
const SERVICE_CENTER = { lat: 24.9504, lng: 67.0014 };
const SERVICE_RADIUS_KM = 14;

// Small in-memory cache so repeated checkouts near the same pin do not call
// the public geocoders again. Serverless instances keep this for their lifetime.
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const cache = new Map();

function roundKey(lat, lng) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function clean(value, max = 120) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function distanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function fetchJson(url, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'GharTak/1.0 (grocery delivery; contact: hello@ghartak.pk)',
        'Accept-Language': 'en',
      },
    });
    if (!response.ok) throw new Error(`Geocoder responded ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function bigDataCloud(lat, lng) {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&localityLanguage=en`;
  const data = await fetchJson(url);
  const informative = Array.isArray(data.localityInfo?.informative) ? data.localityInfo.informative : [];
  const neighbourhood = informative
    .filter((item) => item && item.name)
    .find((item) => /neighbourhood|suburb|quarter|residential|sector/i.test(String(item.description || '')))?.name || '';
  const locality = clean(data.locality);
  const city = clean(data.city || data.principalSubdivision);
  const area = locality || clean(neighbourhood) || city;
  const line1 = [clean(neighbourhood), area].filter((v, i, arr) => v && arr.indexOf(v) === i).join(', ');
  return {
    line1: line1 || area || city,
    area,
    city,
    postalCode: clean(data.postcode, 20),
    displayName: clean([area, city].filter(Boolean).join(', '), 200),
  };
}

async function nominatim(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const data = await fetchJson(url);
  const a = data.address || {};
  const neighbourhood = clean(a.neighbourhood || a.suburb || a.quarter || a.residential || a.city_district || a.town || a.village);
  const area = neighbourhood || clean(a.city_district || a.county);
  const city = clean(a.city || a.town || a.village || a.municipality || a.state_district || 'Karachi');
  const street = clean([a.house_number, a.road].filter(Boolean).join(' '));
  const line1 = street || [neighbourhood, area].filter((v, i, arr) => v && arr.indexOf(v) === i).join(', ') || area || city;
  return {
    line1,
    area,
    city,
    postalCode: clean(a.postcode, 20),
    displayName: clean(data.display_name, 200),
  };
}

exports.reverse = asyncHandler(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw AppError.badRequest('Valid latitude and longitude are required.');
  }

  const key = roundKey(lat, lng);
  const cached = cache.get(key);
  let resolved;
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    resolved = cached.data;
  } else {
    try {
      resolved = await bigDataCloud(lat, lng);
    } catch {
      try {
        resolved = await nominatim(lat, lng);
      } catch {
        // Coordinates are still useful for delivery even if the geocoder is down.
        resolved = { line1: '', area: '', city: '', postalCode: '', displayName: '', resolved: false };
      }
    }
  }

  const distance = distanceKm({ lat, lng }, SERVICE_CENTER);
  const data = {
    ...resolved,
    resolved: resolved.resolved !== false,
    lat,
    lng,
    inServiceArea: distance <= SERVICE_RADIUS_KM,
    distanceKm: Math.round(distance * 10) / 10,
  };

  cache.set(key, { at: Date.now(), data });
  if (cache.size > 500) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at).slice(0, 100);
    for (const [oldKey] of oldest) cache.delete(oldKey);
  }

  return success(res, data);
});
