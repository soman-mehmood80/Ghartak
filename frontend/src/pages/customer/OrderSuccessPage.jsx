import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR } from '../../utils/format';
import { PageLoader } from '../../components/Loading';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    api.get(`/orders/${id}`).then((r) => mounted && setOrder(r.data.data)).catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [id]);

  if (loading) return <PageLoader />;
  if (error || !order) return <div className="container-app py-12"><div className="card p-8 text-center"><p className="text-red-600">{error || 'Order not found'}</p><Link to="/orders" className="btn-primary mt-4">My orders</Link></div></div>;

  return (
    <div className="container-app py-10">
      <div className="max-w-2xl mx-auto card p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 size={34} /></div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Order placed</p>
        <h1 className="font-display text-3xl font-extrabold mt-2">Shukriya! Your order is in.</h1>
        <p className="text-muted mt-2">We received your Cash on Delivery order. You’ll get updates as it moves from placed to delivered.</p>

        <div className="mt-6 rounded-2xl bg-sabz-50 p-5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-muted uppercase tracking-wider">Order number</div>
              <div className="font-display text-2xl font-extrabold text-sabz">{order.orderNumber}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted uppercase tracking-wider">Total (COD)</div>
              <div className="font-display text-2xl font-extrabold">{formatPKR(order.totalAmount)}</div>
            </div>
          </div>
          <div className="mt-4 border-t border-sabz/10 pt-4 text-sm space-y-1 text-muted">
            <div><span className="font-semibold text-ink">Items:</span> {order.items?.length || 0}</div>
            <div><span className="font-semibold text-ink">Delivery:</span> {order.deliveryZone?.name} {order.deliveryCharge === 0 ? '(Free)' : `(${formatPKR(order.deliveryCharge)})`}</div>
            <div><span className="font-semibold text-ink">You saved:</span> <span className="text-sabz font-semibold">{formatPKR(order.totalSavings)}</span></div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to={`/orders/${order._id}`} className="btn-primary"><Package size={18} /> Track order</Link>
          <Link to="/shop" className="btn-outline">Continue shopping <ArrowRight size={18} /></Link>
        </div>
      </div>
    </div>
  );
}
