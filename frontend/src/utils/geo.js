export function distanceKm(a, b) {
  if (!a || !b) return null;
  const lat1 = Number(a.lat);
  const lng1 = Number(a.lng);
  const lat2 = Number(b.lat);
  const lng2 = Number(b.lng);
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function estimateMinutes(km, speedKmh = 18) {
  if (!Number.isFinite(km)) return null;
  return Math.max(1, Math.round((km / speedKmh) * 60));
}

export function timeAgo(date) {
  if (!date) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 45) return 'just now';
  if (seconds < 90) return '1 min ago';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} day(s) ago`;
}

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Match a reverse-geocoded address to one of the delivery areas configured in
// Admin > Settings. The store currently has a single area (Orangi Town).
export function matchDeliveryArea(areas = [], address = {}) {
  if (!areas.length) return null;
  const areaName = normalize(address.area);
  const cityName = normalize(address.city);
  const displayName = normalize(address.displayName || address.line1);

  const byName = areas.find((a) => {
    const name = normalize(a.name);
    if (!name || !areaName) return false;
    return areaName === name || areaName.includes(name) || name.includes(areaName);
  });
  if (byName) return byName;

  const byDisplay = areas.find((a) => {
    const name = normalize(a.name);
    return name && displayName && displayName.includes(name);
  });
  if (byDisplay) return byDisplay;

  const byCity = areas.find((a) => cityName && normalize(a.city) === cityName);
  if (byCity) return byCity;

  return areas.length === 1 ? areas[0] : null;
}

export function formatDistance(km) {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(10, Math.round(km * 1000 / 10) * 10)} m`;
  return `${km.toFixed(1)} km`;
}
