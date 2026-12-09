import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Package, ShoppingCart, Zap, AlertCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR } from '../../utils/format';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import QuantityStepper from '../../components/QuantityStepper';
import ProductCard from '../../components/ProductCard';
import { PageLoader } from '../../components/Loading';

export default function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isRider } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let mounted = true;
    setLoading(true); setError('');
    api.get(`/products/${slug}`).then((r) => {
      if (!mounted) return;
      setProduct(r.data.data);
      setQty(Number(r.data.data?.minQty || 1));
      setActiveImg(0);
    }).catch((e) => mounted && setError(getErrorMessage(e, 'Product not found.'))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [slug]);

  if (loading) return <PageLoader label="Loading product..." />;
  if (error || !product) return <div className="container-app py-12"><div className="card p-8 text-center"><AlertCircle className="mx-auto text-mirch mb-3" size={32} /><h1 className="font-display text-2xl font-bold">Product unavailable</h1><p className="text-muted mt-2">{error}</p><Link to="/shop" className="btn-primary mt-5">Browse products</Link></div></div>;

  const outOfStock = !product.isActive || Number(product.stock) <= 0;
  const savings = Math.max(0, Number(product.marketPrice) - Number(product.price));
  const images = product.images?.length
    ? product.images
    : (product.category?.image?.url ? [{ url: product.category.image.url, publicId: product.category.image.publicId || '' }] : []);

  const handleAdd = () => { addItem(product, qty); };
  const handleBuy = () => { addItem(product, qty); navigate('/cart'); };

  return (
    <div className="container-app py-8">
      <nav className="flex items-center gap-2 text-sm text-muted mb-6 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-sabz">Home</Link><ChevronRight size={14} />
        <Link to="/shop" className="hover:text-sabz">Shop</Link><ChevronRight size={14} />
        <span className="text-ink font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-10">
        <div>
          <div className="card overflow-hidden aspect-square bg-sabz-50">
            {images[activeImg]?.url ? (
              <img src={images[activeImg].url} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center gap-3 text-sabz">{product.category?.icon ? <span className="text-7xl" aria-hidden="true">{product.category.icon}</span> : <Package size={64} strokeWidth={1} />}<span className="text-sm text-muted">{product.category?.name || 'Grocery'}</span></div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-6 gap-2">
              {images.map((img, i) => (
                <button key={img.publicId || i} onClick={() => setActiveImg(i)} className={`aspect-square rounded-xl overflow-hidden border-2 ${i === activeImg ? 'border-sabz' : 'border-transparent'}`}>
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">{product.category?.name || 'Grocery'} {product.brand ? `• ${product.brand}` : ''}</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-ink">{product.name}</h1>
          {product.unit && <p className="mt-1 text-muted font-medium">{product.unit}</p>}

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <span className="font-display text-4xl font-extrabold text-sabz">{formatPKR(product.price)}</span>
            {savings > 0 && <span className="text-xl text-muted line-through mb-1">{formatPKR(product.marketPrice)}</span>}
            {savings > 0 && <span className="badge bg-mirch text-white mb-1.5">You save {formatPKR(savings)}</span>}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {outOfStock ? <span className="badge bg-red-100 text-red-700">Out of stock</span> : <span className="badge bg-emerald-100 text-emerald-700">In stock</span>}
            {!outOfStock && product.stock <= 10 && <span className="badge bg-amber-100 text-amber-800">Only {product.stock} left</span>}
          </div>

          {product.description && <p className="mt-5 text-sm leading-7 text-muted whitespace-pre-line">{product.description}</p>}

          {isRider && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Rider accounts cannot place orders. <Link to="/rider" className="font-bold underline">Go to your rider dashboard</Link> to manage deliveries.
            </div>
          )}

          <div className="mt-6 card p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">Quantity</div>
                <div className="text-xs text-muted">Min {product.minQty || 1} • Max {product.maxQty || 50}</div>
              </div>
              <QuantityStepper value={qty} min={product.minQty || 1} max={Math.min(product.maxQty || 50, product.stock || 50)} onChange={setQty} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button onClick={handleAdd} disabled={outOfStock || isRider} className="btn-outline"><ShoppingCart size={18} /> {isRider ? 'Rider account' : 'Add to cart'}</button>
              <button onClick={handleBuy} disabled={outOfStock || isRider} className="btn-primary"><Zap size={18} /> {isRider ? 'Rider account' : 'Buy now'}</button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-sabz-50 px-4 py-3"><div className="text-muted">Bazaar price</div><div className="font-bold">{formatPKR(product.marketPrice)}</div></div>
            <div className="rounded-xl bg-haldi-soft px-4 py-3"><div className="text-muted">Ghar Tak price</div><div className="font-bold text-sabz">{formatPKR(product.price)}</div></div>
          </div>
        </div>
      </div>

      {product.related?.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-extrabold mb-5">Related products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {product.related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
