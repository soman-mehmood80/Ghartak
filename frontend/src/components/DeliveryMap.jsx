import { ExternalLink, MapPin, Navigation } from 'lucide-react';

function readPoint(value) {
  if (!value || value.lat == null || value.lng == null) return null;
  const lat = Number(value.lat);
  const lng = Number(value.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export default function DeliveryMap({ address, orderNumber, compact = false, rider = null }) {
  const a = address || {};
  const addressText = [a.line1, a.line2, a.area, a.city].filter(Boolean).join(', ');
  const destination = readPoint(a.location);
  const riderPoint = readPoint(rider);
  const hasPin = Boolean(destination);
  const hasRider = Boolean(riderPoint);

  const query = hasPin ? `${destination.lat},${destination.lng}` : addressText || 'Orangi Town, Karachi, Pakistan';
  const embedUrl = hasRider && hasPin
    ? `https://www.google.com/maps?saddr=${riderPoint.lat},${riderPoint.lng}&daddr=${destination.lat},${destination.lng}&output=embed`
    : `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  const directionsUrl = hasRider && hasPin
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${riderPoint.lat},${riderPoint.lng}`)}&destination=${encodeURIComponent(`${destination.lat},${destination.lng}`)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <section className="rounded-xl border border-line overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-sabz-50/70">
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
          <MapPin size={16} className="text-sabz" />
          {hasRider ? 'Rider on the way' : 'Delivery location'} {orderNumber ? `- ${orderNumber}` : ''}
          {hasRider && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sabz px-2 py-0.5 text-[10px] font-bold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" /> Live rider
            </span>
          )}
          {!hasRider && hasPin && <span className="ml-1 rounded-full bg-sabz px-2 py-0.5 text-[10px] font-bold text-white">Exact pin</span>}
        </div>
        <div className="flex items-center gap-2">
          <a href={directionsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz hover:underline">
            <Navigation size={13} /> Directions
          </a>
          <a href={searchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz hover:underline">
            <ExternalLink size={13} /> Open map
          </a>
        </div>
      </div>
      <iframe
        title={`Map for ${orderNumber || 'delivery'}`}
        src={embedUrl}
        className={`w-full border-0 ${compact ? 'h-52' : 'h-64'}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="px-4 py-2 text-xs text-muted">
        {hasRider && hasPin
          ? `Rider: ${riderPoint.lat.toFixed(5)}, ${riderPoint.lng.toFixed(5)} · Your pin: ${destination.lat.toFixed(5)}, ${destination.lng.toFixed(5)}`
          : hasPin
            ? `Pin: ${destination.lat}, ${destination.lng}${addressText ? ` · ${addressText}` : ''}`
            : query}
      </div>
    </section>
  );
}
