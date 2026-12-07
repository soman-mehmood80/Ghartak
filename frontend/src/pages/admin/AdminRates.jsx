import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgePercent, Search, Save, Star, Eye, EyeOff, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR } from '../../utils/format';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';

const priceOf = (product, draft, key) => {
  const value = draft?.[key];
  return value === undefined || value === '' ? String(product[key] ?? '') : value;
};

export default function AdminRates() {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ search: '', page: 1 });

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    api.get('/products/admin/all', { params: { ...filters, limit: 20 } })
      .then((r) => {
        if (!mounted) return;
        setProducts(r.data.data || []);
        setMeta(r.data.meta || { page: 1, pages: 1, total: 0 });
        setDrafts({});
      })
      .catch((e) => mounted && setError(getErrorMessage(e)))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [filters.search, filters.page]); // eslint-disable-line

  const applySearch = (e) => {
    e.preventDefault();
    setFilters({ search: search.trim(), page: 1 });
  };

  const setDraft = (id, key) => (e) => {
    const value = e.target.value;
    setDrafts((p) => ({ ...p, [id]: { ...(p[id] || {}), [key]: value } }));
  };

  const isDirty = (p) => {
    const d = drafts[p._id];
    if (!d) return false;
    return Object.keys(d).some((key) => String(d[key]) !== String(p[key] ?? ''));
  };

  const saveRate = async (p) => {
    const price = Number(priceOf(p, drafts[p._id], 'price'));
    const marketPrice = Number(priceOf(p, drafts[p._id], 'marketPrice'));
    if (!Number.isFinite(price) || !Number.isFinite(marketPrice) || price < 0 || marketPrice < 0) {
      return toast.error('Enter valid prices for both fields.');
    }
    if (price > marketPrice) return toast.error('Ghar Tak price cannot be higher than the bazaar price.');

    setSavingId(p._id);
    try {
      const { data } = await api.patch(`/products/${p._id}/quick`, { price, marketPrice });
      setProducts((prev) => prev.map((x) => (x._id === p._id ? data.data : x)));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[p._id];
        return next;
      });
      toast.success(`${p.name} rate updated`);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setSavingId(''); }
  };

  const toggleFeatured = async (p) => {
    setSavingId(p._id);
    try {
      const { data } = await api.patch(`/products/${p._id}/quick`, { isFeatured: !p.isFeatured });
      setProducts((prev) => prev.map((x) => (x._id === p._id ? data.data : x)));
      toast.success(p.isFeatured ? `${p.name} removed from Aaj ka Rate` : `${p.name} added to Aaj ka Rate`);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setSavingId(''); }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p>
        <h1 className="font-display text-3xl font-extrabold">Aaj ka Rate</h1>
        <p className="text-sm text-muted mt-1">Manage the price board shown on the home page. Set today&apos;s bazaar and Ghar Tak prices, and choose which items appear.</p>
      </div>

      <div className="rounded-2xl border border-sabz/20 bg-sabz-50/60 p-4 sm:p-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sabz text-white"><BadgePercent size={20} /></span>
        <div className="text-sm text-ink">
          <div className="font-bold">How the rate board works</div>
          <p className="mt-1 text-muted leading-relaxed">
            Items marked <span className="font-semibold text-sabz">Aaj ka Rate</span> appear on the home page with their bazaar price crossed out and your selling price in yellow. Changes go live immediately.
          </p>
        </div>
      </div>

      <div className="card p-4">
        <form onSubmit={applySearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products to add or update rates" />
          </div>
          <button type="submit" className="btn-primary sm:w-auto">Search</button>
        </form>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? <PageLoader label="Loading rate board..." /> : !products.length ? (
        <EmptyState icon={Search} title="No products found" description="Try another search, or add products first." action={<Link to="/admin/products" className="btn-primary">Manage products</Link>} />
      ) : (
        <div className="space-y-3">
          {products.map((p) => {
            const dirty = isDirty(p);
            const busy = savingId === p._id;
            return (
              <article key={p._id} className={`card p-4 sm:p-5 transition ${p.isFeatured ? 'border-sabz/40' : ''}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sabz-50">
                      {(p.images?.[0]?.url || p.category?.image?.url) && (
                        <img src={p.images?.[0]?.url || p.category?.image?.url} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-semibold text-ink">{p.name}</h2>
                        {p.isFeatured && <span className="rounded-full bg-sabz px-2 py-0.5 text-[10px] font-bold text-white">On rate board</span>}
                        {!p.isActive && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">Hidden</span>}
                      </div>
                      <div className="text-xs text-muted">
                        {p.category?.name || 'Uncategorised'}{p.unit ? ` • ${p.unit}` : ''} • Save {formatPKR(Math.max(0, Number(priceOf(p, drafts[p._id], 'marketPrice')) - Number(priceOf(p, drafts[p._id], 'price')) || 0))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:w-[300px]">
                    <div>
                      <label className="label !mb-1 text-[11px]">Bazaar price</label>
                      <input
                        type="number" min="0" step="0.01"
                        className="input !py-2"
                        value={priceOf(p, drafts[p._id], 'marketPrice')}
                        onChange={setDraft(p._id, 'marketPrice')}
                        aria-label={`Bazaar price for ${p.name}`}
                      />
                    </div>
                    <div>
                      <label className="label !mb-1 text-[11px]">Ghar Tak price</label>
                      <input
                        type="number" min="0" step="0.01"
                        className="input !py-2"
                        value={priceOf(p, drafts[p._id], 'price')}
                        onChange={setDraft(p._id, 'price')}
                        aria-label={`Ghar Tak price for ${p.name}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => saveRate(p)}
                      disabled={busy || !dirty}
                      className={`btn-primary !py-2 text-sm ${!dirty ? 'opacity-50' : ''}`}
                    >
                      <Save size={15} /> {busy ? 'Saving...' : 'Save rate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFeatured(p)}
                      disabled={busy}
                      className={`!py-2 text-sm ${p.isFeatured ? 'btn-accent' : 'btn-outline'}`}
                      title={p.isFeatured ? 'Remove from Aaj ka Rate' : 'Show in Aaj ka Rate'}
                    >
                      <Star size={15} fill={p.isFeatured ? 'currentColor' : 'none'} />
                      {p.isFeatured ? 'On rate board' : 'Add to rate board'}
                    </button>
                    <Link to={`/admin/products/${p._id}/edit`} className="btn-ghost !py-2 text-sm text-muted" title="Edit full product">
                      <Pencil size={15} />
                    </Link>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1"><Eye size={12} /> {p.isActive ? 'Visible in shop' : 'Hidden from shop'}</span>
                  <span className="inline-flex items-center gap-1"><EyeOff size={12} /> Toggle visibility in Products</span>
                  {dirty && <span className="font-semibold text-amber-700">Unsaved price change</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {meta.pages > 1 && (
        <div className="flex flex-col items-center gap-2 text-sm sm:flex-row sm:justify-between">
          <button type="button" className="btn-outline !py-2" disabled={meta.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="text-muted">Page {meta.page} of {meta.pages} ({meta.total} products)</span>
          <button type="button" className="btn-outline !py-2" disabled={meta.page >= meta.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
