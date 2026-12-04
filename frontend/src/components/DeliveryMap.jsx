import { ExternalLink, MapPin, Navigation } from 'lucide-react';

export default function DeliveryMap({ address, orderNumber, compact = false }) {
  const a = address || {};
  const addressText = [a.line1, a.line2, a.area, a.city].filter(Boolean).join(', ');
  const lat = a.location?.lat;
  const lng = a.location?.lng;
  const hasPin = lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const pin = hasPin ? `${Number(lat)},${Number(lng)}` : '';
  const query = pin || addressText || 'Orangi Town, Karachi, Pakistan';
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pin || query)}`;
  const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pin || query)}`;

  return (
    <section className="rounded-xl border border-line overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-sabz-50/70">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <MapPin size={16} className="text-sabz" />
          Delivery location {orderNumber ? `· ${orderNumber}` : ''}
          {hasPin && <span className="ml-1 rounded-full bg-sabz px-2 py-0.5 text-[10px] font-bold text-white">Exact pin</span>}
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
      <p className="px-4 py-2 text-xs text-muted">{hasPin ? `Pin: ${pin}${addressText ? ` · ${addressText}` : ''}` : query}</p>
    </section>
  );
}
