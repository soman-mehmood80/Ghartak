import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Wallet, ShoppingBag, Users, AlertTriangle, CheckCircle2, Clock, TrendingUp, ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDate, STATUS_LABELS, STATUS_COLORS } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loading';

function StatCard({ icon: Icon, label, value, sub, tone = 'sabz' }) {
  const tones = {
    sabz: 'bg-sabz-50 text-sabz',
    haldi: 'bg-haldi-soft text-haldi-dark',
    red: 'bg-red-50 text-mirch',
    blue: 'bg-blue-50 text-blue-700',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={20} /></div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-muted uppercase tracking-wider">{label}</div>
          <div className="font-display text-2xl font-extrabold mt-0.5 truncate">{value}</div>
          {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [range, setRange] = useState(30);
  const [metric, setMetric] = useState('deliveryIncome');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api.get('/admin/dashboard', { params: { range } }).then((r) => mounted && setData(r.data.data)).catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [range]);

  if (loading && !data) return <PageLoader label="Loading dashboard..." />;
  if (error && !data) return <div className="card p-6 text-red-700">{error}</div>;
  if (!data) return null;

  const s = data.stats || {};
  const chartLabel = { deliveryIncome: 'Delivery income', orders: 'Orders', goodsValue: 'Goods value' }[metric];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Overview</p>
        <h1 className="font-display text-3xl font-extrabold">Dashboard</h1>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Main delivery income */}
      <div className="rounded-3xl bg-sabz-dark text-white p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-haldi text-sm font-semibold"><Wallet size={18} /> Delivery income earned</div>
            <div className="mt-2 break-words font-display text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">{formatPKR(s.totalDeliveryIncome || 0)}</div>
            <p className="text-white/65 mt-2">From {s.deliveredOrders || 0} delivered COD orders. Goods are sold at wholesale rates.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-white/60">This month</div><div className="font-display text-lg font-bold text-haldi sm:text-xl">{formatPKR(s.monthDeliveryIncome || 0)}</div></div>
            <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-white/60">Awaiting delivery</div><div className="font-display text-lg font-bold sm:text-xl">{formatPKR(s.awaitingDeliveryIncome || 0)}</div><div className="text-[11px] text-white/50">{s.awaitingDeliveryCount || 0} orders</div></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={ShoppingBag} label="Orders today" value={s.ordersToday || 0} tone="blue" />
        <StatCard icon={Clock} label="New to confirm" value={s.newOrders || 0} tone="haldi" />
        <StatCard icon={Users} label="Customers" value={s.customers || 0} />
        <StatCard icon={AlertTriangle} label="Stock alerts" value={s.stockAlerts || 0} tone="red" />
        <StatCard icon={CheckCircle2} label="Delivered" value={s.deliveredOrders || 0} />
      </div>

      {/* Chart */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold"><TrendingUp size={20} className="text-sabz" /> Daily trends</div>
            <p className="text-xs text-muted mt-0.5">{chartLabel} over the selected range</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select className="input !w-auto !py-2 text-sm" value={metric} onChange={(e) => setMetric(e.target.value)}>
              <option value="deliveryIncome">Delivery income</option>
              <option value="orders">Orders</option>
              <option value="goodsValue">Goods value</option>
            </select>
            <select className="input !w-auto !py-2 text-sm" value={range} onChange={(e) => setRange(Number(e.target.value))}>
              {[7, 14, 30, 90].map((r) => <option key={r} value={r}>{r} days</option>)}
            </select>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECD9" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#5C6B61', fontSize: 11 }} tickFormatter={(v) => String(v).slice(5)} minTickGap={20} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5C6B61', fontSize: 11 }} axisLine={false} tickLine={false} width={55} tickFormatter={(v) => metric === 'orders' ? v : `${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5ECD9' }} formatter={(v) => [metric === 'orders' ? v : formatPKR(v), chartLabel]} />
              <Bar dataKey={metric} fill={metric === 'deliveryIncome' ? '#0E6B3B' : metric === 'goodsValue' ? '#F2B705' : '#D7392B'} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold">Latest orders</h2>
            <Link to="/admin/orders" className="text-sm font-bold text-sabz inline-flex items-center gap-1">View all <ArrowRight size={15} /></Link>
          </div>
          <div className="space-y-3">
            {(data.latestOrders || []).length === 0 && <p className="text-sm text-muted">No orders yet.</p>}
            {(data.latestOrders || []).map((o) => (
              <Link key={o._id} to={`/admin/orders/${o._id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 hover:bg-sabz-50/40">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-sm">{o.orderNumber}</span><StatusBadge status={o.status} /></div>
                  <div className="text-xs text-muted mt-0.5">{o.customerSnapshot?.name} • {formatDate(o.createdAt)}</div>
                </div>
                <div className="text-right shrink-0"><div className="font-bold text-sm">{formatPKR(o.totalAmount)}</div><div className="text-[11px] text-sabz">Delivery {formatPKR(o.deliveryCharge)}</div></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold mb-4">Orders by status</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(data.statusMap || {}).map(([status, count]) => (
              <div key={status} className={`rounded-xl px-3 py-3 ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-700'}`}>
                <div className="text-xs font-semibold">{STATUS_LABELS[status] || status}</div>
                <div className="font-display text-xl font-extrabold mt-0.5">{count}</div>
              </div>
            ))}
            {Object.keys(data.statusMap || {}).length === 0 && <p className="text-sm text-muted col-span-full">No orders yet.</p>}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4"><h2 className="font-display text-lg font-bold">Low stock</h2><Link to="/admin/products?status=active" className="text-sm font-bold text-sabz">Products</Link></div>
          <div className="space-y-3">
            {(data.lowStock || []).length === 0 && <p className="text-sm text-muted">All products have healthy stock.</p>}
            {data.lowStock?.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-3 border-b border-line last:border-0 pb-3 last:pb-0">
                <div><div className="text-sm font-semibold">{p.name}</div><div className="text-xs text-muted">{p.unit || '—'}</div></div>
                <span className={`badge ${p.stock <= 3 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.stock} left</span>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold mb-4">Best sellers</h2>
          <div className="space-y-3">
            {(data.bestSellers || []).length === 0 && <p className="text-sm text-muted">No sales yet.</p>}
            {data.bestSellers?.map((p, i) => (
              <div key={p._id} className="flex items-center gap-3 border-b border-line last:border-0 pb-3 last:pb-0">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-haldi-soft text-xs font-extrabold text-haldi-dark">{i + 1}</div>
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold truncate">{p.name}</div><div className="text-xs text-muted">{formatPKR(p.price)} • {p.unit}</div></div>
                <div className="text-sm font-bold text-sabz">{p.sold} sold</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
