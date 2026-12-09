import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin, Truck, CreditCard, AlertCircle, Navigation, ExternalLink, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../utils/format';
import { matchDeliveryArea } from '../../utils/geo';
import useLiveLocation from '../../hooks/useLiveLocation';
import { PageLoader } from '../../components/Loading';
import DeliveryMap from '../../components/DeliveryMap';
import RiderOrderBlocked from '../../components/RiderOrderBlocked';

export default function CheckoutPage() {
  const { items, clearCart, itemsTotal, totalSavings } = useCart();
  const { user, refreshMe, isRider } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);
  const [coords, setCoords] = useState(null);
  const [form, setForm] = useState({
    fullName: '', phone: '', line1: '', line2: '', area: '', city: '', postalCode: '', note: '',
  });
  const savedLocation = user?.location?.lat != null
    ? user.location
    : user?.address?.location?.lat != null
      ? user.address.location
      : null;
  const liveLocation = useLiveLocation({ auto: !savedLocation && !isRider });

  useEffect(() => {
    if (!isRider && !items.length) navigate('/cart');
  }, [isRider, items.length, navigate]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [sRes] = await Promise.all([api.get('/settings/public')]);
        if (!mounted) return;
        const s = sRes.data.data;
        setSettings(s);
        const zones = s.deliveryZones || [];
        const areas = s.deliveryAreas || [];
        if (areas.length) {
          const first = areas[0];
          setAreaId(String(first._id));
          setForm((p) => ({ ...p, area: first.name, city: first.city || p.city }));
          setZoneId(String(first.zoneId || (zones[0]?._id || '')));
        } else if (zones.length) setZoneId(String(zones[0]._id));
      } catch (e) {
        if (mounted) setError(getErrorMessage(e));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    const a = user.address || {};
    const areas = settings?.deliveryAreas || [];
    const savedArea = matchDeliveryArea(areas, a) || areas.find((x) => String(x.name).toLowerCase() === String(a.area || '').trim().toLowerCase());
    const chosenArea = savedArea || areas[0];
    setForm((p) => ({
      ...p,
      fullName: a.fullName || user.name || p.fullName,
      phone: a.phone || user.phone || p.phone,
      line1: a.line1 || p.line1,
      line2: a.line2 || p.line2,
      area: chosenArea?.name || a.area || p.area,
      city: chosenArea?.city || a.city || p.city,
      postalCode: a.postalCode || p.postalCode,
      note: a.deliveryNote || p.note,
    }));
    const remembered = a.location?.lat != null ? a.location : user.location;
    if (remembered?.lat != null && remembered?.lng != null) {
      setCoords({ ...remembered });
    }
    if (chosenArea) {
      setAreaId(String(chosenArea._id));
      setZoneId(String(chosenArea.zoneId || settings?.deliveryZones?.[0]?._id || ''));
    }
  }, [user, settings]);

  // A permission-granted device can capture the pin automatically. Fill any
  // empty address fields and pick the matching delivery area.
  useEffect(() => {
    if (!liveLocation.coords) return;
    setCoords(liveLocation.coords);
    const a = liveLocation.address;
    if (!a) return;
    setForm((p) => ({
      ...p,
      line1: p.line1 || a.line1 || '',
      postalCode: p.postalCode || a.postalCode || '',
    }));
    const matched = matchDeliveryArea(settings?.deliveryAreas || [], a);
    if (matched) {
      setAreaId(String(matched._id));
      setZoneId(String(matched.zoneId || settings?.deliveryZones?.[0]?._id || ''));
      setForm((p) => ({ ...p, area: matched.name, city: matched.city || p.city }));
    } else if (a.area || a.city) {
      setForm((p) => ({ ...p, area: p.area || a.area || '', city: p.city || a.city || '' }));
    }
  }, [liveLocation.coords, liveLocation.address, settings]);

  const activeAreas = useMemo(() => settings?.deliveryAreas || [], [settings]);
  const selectedZone = useMemo(() => (settings?.deliveryZones || []).find((z) => String(z._id) === String(zoneId)), [settings, zoneId]);
  const selectedArea = useMemo(() => activeAreas.find((a) => String(a._id) === String(areaId)), [activeAreas, areaId]);
  const deliveryCharge = useMemo(() => {
    if (!settings) return 0;
    const freeAbove = Number(settings.freeDeliveryAbove || 0);
    const areaCharge = selectedArea && Number(selectedArea.charge) > 0 ? Number(selectedArea.charge) : null;
    const base = areaCharge !== null ? areaCharge : selectedZone ? Number(selectedZone.charge || 0) : Number(settings.flatDeliveryCharge || 0);
    if (freeAbove > 0 && itemsTotal >= freeAbove) return 0;
    return base;
  }, [settings, selectedZone, selectedArea, itemsTotal]);
  const total = itemsTotal + deliveryCharge;

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const chooseArea = (e) => {
    const id = e.target.value;
    setAreaId(id);
    const area = activeAreas.find((a) => String(a._id) === String(id));
    setForm((p) => ({ ...p, area: area?.name || '', city: area?.city || p.city }));
    if (area?.zoneId) setZoneId(String(area.zoneId));
  };

  const useCurrentLocation = async () => {
    setError('');
    const result = await liveLocation.detect();
    if (!result?.location) {
      setError(result?.error || 'Could not get your location. Please enter your address manually.');
      return;
    }
    setCoords(result.location);
    const a = result.address;
    if (a) {
      setForm((p) => ({
        ...p,
        line1: a.line1 || p.line1,
        area: a.area || p.area,
        city: a.city || p.city,
        postalCode: a.postalCode || p.postalCode,
      }));
      const matched = matchDeliveryArea(settings?.deliveryAreas || [], a);
      if (matched) {
        setAreaId(String(matched._id));
        setZoneId(String(matched.zoneId || settings?.deliveryZones?.[0]?._id || ''));
        setForm((p) => ({ ...p, area: matched.name, city: matched.city || p.city }));
      }
    }
    toast.success('Location added — your address is filled automatically');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!items.length) return;
    if (activeAreas.length && !areaId) { setError('Please select a delivery area.'); return; }
    if (!activeAreas.length && settings?.deliveryZones?.length && !zoneId) { setError('Please select a delivery zone.'); return; }
    const effectiveMin = Math.max(Number(settings?.minimumOrderAmount || 0), Number(selectedArea?.minOrder || 0));
    if (itemsTotal < effectiveMin) {
      setError(`Minimum order${selectedArea?.minOrder ? ` for ${selectedArea.name}` : ''} is ${formatPKR(effectiveMin)}. Add more items to continue.`);
      return;
    }
    for (const k of ['fullName', 'phone', 'line1']) {
      if (!String(form[k]).trim()) { setError('Please fill in required delivery details.'); return; }
    }

    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryZoneId: zoneId || undefined,
        deliveryAreaId: areaId || undefined,
        shippingAddress: {
          fullName: form.fullName, phone: form.phone, line1: form.line1, line2: form.line2,
          area: selectedArea?.name || form.area, city: selectedArea?.city || form.city, postalCode: form.postalCode,
          location: coords ? { lat: coords.lat, lng: coords.lng, accuracy: coords.accuracy } : undefined,
        },
        note: form.note,
        saveAddress,
        paymentMethod: 'cod',
      };
      const { data } = await api.post('/orders', payload);
      clearCart();
      refreshMe().catch(() => {});
      toast.success('Order placed successfully');
      navigate(`/order-success/${data.data._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (isRider) return <RiderOrderBlocked />;
  if (loading) return <PageLoader label="Loading checkout..." />;
  if (!items.length) return null;

  return (
    <div className="container-app py-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Checkout</p>
        <h1 className="font-display text-3xl font-extrabold">Delivery details</h1>
      </div>

      {settings && !settings.isStoreOpen && (
        <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
          {settings.storeClosedMessage || 'Store is currently closed.'}
        </div>
      )}
      {error && <div className="mb-5 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}

      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4 font-display font-bold text-lg"><MapPin size={20} className="text-sabz" /> Delivery address</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Full name *</label><input className="input" value={form.fullName} onChange={set('fullName')} required /></div>
              <div><label className="label">Phone number *</label><input className="input" value={form.phone} onChange={set('phone')} required /></div>
              <div className="sm:col-span-2"><label className="label">Address line 1 *</label><input className="input" value={form.line1} onChange={set('line1')} required placeholder="House, street, building" /></div>
              <div className="sm:col-span-2"><label className="label">Address line 2</label><input className="input" value={form.line2} onChange={set('line2')} placeholder="Apartment, landmark (optional)" /></div>
              <div className="sm:col-span-2 rounded-xl border border-line bg-sabz-50/40 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={useCurrentLocation} disabled={liveLocation.locating} className="btn-outline inline-flex items-center gap-2">
                    <Navigation size={15} /> {liveLocation.locating ? 'Getting location...' : coords ? 'Update my location' : 'Use my current location'}
                  </button>
                  {coords && (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><CheckCircle2 size={13} /> Location added</span>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz hover:underline">
                        <ExternalLink size={13} /> View pin
                      </a>
                      <button type="button" onClick={() => setCoords(null)} className="text-xs text-muted underline">Remove</button>
                    </>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  {coords
                    ? 'Your exact pin is shared with the rider. You can still edit the address above.'
                    : 'Tap once and we will fill your area, city and address from GPS so the rider can find you.'}
                </p>
                {liveLocation.error && <p className="mt-2 text-xs text-mirch">{liveLocation.error}</p>}
                {coords && liveLocation.address?.inServiceArea === false && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">This pin looks outside Orangi Town. We currently deliver only inside Orangi Town, Karachi.</p>
                )}
              </div>
              {coords && (
                <div className="sm:col-span-2">
                  <DeliveryMap address={{ ...form, location: coords }} orderNumber="" compact />
                </div>
              )}
              {activeAreas.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="label">Delivery area *</label>
                  <select className="input" value={areaId} onChange={chooseArea} required>
                    <option value="">Select your area</option>
                    {activeAreas.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name}{a.city ? `, ${a.city}` : ''}{Number(a.minOrder) > 0 ? ` — min ${formatPKR(a.minOrder)}` : ''}
                      </option>
                    ))}
                  </select>
                  {!areaId && <p className="mt-1 text-xs text-mirch">We currently deliver only to the areas listed above.</p>}
                </div>
              )}
              <div><label className="label">Area</label><input className="input" value={form.area} onChange={set('area')} readOnly={activeAreas.length > 0} /></div>
              <div><label className="label">City</label><input className="input" value={form.city} onChange={set('city')} readOnly={activeAreas.length > 0} /></div>
              <div><label className="label">Postal code</label><input className="input" value={form.postalCode} onChange={set('postalCode')} /></div>
              <div><label className="label">Note for rider</label><input className="input" value={form.note} onChange={set('note')} placeholder="Optional delivery note" /></div>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-sabz" /> Save this address to my account</label>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4 font-display font-bold text-lg"><Truck size={20} className="text-sabz" /> Delivery zone</div>
            {activeAreas.length > 0 ? (
              <div className="rounded-xl border border-line bg-sabz-50/40 px-4 py-3 text-sm">
                <div className="font-semibold">Zone: {selectedZone?.name || 'Flat rate'}</div>
                <div className="mt-1 text-xs text-muted">Set automatically by your selected delivery area.</div>
                {Number(selectedArea?.minOrder) > 0 && (
                  <div className="mt-2 text-xs font-semibold text-amber-700">Minimum order for {selectedArea.name}: {formatPKR(selectedArea.minOrder)}</div>
                )}
                <div className="mt-2 text-xs text-muted">Delivery charge: {formatPKR(deliveryCharge)}</div>
              </div>
            ) : settings?.deliveryZones?.length ? (
              <div className="space-y-2">
                {settings.deliveryZones.map((z) => (
                  <label key={z._id} className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 cursor-pointer ${String(zoneId) === String(z._id) ? 'border-sabz bg-sabz-50' : 'border-line hover:bg-sabz-50/40'}`}>
                    <div className="flex items-center gap-3">
                      <input type="radio" name="zone" checked={String(zoneId) === String(z._id)} onChange={() => setZoneId(String(z._id))} className="accent-sabz" />
                      <div><div className="font-semibold text-sm">{z.name}</div>{z.areas && <div className="text-xs text-muted">{z.areas}</div>}</div>
                    </div>
                    <div className="font-bold text-sabz text-sm">{formatPKR(z.charge)}</div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-sabz-50 px-4 py-3 text-sm">Flat delivery charge: <strong>{formatPKR(settings?.flatDeliveryCharge || 0)}</strong></div>
            )}
            {Number(settings?.freeDeliveryAbove) > 0 && <p className="mt-3 text-xs text-muted">Free delivery on orders above {formatPKR(settings.freeDeliveryAbove)}.</p>}
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4 font-display font-bold text-lg"><CreditCard size={20} className="text-sabz" /> Payment</div>
            <label className="flex items-center gap-3 rounded-xl border border-sabz bg-sabz-50 px-4 py-3">
              <input type="radio" checked readOnly className="accent-sabz" />
              <div><div className="font-semibold text-sm">Cash on Delivery (COD)</div><div className="text-xs text-muted">Pay cash when your order arrives.</div></div>
            </label>
          </section>
        </div>

        <aside className="card p-5 h-fit lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold mb-4">Order summary</h2>
          <div className="space-y-3 max-h-64 overflow-auto pr-1">
            {items.map((i) => (
              <div key={i.productId} className="flex justify-between gap-3 text-sm">
                <span className="text-muted">{i.name} × {i.quantity}</span>
                <span className="font-medium shrink-0">{formatPKR(i.price * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-line mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Items total</span><span>{formatPKR(itemsTotal)}</span></div>
            <div className="flex justify-between text-sabz"><span>You save</span><span className="font-semibold">{formatPKR(totalSavings)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{deliveryCharge === 0 ? <span className="text-sabz font-semibold">Free</span> : formatPKR(deliveryCharge)}</span></div>
            <div className="flex justify-between font-display text-xl font-extrabold pt-2 border-t border-line"><span>Total</span><span className="text-sabz">{formatPKR(total)}</span></div>
          </div>
          <button type="submit" disabled={submitting || !settings?.isStoreOpen} className="btn-primary w-full mt-5">
            {submitting ? 'Placing order...' : 'Place COD order'}
          </button>
          <p className="text-[11px] text-muted mt-3 text-center">By placing this order, you agree to pay cash on delivery.</p>
        </aside>
      </form>
    </div>
  );
}
