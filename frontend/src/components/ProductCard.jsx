import { Link } from 'react-router-dom';
import { ShoppingCart, Package } from 'lucide-react';
import { formatPKR } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { isRider } = useAuth();
  const outOfStock = !product.isActive || Number(product.stock) <= 0;
  const savings = Math.max(0, Number(product.marketPrice) - Number(product.price));
  const image = product.images?.[0]?.url || product.category?.image?.url;
  const categoryIcon = product.category?.icon;

  return (
    <div className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-soft">
      <Link to={`/product/${product.slug || product._id}`} className="relative block aspect-square bg-sabz-50 overflow-hidden">
        {image ? (
          <img src={image} alt={product.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" loading="lazy" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-sabz-50 to-haldi-soft text-sabz">
            {categoryIcon ? <span className="text-4xl" aria-hidden="true">{categoryIcon}</span> : <Package size={42} strokeWidth={1.3} />}
            <span className="text-xs font-semibold text-muted px-4 text-center">{product.category?.name || 'Grocery'}</span>
          </div>
        )}
        {savings > 0 && <span className="absolute left-3 top-3 badge bg-mirch text-white">Save {formatPKR(savings)}</span>}
        {product.isFeatured && <span className="absolute right-3 top-3 badge bg-haldi text-ink">Featured</span>}
        {outOfStock && <div className="absolute inset-0 bg-white/60 flex items-center justify-center"><span className="badge bg-ink/80 text-white px-4 py-2 text-sm">Out of stock</span></div>}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted sm:text-[11px] sm:tracking-[0.15em]">{product.unit || product.category?.name || 'Grocery'}</p>
        <Link to={`/product/${product.slug || product._id}`} className="mt-1 font-display text-sm font-bold leading-snug text-ink hover:text-sabz line-clamp-2 sm:text-base">{product.name}</Link>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-lg font-extrabold text-sabz sm:text-xl">{formatPKR(product.price)}</span>
            {savings > 0 && <span className="text-xs text-muted line-through sm:text-sm">{formatPKR(product.marketPrice)}</span>}
          </div>
          {savings > 0 && <p className="text-xs font-semibold text-mirch mt-0.5">You save {formatPKR(savings)}</p>}

          <button
            type="button"
            disabled={outOfStock || isRider}
            onClick={() => addItem(product, 1)}
            className="mt-3 btn-primary w-full !px-2 !py-2.5 text-xs sm:!px-4 sm:text-sm"
            title={isRider ? 'Rider accounts cannot place orders' : undefined}
          >
            <ShoppingCart size={15} /> {isRider ? 'Rider account' : outOfStock ? 'Out of stock' : 'Add to cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
