import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDate } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'placed', label: 'New / Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function AdminOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, counts: {}, total: 0 });
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true); setError('');
    api.get('/orders/admin/all', { params: { status, q: search, page: meta.page, limit: 20 } })
      .then((r) => { if (!mounted) return; setOrders(r.data.data || []); setMeta(r.data.meta || meta); })
      .catch((e) => mounted && setError(getErrorMessage(e)))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [status, search, meta.page]); // eslint-disable-line

  const onSearch = (e) => { e.preventDefault(); setMeta((p) => ({ ...p, page: 1 })); setSearch(q.trim()); };
  const switchTab = (key) => { setStatus(key); setMeta((p) => ({ ...p, page: 1 })); };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p>
        <h1 className="font-display text-3xl font-extrabold">Orders</h1>
      </div>

      <div className="card overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => switchTab(t.key)} className={`rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap ${status === t.key ? 'bg-sabz text-white' : 'text-muted hover:bg-sabz-50'}`}>
              {t.label} <span className={`ml-1 text-xs ${status === t.key ? 'text-white/80' : 'text-muted/70'}`}>{meta.counts?.[t.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="p-4">
          <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-2 max-w-xl">
            <div className="relative flex-1"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #, name, phone, email" /></div>
            <button className="btn-primary !py-2.5" type="submit">Search</button>
          </form>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? <PageLoader /> : !orders.length ? (
        <EmptyState icon={Search} title="No orders found" description="Try another status tab or search term." />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-sabz-50/70 text-xs uppercase tracking-wider text-muted">
                <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Delivery</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-sabz-50/30">
                    <td className="px-5 py-3 font-bold text-sabz">{o.orderNumber}</td>
                    <td className="px-5 py-3"><div className="font-semibold">{o.customerSnapshot?.name}</div><div className="text-xs text-muted">{o.customerSnapshot?.phone} • {o.customerSnapshot?.email}</div></td>
                    <td className="px-5 py-3 text-muted">{formatDate(o.createdAt)}</td>
                    <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-5 py-3">{formatPKR(o.deliveryCharge)}</td>
                    <td className="px-5 py-3 font-bold">{formatPKR(o.totalAmount)}</td>
                    <td className="px-5 py-3"><span className={`badge ${o.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{o.paymentStatus}</span></td>
                    <td className="px-5 py-3"><button onClick={() => navigate(`/admin/orders/${o._id}`)} className="inline-flex items-center gap-1 text-sabz font-bold hover:underline">Open <ArrowRight size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {orders.map((o) => (
              <Link key={o._id} to={`/admin/orders/${o._id}`} className="block p-4 active:bg-sabz-50/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-display font-bold text-sabz">{o.orderNumber}</span><StatusBadge status={o.status} /></div>
                    <div className="mt-1 truncate text-sm font-semibold text-ink">{o.customerSnapshot?.name}</div>
                    <div className="truncate text-xs text-muted">{o.customerSnapshot?.phone || o.customerSnapshot?.email}</div>
                    <div className="mt-1 text-xs text-muted">{formatDate(o.createdAt)}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-display text-lg font-extrabold">{formatPKR(o.totalAmount)}</div>
                    <div className="text-[11px] text-muted">Delivery {formatPKR(o.deliveryCharge)}</div>
                    <span className={`badge mt-1 ${o.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{o.paymentStatus}</span>
                  </div>
                </div>
                <div className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sabz">Open order <ArrowRight size={13} /></div>
              </Link>
            ))}
          </div>

          {meta.pages > 1 && (
            <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-3 text-sm sm:flex-row sm:justify-between">
              <button className="btn-outline !py-2" disabled={meta.page <= 1} onClick={() => setMeta((p) => ({ ...p, page: p.page - 1 }))}><ChevronLeft size={16} /> Previous</button>
              <span className="text-muted">Page {meta.page} of {meta.pages} ({meta.total} orders)</span>
              <button className="btn-outline !py-2" disabled={meta.page >= meta.pages} onClick={() => setMeta((p) => ({ ...p, page: p.page + 1 }))}>Next <ChevronRight size={16} /></button>
            </div>
          )}
        </div>
      )}
      <div className="lg:hidden"><Link to="/admin" className="text-sm font-semibold text-sabz">Back to dashboard</Link></div>
    </div>
  );
}
