import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ClipboardList, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDate } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loading';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';

export default function OrdersPage() {
  const { isRider } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isRider) return undefined;
    let mounted = true;
    api.get('/orders/my').then((r) => mounted && setOrders(r.data.data || [])).catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [isRider]);

  if (isRider) return <Navigate to="/rider" replace />;
  if (loading) return <PageLoader label="Loading orders..." />;

  return (
    <div className="container-app py-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">My orders</p>
        <h1 className="font-display text-3xl font-extrabold">Order history</h1>
      </div>
      {error && <div className="mb-4 rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {!orders.length ? (
        <EmptyState icon={ClipboardList} title="No orders yet" description="When you place an order, it will appear here with its status timeline." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o._id} to={`/orders/${o._id}`} className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-sabz/30 transition">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-display font-bold text-ink">{o.orderNumber}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div className="text-sm text-muted">{formatDate(o.createdAt)} • {o.items?.length || 0} item(s) • {o.paymentMethod?.toUpperCase()}</div>
                <div className="text-sm text-muted mt-1 truncate">{o.items?.slice(0, 3).map((i) => i.nameSnapshot).join(', ')}{o.items?.length > 3 ? '...' : ''}</div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="sm:text-right">
                  <div className="font-display text-lg font-extrabold text-sabz">{formatPKR(o.totalAmount)}</div>
                  <div className="text-xs text-muted">Saved {formatPKR(o.totalSavings)}</div>
                </div>
                <ChevronRight className="text-muted" size={20} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
