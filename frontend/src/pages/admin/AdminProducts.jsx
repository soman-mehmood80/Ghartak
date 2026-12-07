import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Plus, Star, Eye, EyeOff, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR } from '../../utils/format';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';

export default function AdminProducts() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: sp.get('search') || '', category: sp.get('category') || '', status: sp.get('status') || '', page: parseInt(sp.get('page') || '1', 10) });
  const [draftSearch, setDraftSearch] = useState(filters.search);

  useEffect(() => { api.get('/categories/admin/all').then((r) => setCategories(r.data.data || [])).catch(() => {}); }, []);

  useEffect(() => {
    let mounted = true; setLoading(true); setError('');
    api.get('/products/admin/all', { params: filters }).then((r) => { if (!mounted) return; setProducts(r.data.data || []); setMeta(r.data.meta || meta); })
      .catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [filters.search, filters.category, filters.status, filters.page]); // eslint-disable-line

  const apply = (patch) => {
    const next = { ...filters, ...patch };
    if (!patch.page) next.page = 1;
    setFilters(next);
    const out = {}; Object.entries(next).forEach(([k, v]) => { if (v && !(k === 'page' && v === 1)) out[k] = String(v); });
    setSp(out);
  };

  const quick = async (id, patch) => {
    try { const { data } = await api.patch(`/products/${id}/quick`, patch); setProducts((p) => p.map((x) => x._id === id ? data.data : x)); toast.success('Updated'); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">Products</h1></div>
        <Link to="/admin/products/new" className="btn-primary !py-2.5"><Plus size={17} /> Add product</Link>
      </div>

      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <form onSubmit={(e) => { e.preventDefault(); apply({ search: draftSearch.trim() }); }} className="relative sm:col-span-2"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={draftSearch} onChange={(e) => setDraftSearch(e.target.value)} placeholder="Search products" /></form>
          <select className="input" value={filters.category} onChange={(e) => apply({ category: e.target.value })}><option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
          <select className="input" value={filters.status} onChange={(e) => apply({ status: e.target.value })}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? <PageLoader /> : !products.length ? (
        <EmptyState icon={Search} title="No products found" description="Add a product or change the filters." action={<Link to="/admin/products/new" className="btn-primary">Add product</Link>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-sabz-50/70 text-xs uppercase tracking-wider text-muted"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Prices</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Min/Max</th><th className="px-4 py-3">Visible</th><th className="px-4 py-3">Featured</th><th className="px-4 py-3">Sold</th><th className="px-4 py-3"></th></tr></thead>
              <tbody className="divide-y divide-line">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-sabz-50/30">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="h-11 w-11 rounded-lg bg-sabz-50 overflow-hidden shrink-0">{(p.images?.[0]?.url || p.category?.image?.url) && <img src={p.images?.[0]?.url || p.category?.image?.url} alt="" className="h-full w-full object-cover" />}</div><div><div className="font-semibold">{p.name}</div><div className="text-xs text-muted">{p.brand || '—'} {p.unit ? `• ${p.unit}` : ''}</div></div></div></td>
                    <td className="px-4 py-3 text-muted">{p.category?.name || '—'}</td>
                    <td className="px-4 py-3"><div><span className="font-bold text-sabz">{formatPKR(p.price)}</span></div><div className="text-xs text-muted line-through">{formatPKR(p.marketPrice)}</div><div className="text-xs text-mirch">Save {formatPKR(p.savings)}</div></td>
                    <td className="px-4 py-3"><input type="number" min="0" defaultValue={p.stock} onBlur={(e) => { const v = Number(e.target.value); if (v !== p.stock) quick(p._id, { stock: v }); }} className="input !w-20 !py-1.5 !px-2 text-sm" aria-label={`Stock for ${p.name}`} /></td>
                    <td className="px-4 py-3 text-xs text-muted">{p.minQty} / {p.maxQty}</td>
                    <td className="px-4 py-3"><button onClick={() => quick(p._id, { isActive: !p.isActive })} className={`p-2 rounded-lg ${p.isActive ? 'bg-sabz text-white' : 'bg-gray-100 text-gray-500'}`} aria-label="Toggle visible">{p.isActive ? <Eye size={16} /> : <EyeOff size={16} />}</button></td>
                    <td className="px-4 py-3"><button onClick={() => quick(p._id, { isFeatured: !p.isFeatured })} className={`p-2 rounded-lg ${p.isFeatured ? 'bg-haldi text-ink' : 'bg-gray-100 text-gray-400'}`} aria-label="Toggle featured"><Star size={16} fill={p.isFeatured ? 'currentColor' : 'none'} /></button></td>
                    <td className="px-4 py-3 font-semibold">{p.sold}</td>
                    <td className="px-4 py-3"><button onClick={() => navigate(`/admin/products/${p._id}/edit`)} className="inline-flex items-center gap-1 text-sabz font-bold hover:underline"><Pencil size={15} /> Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {products.map((p) => (
              <div key={p._id} className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sabz-50">
                    {(p.images?.[0]?.url || p.category?.image?.url) && <img src={p.images?.[0]?.url || p.category?.image?.url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink">{p.name}</div>
                    <div className="text-xs text-muted">{p.brand || p.category?.name || '—'}{p.unit ? ` • ${p.unit}` : ''}</div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <span className="font-bold text-sabz">{formatPKR(p.price)}</span>
                      <span className="text-xs text-muted line-through">{formatPKR(p.marketPrice)}</span>
                      <span className="text-xs font-semibold text-mirch">Save {formatPKR(p.savings)}</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted">
                  <div className="rounded-lg bg-canvas px-3 py-2">Min / Max <span className="font-semibold text-ink">{p.minQty} / {p.maxQty}</span></div>
                  <div className="rounded-lg bg-canvas px-3 py-2">Sold <span className="font-semibold text-ink">{p.sold}</span></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                    Stock
                    <input type="number" min="0" defaultValue={p.stock} onBlur={(e) => { const v = Number(e.target.value); if (v !== p.stock) quick(p._id, { stock: v }); }} className="input !w-20 !py-1.5 !px-2 text-sm" aria-label={`Stock for ${p.name}`} />
                  </label>
                  <button onClick={() => quick(p._id, { isActive: !p.isActive })} className={`rounded-lg p-2 ${p.isActive ? 'bg-sabz text-white' : 'bg-gray-100 text-gray-500'}`} aria-label="Toggle visible">{p.isActive ? <Eye size={16} /> : <EyeOff size={16} />}</button>
                  <button onClick={() => quick(p._id, { isFeatured: !p.isFeatured })} className={`rounded-lg p-2 ${p.isFeatured ? 'bg-haldi text-ink' : 'bg-gray-100 text-gray-400'}`} aria-label="Toggle featured"><Star size={16} fill={p.isFeatured ? 'currentColor' : 'none'} /></button>
                  <button onClick={() => navigate(`/admin/products/${p._id}/edit`)} className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-sabz"><Pencil size={15} /> Edit</button>
                </div>
              </div>
            ))}
          </div>

          {meta.pages > 1 && <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-3 text-sm sm:flex-row sm:justify-between"><button className="btn-outline !py-2" disabled={meta.page <= 1} onClick={() => apply({ page: meta.page - 1 })}><ChevronLeft size={16} /> Previous</button><span className="text-muted">Page {meta.page} of {meta.pages} ({meta.total} products)</span><button className="btn-outline !py-2" disabled={meta.page >= meta.pages} onClick={() => apply({ page: meta.page + 1 })}>Next <ChevronRight size={16} /></button></div>}
        </div>
      )}
    </div>
  );
}
