import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Package, RefreshCcw, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDateTime, STATUS_LABELS } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loading';
import { useCart } from '../../context/CartContext';

const STEPS = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [canceling, setCanceling] = useState(false);

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get(`/orders/${id}`); setOrder(data.data); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  const cancelOrder = async () => {
    const reason = window.prompt('Why are you cancelling this order? (optional)') || 'Cancelled by customer';
    setCanceling(true);
    try {
      await api.patch(`/orders/${id}/cancel`, { reason });
      toast.success('Order cancelled');
      load();
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setCanceling(false); }
  };

  const reorder = () => {
    for (const item of (order?.items || [])) {
      addItem({ _id: item.product, name: item.nameSnapshot, slug: item.slugSnapshot, unit: item.unitSnapshot, images: (item.imageSnapshot || item.categoryImageSnapshot) ? [{ url: item.imageSnapshot || item.categoryImageSnapshot }] : [], category: item.categoryNameSnapshot ? { name: item.categoryNameSnapshot, image: item.categoryImageSnapshot ? { url: item.categoryImageSnapshot } : null } : null, price: item.unitPrice, marketPrice: item.marketPrice, stock: 999, minQty: 1, maxQty: 50, isActive: true }, item.quantity);
    }
    toast.success('Items added to cart');
    navigate('/cart');
  };

  if (loading) return <PageLoader />;
  if (error || !order) return <div className="container-app py-12"><div className="card p-8 text-center text-red-600">{error || 'Order not found'}</div></div>;

  const currentIdx = STEPS.indexOf(order.status);
  const cancelled = order.status === 'cancelled';

  return (
    <div className="container-app py-8">
      <button onClick={() => navigate('/orders')} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-sabz mb-4"><ArrowLeft size={16} /> Back to orders</button>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-3xl font-extrabold">{order.orderNumber}</h1><StatusBadge status={order.status} /></div>
          <p className="text-sm text-muted mt-1">Placed {formatDateTime(order.createdAt)} • Cash on Delivery</p>
        </div>
        <div className="flex gap-2">
          <button onClick={reorder} className="btn-outline !py-2.5 text-sm"><RefreshCcw size={16} /> Order again</button>
          {['placed', 'confirmed'].includes(order.status) && <button onClick={cancelOrder} disabled={canceling} className="btn-danger !py-2.5 text-sm"><XCircle size={16} /> {canceling ? 'Cancelling...' : 'Cancel order'}</button>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg mb-4">Status timeline</h2>
            {cancelled ? (
              <div className="rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">
                <strong>Cancelled</strong> {order.cancelledAt ? `on ${formatDateTime(order.cancelledAt)}` : ''}{order.cancelReason ? ` — ${order.cancelReason}` : ''}
              </div>
            ) : (
              <div className="space-y-0">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  const current = idx === currentIdx;
                  const hist = [...(order.statusHistory || [])].reverse().find((h) => h.status === step);
                  return (
                    <div key={step} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${done ? 'bg-sabz text-white' : 'bg-gray-100 text-gray-400'} ${current ? 'ring-4 ring-sabz/15' : ''}`}>{idx + 1}</div>
                        {idx < STEPS.length - 1 && <div className={`w-0.5 flex-1 min-h-8 ${idx < currentIdx ? 'bg-sabz' : 'bg-gray-200'}`} />}
                      </div>
                      <div className="pb-6">
                        <div className={`font-semibold text-sm ${done ? 'text-ink' : 'text-muted'}`}>{STATUS_LABELS[step]}</div>
                        {hist && <div className="text-xs text-muted mt-0.5">{formatDateTime(hist.changedAt)}{hist.note ? ` — ${hist.note}` : ''}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg mb-4">Items</h2>
            <div className="divide-y divide-line">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <div className="h-14 w-14 rounded-xl bg-sabz-50 overflow-hidden shrink-0">
                    {(item.imageSnapshot || item.categoryImageSnapshot) ? <img src={item.imageSnapshot || item.categoryImageSnapshot} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-sabz/40"><Package size={20} /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-ink">{item.nameSnapshot}</div>
                    <div className="text-xs text-muted">{item.unitSnapshot} × {item.quantity} • {formatPKR(item.unitPrice)} each</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm">{formatPKR(item.lineTotal)}</div>
                    {item.lineSavings > 0 && <div className="text-xs text-sabz">Saved {formatPKR(item.lineSavings)}</div>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-display font-bold text-lg mb-3">Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted">Items total</span><span>{formatPKR(order.itemsTotal)}</span></div>
              <div className="flex justify-between text-sabz"><span>You saved</span><span className="font-semibold">{formatPKR(order.totalSavings)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Delivery ({order.deliveryZone?.name || 'Zone'})</span><span>{formatPKR(order.deliveryCharge)}</span></div>
              <div className="flex justify-between font-display text-lg font-extrabold border-t border-line pt-2 mt-2"><span>Total</span><span className="text-sabz">{formatPKR(order.totalAmount)}</span></div>
              <div className="flex justify-between text-xs pt-1"><span className="text-muted">Payment</span><span className="font-semibold">COD • {order.paymentStatus}</span></div>
            </div>
          </section>
          <section className="card p-5">
            <h2 className="font-display font-bold text-lg mb-3">Delivery address</h2>
            <div className="text-sm text-muted leading-6">
              <div className="font-semibold text-ink">{order.shippingAddress?.fullName}</div>
              <div>{order.shippingAddress?.phone}</div>
              <div>{[order.shippingAddress?.line1, order.shippingAddress?.line2, order.shippingAddress?.area, order.shippingAddress?.city].filter(Boolean).join(', ')}</div>
            </div>
            {order.note && <div className="mt-3 text-sm"><span className="font-semibold">Note:</span> <span className="text-muted">{order.note}</span></div>}
          </section>
        </aside>
      </div>
    </div>
  );
}
