import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, ArrowRight, AlertTriangle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../utils/format';
import QuantityStepper from '../../components/QuantityStepper';
import EmptyState from '../../components/EmptyState';
import RiderOrderBlocked from '../../components/RiderOrderBlocked';

export default function CartPage() {
  const { items, syncing, updateQty, removeItem, refreshPrices, itemsTotal, totalSavings } = useCart();
  const { isRider } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { refreshPrices(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isRider) return <RiderOrderBlocked />;

  const hasIssues = items.some((i) => i.isActive === false || i.stock <= 0 || i.quantity > i.stock);

  if (items.length === 0) {
    return (
      <div className="container-app py-10">
        <EmptyState icon={ShoppingCart} title="Your cart is empty" description="Add some wholesale essentials and come back for checkout." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
      </div>
    );
  }

  return (
    <div className="container-app py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Cart</p>
          <h1 className="font-display text-3xl font-extrabold">Your cart</h1>
        </div>
        {syncing && <span className="text-sm text-muted">Checking latest prices...</span>}
      </div>

      {hasIssues && (
        <div className="mb-5 flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>Some items need attention. Unavailable items or quantities above stock must be fixed before checkout.</div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => {
            const unavailable = item.isActive === false || item.stock <= 0;
            const overStock = !unavailable && item.quantity > item.stock;
            return (
              <div key={item.productId} className={`card p-4 sm:p-5 flex gap-4 ${unavailable ? 'opacity-70' : ''}`}>
                <Link to={`/product/${item.slug}`} className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl bg-sabz-50 overflow-hidden">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-2xl" aria-hidden="true">{item.categoryIcon || ''}</div>}
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/product/${item.slug}`} className="font-display font-bold text-ink hover:text-sabz leading-snug">{item.name}</Link>
                      <div className="text-xs text-muted mt-0.5">{item.unit}</div>
                    </div>
                    <button onClick={() => removeItem(item.productId)} className="shrink-0 p-2 text-muted hover:text-mirch" aria-label={`Remove ${item.name}`}><Trash2 size={18} /></button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-bold text-sabz">{formatPKR(item.price)}</span>
                    {item.marketPrice > item.price && <span className="text-sm text-muted line-through">{formatPKR(item.marketPrice)}</span>}
                  </div>
                  {unavailable && <p className="text-xs text-mirch font-semibold mt-1">Unavailable right now. Remove it to continue.</p>}
                  {overStock && <p className="text-xs text-amber-700 font-semibold mt-1">Only {item.stock} in stock. Reduce quantity.</p>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <QuantityStepper value={item.quantity} min={item.minQty || 1} max={item.maxQty || 50} onChange={(q) => updateQty(item.productId, q)} size="sm" />
                    <div className="font-bold text-ink">{formatPKR(item.price * item.quantity)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="card p-5 h-fit lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold mb-4">Order summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Items total</span><span className="font-semibold">{formatPKR(itemsTotal)}</span></div>
            <div className="flex justify-between text-sabz"><span>You save</span><span className="font-semibold">{formatPKR(totalSavings)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span className="text-muted">Calculated at checkout</span></div>
          </div>
          <div className="border-t border-line mt-4 pt-4 flex justify-between font-display text-lg font-extrabold">
            <span>Subtotal</span><span className="text-sabz">{formatPKR(itemsTotal)}</span>
          </div>
          <button onClick={() => navigate('/checkout')} disabled={hasIssues} className="btn-primary w-full mt-5">
            Checkout <ArrowRight size={18} />
          </button>
          <Link to="/shop" className="btn-ghost w-full mt-2 text-sm">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
