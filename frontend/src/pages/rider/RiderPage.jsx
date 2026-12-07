import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Truck, MapPin, Phone, PackageCheck, Navigation, CheckCircle2, AlertTriangle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDateTime, STATUS_LABELS } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import DeliveryMap from '../../components/DeliveryMap';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';

export default function RiderPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [shareState, setShareState] = useState('idle');
  const lastSentRef = useRef(0);
  const activeKey = orders.filter((o) => o.status === 'out_for_delivery').map((o) => o._id).join(',');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/rider');
      setOrders(data.data || []);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  // While a delivery is out, keep sharing the rider's GPS position so the
  // customer can follow the rider on their order tracking page.
  useEffect(() => {
    const ids = activeKey ? activeKey.split(',') : [];
    if (!ids.length) {
      setShareState('idle');
      return undefined;
    }
    if (!navigator.geolocation) {
      setShareState('unsupported');
      return undefined;
    }

    let cancelled = false;
    setShareState('watching');
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const now = Date.now();
        if (now - lastSentRef.current < 15000) return;
        lastSentRef.current = now;
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        const results = await Promise.allSettled(
          ids.map((id) => api.patch(`/orders/rider/${id}/location`, { location }))
        );
        if (!cancelled) {
          setShareState(results.some((r) => r.status === 'rejected') ? 'error' : 'watching');
        }
      },
      (err) => {
        if (!cancelled) setShareState(Number(err?.code) === 1 ? 'denied' : 'error');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [activeKey]);

  const update = async (order, status) => {
    setBusyId(order._id);
    try {
      await api.patch(`/orders/rider/${order._id}/status`, { status });
      toast.success(status === 'delivered' ? 'Order delivered' : 'Order out for delivery');
      await load();
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setBusyId(''); }
  };

  if (loading) return <PageLoader label="Loading delivery assignments..." />;

  return (
    <div className="container-app py-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Rider dashboard</p>
        <h1 className="font-display text-3xl font-extrabold">Assalam-o-Alaikum, {user?.name?.split(' ')[0] || 'Rider'}</h1>
        <p className="text-sm text-muted mt-1">Your assigned deliveries appear here.</p>
      </div>

      {activeKey && (
        <div className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${shareState === 'watching' ? 'border-sabz/30 bg-sabz-50 text-ink' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
          {shareState === 'watching' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-sabz" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
          <div>
            <div className="font-bold">
              {shareState === 'watching' && 'Live location is on'}
              {shareState === 'denied' && 'Location permission is blocked'}
              {shareState === 'unsupported' && 'Location is not supported on this device'}
              {shareState === 'error' && 'Could not share your live location'}
              {shareState === 'idle' && 'Preparing live location'}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed">
              {shareState === 'watching' && 'The customer can see your position on their order page while this delivery is on the way. Keep this page open.'}
              {shareState === 'denied' && 'Allow location access for this site in your browser settings, then reload so the customer can track you.'}
              {shareState === 'unsupported' && 'Use a phone with GPS to share your live position with the customer.'}
              {shareState === 'error' && 'Check your internet and GPS signal. We will retry automatically.'}
              {shareState === 'idle' && 'Starting GPS tracking for your active delivery.'}
            </p>
          </div>
        </div>
      )}

      {!orders.length ? <EmptyState icon={Truck} title="No assigned orders" description="The admin will assign deliveries to your account." /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {orders.map((order) => {
            const a = order.shippingAddress || {};
            const canStart = order.status === 'packed';
            const canDeliver = order.status === 'out_for_delivery';
            const showMap = canDeliver || order.status === 'delivered';
            return (
              <article key={order._id} className="card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg font-bold">{order.orderNumber}</h2><StatusBadge status={order.status} /></div>
                    <p className="text-xs text-muted mt-1">Placed {formatDateTime(order.createdAt)}</p>
                  </div>
                  <div className="shrink-0 text-right"><div className="text-xs text-muted">Collect</div><div className="font-display text-lg font-extrabold text-sabz sm:text-xl">{formatPKR(order.totalAmount)}</div></div>
                </div>

                <div className="rounded-xl bg-sabz-50/70 p-4 text-sm space-y-2">
                  <div className="flex items-center gap-2 font-semibold"><MapPin size={16} className="text-sabz" /> {a.fullName} · {a.phone}</div>
                  <div className="text-muted">{[a.line1, a.line2, a.area, a.city].filter(Boolean).join(', ')}</div>
                  <div className="flex flex-wrap items-center gap-4">
                    <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><Phone size={13} /> Call customer</a>
                    {a.location?.lat != null && a.location?.lng != null && (
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${a.location.lat},${a.location.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><Navigation size={13} /> Directions to pin</a>
                    )}
                  </div>
                </div>

                <div className="text-sm"><span className="text-muted">Items: </span><span className="font-semibold">{order.items?.length || 0}</span><span className="text-muted"> · Delivery: </span><span className="font-semibold">{formatPKR(order.deliveryCharge)}</span></div>

                {showMap && <DeliveryMap address={a} orderNumber={order.orderNumber} compact />}

                <div className="flex flex-wrap gap-2">
                  {canStart && <button disabled={busyId === order._id} onClick={() => update(order, 'out_for_delivery')} className="btn-primary !py-2.5 text-sm"><Navigation size={16} /> {busyId === order._id ? 'Updating...' : 'Start delivery'}</button>}
                  {canDeliver && <button disabled={busyId === order._id} onClick={() => update(order, 'delivered')} className="btn-primary !py-2.5 text-sm"><PackageCheck size={16} /> {busyId === order._id ? 'Updating...' : 'Mark delivered'}</button>}
                  {!canStart && !canDeliver && <div className="text-sm text-muted">Status: {STATUS_LABELS[order.status] || order.status}</div>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
