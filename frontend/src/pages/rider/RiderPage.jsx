import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Truck, MapPin, Phone, PackageCheck, Navigation, CheckCircle2, AlertTriangle,
  CalendarCheck, Wallet, Search, ChevronDown, ChevronUp, RefreshCw, Package, MessageCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDateTime, STATUS_LABELS } from '../../utils/format';
import { waLink } from '../../utils/whatsapp';
import StatusBadge from '../../components/StatusBadge';
import DeliveryMap from '../../components/DeliveryMap';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';
import { useAuth } from '../../context/AuthContext';

const ACTIVE_STATUSES = ['placed', 'confirmed', 'packed', 'out_for_delivery'];

function statusTime(order, status) {
  const entry = [...(order.statusHistory || [])].reverse().find((h) => h.status === status);
  return entry?.changedAt || null;
}

function completedAtOf(order) {
  if (order.status === 'delivered') return order.deliveredAt || statusTime(order, 'delivered') || order.updatedAt;
  if (order.status === 'cancelled') return order.cancelledAt || statusTime(order, 'cancelled') || order.updatedAt;
  return order.updatedAt || order.createdAt;
}

function isToday(value) {
  if (!value) return false;
  const d = new Date(value);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

function StatCard({ icon: Icon, label, value, sub, tone = 'sabz' }) {
  const tones = {
    sabz: 'bg-sabz-50 text-sabz',
    haldi: 'bg-haldi-soft text-haldi-dark',
    blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-50 text-mirch',
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={20} /></div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-muted">{label}</div>
          <div className="mt-0.5 break-words font-display text-xl font-extrabold text-ink sm:text-2xl">{value}</div>
          {sub && <div className="mt-0.5 text-[11px] text-muted">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

function riderWaText(order) {
  const a = order.shippingAddress || {};
  return `Assalam-o-Alaikum ${a.fullName || ''}, this is your Ghar Tak rider for order ${order.orderNumber}. Total to collect is ${formatPKR(order.totalAmount)}. Please share your exact location if needed.`;
}

function ActiveOrderCard({ order, busyId, onUpdate }) {
  const a = order.shippingAddress || {};
  const canStart = order.status === 'packed';
  const canDeliver = order.status === 'out_for_delivery';

  return (
    <article className="card p-4 space-y-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold">{order.orderNumber}</h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-xs text-muted">Assigned {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted">Collect</div>
          <div className="font-display text-lg font-extrabold text-sabz sm:text-xl">{formatPKR(order.totalAmount)}</div>
        </div>
      </div>

      <div className="space-y-2 rounded-xl bg-sabz-50/70 p-4 text-sm">
        <div className="flex items-center gap-2 font-semibold"><MapPin size={16} className="shrink-0 text-sabz" /> <span className="min-w-0 truncate">{a.fullName} · {a.phone}</span></div>
        <div className="text-muted">{[a.line1, a.line2, a.area, a.city].filter(Boolean).join(', ')}</div>
        <div className="flex flex-wrap items-center gap-4">
          {a.phone && <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><Phone size={13} /> Call customer</a>}
          {waLink(a.phone, riderWaText(order)) && (
            <a href={waLink(a.phone, riderWaText(order))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><MessageCircle size={13} /> WhatsApp customer</a>
          )}
          {a.location?.lat != null && a.location?.lng != null && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${a.location.lat},${a.location.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><Navigation size={13} /> Directions to pin</a>
          )}
        </div>
      </div>

      <div className="text-sm">
        <span className="text-muted">Items: </span><span className="font-semibold">{order.items?.length || 0}</span>
        <span className="text-muted"> · Delivery: </span><span className="font-semibold">{formatPKR(order.deliveryCharge)}</span>
      </div>

      {canDeliver && <DeliveryMap address={a} orderNumber={order.orderNumber} compact />}

      <div className="flex flex-wrap gap-2">
        {canStart && <button disabled={busyId === order._id} onClick={() => onUpdate(order, 'out_for_delivery')} className="btn-primary !py-2.5 text-sm"><Navigation size={16} /> {busyId === order._id ? 'Updating...' : 'Start delivery'}</button>}
        {canDeliver && <button disabled={busyId === order._id} onClick={() => onUpdate(order, 'delivered')} className="btn-primary !py-2.5 text-sm"><PackageCheck size={16} /> {busyId === order._id ? 'Updating...' : 'Mark delivered'}</button>}
        {!canStart && !canDeliver && <div className="text-sm text-muted">Status: {STATUS_LABELS[order.status] || order.status} — waiting for the next step.</div>}
      </div>
    </article>
  );
}

function HistoryOrderCard({ order, expanded, onToggle }) {
  const a = order.shippingAddress || {};
  const delivered = order.status === 'delivered';
  const when = completedAtOf(order);

  return (
    <article className="card overflow-hidden">
      <button type="button" onClick={onToggle} className="w-full p-4 text-left transition hover:bg-sabz-50/30 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold">{order.orderNumber}</h2>
              <StatusBadge status={order.status} />
              {delivered && <span className="badge bg-emerald-100 text-emerald-800">Cash collected</span>}
            </div>
            <p className="mt-1 text-xs text-muted">{delivered ? 'Delivered' : 'Cancelled'} {formatDateTime(when)}</p>
            <p className="mt-1 truncate text-sm font-semibold text-ink">{a.fullName || order.customerSnapshot?.name}{a.area || a.city ? ` · ${[a.area, a.city].filter(Boolean).join(', ')}` : ''}</p>
            <p className="text-xs text-muted">{order.items?.length || 0} items · Delivery {formatPKR(order.deliveryCharge)}</p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-xs text-muted">{delivered ? 'Collected' : 'Order total'}</div>
            <div className={`font-display text-lg font-extrabold sm:text-xl ${delivered ? 'text-sabz' : 'text-ink'}`}>{formatPKR(order.totalAmount)}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-sabz">
              {expanded ? 'Hide details' : 'View details'} {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-line bg-canvas/40 p-4 sm:p-5">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Items delivered</div>
            <div className="space-y-1.5">
              {(order.items || []).map((item, i) => (
                <div key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-muted">{item.nameSnapshot}{item.unitSnapshot ? ` (${item.unitSnapshot})` : ''} × {item.quantity}</span>
                  <span className="shrink-0 font-semibold">{formatPKR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-line pt-2 text-sm font-bold">
              <span>Total {delivered ? 'collected' : 'order value'}</span>
              <span className="text-sabz">{formatPKR(order.totalAmount)}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-white p-3 text-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Delivery address</div>
              <div className="mt-1 font-semibold">{a.fullName}</div>
              <div className="text-muted">{a.phone}</div>
              <div className="mt-1 text-muted">{[a.line1, a.line2, a.area, a.city, a.postalCode].filter(Boolean).join(', ')}</div>
            </div>
            <div className="rounded-xl border border-line bg-white p-3 text-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Payment</div>
              <div className="mt-1 font-semibold">Cash on Delivery</div>
              <div className="text-muted">{delivered ? 'Cash collected by you' : 'Not collected — order cancelled'}</div>
              <div className="mt-1 text-muted">Delivery charge {formatPKR(order.deliveryCharge)}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {a.phone && <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><Phone size={13} /> Call customer</a>}
            {waLink(a.phone, riderWaText(order)) && (
              <a href={waLink(a.phone, riderWaText(order))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><MessageCircle size={13} /> WhatsApp customer</a>
            )}
            {a.location?.lat != null && a.location?.lng != null && (
              <a href={`https://www.google.com/maps/search/?api=1&query=${a.location.lat},${a.location.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sabz"><MapPin size={13} /> View delivery pin</a>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export default function RiderPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [shareState, setShareState] = useState('idle');
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const lastSentRef = useRef(0);

  const activeOrders = useMemo(() => orders.filter((o) => ACTIVE_STATUSES.includes(o.status)), [orders]);
  const deliveredOrders = useMemo(() => orders.filter((o) => o.status === 'delivered'), [orders]);
  const outForDelivery = activeOrders.filter((o) => o.status === 'out_for_delivery').length;
  const todayDelivered = deliveredOrders.filter((o) => isToday(completedAtOf(o)));
  const codCollected = deliveredOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const activeKey = orders.filter((o) => o.status === 'out_for_delivery').map((o) => o._id).join(',');

  const tabs = [
    { key: 'active', label: 'Active', count: activeOrders.length },
    { key: 'delivered', label: 'Delivered', count: deliveredOrders.length },
    { key: 'all', label: 'All orders', count: orders.length },
  ];

  const list = useMemo(() => {
    const base = tab === 'active' ? activeOrders : tab === 'delivered' ? deliveredOrders : orders;
    const q = query.trim().toLowerCase();
    const filtered = q
      ? base.filter((o) => [o.orderNumber, o.customerSnapshot?.name, o.shippingAddress?.fullName, o.shippingAddress?.area, o.shippingAddress?.city]
        .filter(Boolean).join(' ').toLowerCase().includes(q))
      : base;
    return [...filtered].sort((a, b) => new Date(completedAtOf(b) || 0) - new Date(completedAtOf(a) || 0));
  }, [tab, query, activeOrders, deliveredOrders, orders]);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get('/orders/rider');
      setOrders(data.data || []);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { if (!silent) setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const timer = setInterval(() => { load(true); }, 60000);
    return () => clearInterval(timer);
  }, []);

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

  const refresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const update = async (order, status) => {
    setBusyId(order._id);
    try {
      await api.patch(`/orders/rider/${order._id}/status`, { status });
      toast.success(status === 'delivered' ? 'Order delivered — history updated' : 'Order out for delivery');
      await load(true);
      if (status === 'delivered') setTab('delivered');
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setBusyId(''); }
  };

  if (loading) return <PageLoader label="Loading rider dashboard..." />;

  return (
    <div className="container-app py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Rider dashboard</p>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Assalam-o-Alaikum, {user?.name?.split(' ')[0] || 'Rider'}</h1>
          <p className="mt-1 text-sm text-muted">Track assigned deliveries and review every order you have delivered.</p>
        </div>
        <button type="button" onClick={refresh} disabled={refreshing} className="btn-outline !py-2.5 self-start text-sm">
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={Truck} label="Active deliveries" value={activeOrders.length} sub={`${outForDelivery} out for delivery`} tone="blue" />
        <StatCard icon={CalendarCheck} label="Delivered today" value={todayDelivered.length} sub="Completed by you today" />
        <StatCard icon={PackageCheck} label="Total delivered" value={deliveredOrders.length} sub="All-time completed orders" tone="haldi" />
        <StatCard icon={Wallet} label="COD collected" value={formatPKR(codCollected)} sub="From delivered orders" tone="red" />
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

      {!orders.length ? (
        <EmptyState icon={Truck} title="No deliveries assigned yet" description="The admin will assign deliveries to your account. Once you mark them delivered, they will appear in your history." />
      ) : (
        <>
          <div className="card mb-5 space-y-3 p-3 sm:p-4">
            <div className="flex gap-1 overflow-x-auto">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${tab === t.key ? 'bg-sabz text-white' : 'text-muted hover:bg-sabz-50'}`}
                >
                  {t.label} <span className={`ml-1 text-xs ${tab === t.key ? 'text-white/80' : 'text-muted/70'}`}>{t.count}</span>
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="input !pl-11"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order number, customer area or name"
                aria-label="Search your deliveries"
              />
            </div>
          </div>

          {!list.length ? (
            <EmptyState
              icon={tab === 'delivered' ? PackageCheck : tab === 'active' ? Package : Search}
              title={query ? 'No matching orders' : tab === 'delivered' ? 'No delivered orders yet' : tab === 'active' ? 'No active deliveries' : 'No orders yet'}
              description={query ? 'Try a different order number, customer or area.' : tab === 'delivered' ? 'Orders you mark delivered will stay here so you can check them later.' : 'New deliveries assigned by the admin will appear here.'}
              action={query ? <button type="button" onClick={() => setQuery('')} className="btn-outline !py-2.5">Clear search</button> : undefined}
            />
          ) : tab === 'active' ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {list.map((order) => <ActiveOrderCard key={order._id} order={order} busyId={busyId} onUpdate={update} />)}
            </div>
          ) : (
            <div className="space-y-3">
              {list.map((order) => (
                (order.status === 'delivered' || order.status === 'cancelled') ? (
                  <HistoryOrderCard
                    key={order._id}
                    order={order}
                    expanded={expandedId === order._id}
                    onToggle={() => setExpandedId((prev) => (prev === order._id ? '' : order._id))}
                  />
                ) : (
                  <ActiveOrderCard key={order._id} order={order} busyId={busyId} onUpdate={update} />
                )
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
