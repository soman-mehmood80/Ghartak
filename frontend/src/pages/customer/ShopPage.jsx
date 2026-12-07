import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import { ProductCardSkeleton } from '../../components/Loading';
import EmptyState from '../../components/EmptyState';

const SORTS = [
  { value: 'most-ordered', label: 'Most ordered' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
];

export default function ShopPage() {
  const [sp, setSp] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFilters, setMobileFilters] = useState(false);

  const filters = useMemo(() => ({
    search: sp.get('search') || '',
    category: sp.get('category') || '',
    minPrice: sp.get('minPrice') || '',
    maxPrice: sp.get('maxPrice') || '',
    inStock: sp.get('inStock') === 'true',
    sort: sp.get('sort') || 'most-ordered',
    page: parseInt(sp.get('page') || '1', 10),
  }), [sp]);

  const [local, setLocal] = useState(filters);
  useEffect(() => { setLocal(filters); }, [filters]);

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {}); }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true); setError('');
    const params = {};
    Object.entries(filters).forEach(([k, v]) => { if (v !== '' && v !== false && v !== null && v !== undefined) params[k] = v; });
    params.limit = 12;
    api.get('/products', { params }).then((r) => {
      if (!mounted) return;
      setProducts(r.data.data || []);
      setMeta(r.data.meta || { page: 1, pages: 1, total: 0 });
    }).catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [filters]);

  const update = (patch, resetPage = true) => {
    const next = { ...filters, ...patch };
    if (resetPage) next.page = 1;
    const out = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v === '' || v === false || v === null || v === undefined) return;
      if (k === 'sort' && v === 'most-ordered') return;
      if (k === 'page' && Number(v) <= 1) return;
      out[k] = String(v);
    });
    setSp(out);
    setMobileFilters(false);
  };

  const clear = () => setSp({});

  const FilterPanel = () => (
    <div className="space-y-5">
      <div>
        <label className="label">Search</label>
        <input className="input" value={local.search} onChange={(e) => setLocal((p) => ({ ...p, search: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && update({ search: local.search })} placeholder="Search products" />
      </div>
      <div>
        <label className="label">Category</label>
        <select className="input" value={local.category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Min price</label><input className="input" type="number" min="0" value={local.minPrice} onChange={(e) => setLocal((p) => ({ ...p, minPrice: e.target.value }))} /></div>
        <div><label className="label">Max price</label><input className="input" type="number" min="0" value={local.maxPrice} onChange={(e) => setLocal((p) => ({ ...p, maxPrice: e.target.value }))} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={local.inStock} onChange={(e) => update({ inStock: e.target.checked })} className="h-4 w-4 accent-sabz" /> In stock only</label>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" onClick={() => update({ search: local.search, minPrice: local.minPrice, maxPrice: local.maxPrice })}>Apply</button>
        <button className="btn-outline" onClick={clear}>Clear</button>
      </div>
    </div>
  );

  return (
    <div className="container-app py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Shop</p>
          <h1 className="font-display text-3xl font-extrabold">Wholesale grocery essentials</h1>
          <p className="text-sm text-muted mt-1">{meta.total} products {filters.search ? `for "${filters.search}"` : ''}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline md:hidden" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={16} /> Filters</button>
          <select className="input !w-auto" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block card p-5 h-fit sticky top-24"><div className="flex items-center gap-2 mb-4 font-display font-bold"><Filter size={18} /> Filters</div><FilterPanel /></aside>
        <div>
          {error && <div className="mb-4 rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: 9 }).map((_, i) => <ProductCardSkeleton key={i} />)}</div>
          ) : products.length === 0 ? (
            <EmptyState icon={SearchXIcon} title="No products found" description="Try a different search, category, or price range." action={<button className="btn-primary" onClick={clear}>Clear filters</button>} />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
              {meta.pages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                  <button className="btn-outline !py-2" disabled={meta.page <= 1} onClick={() => update({ page: meta.page - 1 }, false)}>Previous</button>
                  <span className="text-sm text-muted px-3">Page {meta.page} of {meta.pages}</span>
                  <button className="btn-outline !py-2" disabled={meta.page >= meta.pages} onClick={() => update({ page: meta.page + 1 }, false)}>Next</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFilters(false)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white p-5 overflow-y-auto safe-bottom">
            <div className="flex items-center justify-between mb-5"><h2 className="font-display text-lg font-bold">Filters</h2><button onClick={() => setMobileFilters(false)} className="p-2"><X size={20} /></button></div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}

function SearchXIcon(props) { return <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m8.5 8.5 5 5"/><path d="m13.5 8.5-5 5"/></svg>; }
