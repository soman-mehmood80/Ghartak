import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ImagePlus, X, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { PageLoader } from '../../components/Loading';

const empty = { name: '', category: '', description: '', brand: '', unit: '', marketPrice: '', price: '', stock: 0, minQty: 1, maxQty: 50, isFeatured: false, isActive: true, tags: '' };

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [categories, setCategories] = useState([]);
  const [existing, setExisting] = useState([]);
  const [removeIds, setRemoveIds] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/categories/admin/all').then((r) => setCategories((r.data.data || []).filter((c) => c.isActive))).catch((e) => toast.error(getErrorMessage(e)));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    let mounted = true;
    api.get(`/products/${id}`).then((r) => {
      if (!mounted) return;
      const p = r.data.data;
      setForm({
        name: p.name || '', category: p.category?._id || p.category || '', description: p.description || '', brand: p.brand || '', unit: p.unit || '',
        marketPrice: p.marketPrice ?? '', price: p.price ?? '', stock: p.stock ?? 0, minQty: p.minQty ?? 1, maxQty: p.maxQty ?? 50,
        isFeatured: !!p.isFeatured, isActive: !!p.isActive, tags: (p.tags || []).join(', '),
      });
      setExisting(p.images || []);
    }).catch((e) => mounted && setError(getErrorMessage(e))).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [id, isEdit]);

  const kept = useMemo(() => existing.filter((img) => !removeIds.includes(img.publicId)), [existing, removeIds]);
  const totalImages = kept.length + files.length;
  const previews = useMemo(() => files.map((f) => ({ url: URL.createObjectURL(f), name: f.name })), [files]);

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));
  const setCheck = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.checked }));

  const onFiles = (e) => {
    const incoming = Array.from(e.target.files || []);
    const room = Math.max(0, 6 - totalImages);
    if (incoming.length > room) toast.error(`You can keep up to 6 images. Only ${room} more allowed.`);
    setFiles((prev) => [...prev, ...incoming].slice(0, room));
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (typeof v === 'boolean') body.append(k, v ? 'true' : 'false');
        else body.append(k, v ?? '');
      });
      body.append('keepImages', JSON.stringify(kept.map((img) => ({ url: img.url, publicId: img.publicId }))));
      files.forEach((f) => body.append('images', f));

      if (isEdit) await api.put(`/products/${id}`, body);
      else await api.post('/products', body);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader label="Loading product..." />;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/admin/products')} className="p-2 -ml-2 rounded-lg hover:bg-sabz-50" aria-label="Back"><ArrowLeft size={20} /></button>
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">{isEdit ? 'Edit product' : 'Add product'}</h1></div>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold">Basic details</h2>
            <div><label className="label">Product name *</label><input className="input" value={form.name} onChange={set('name')} required /></div>
            <div><label className="label">Category *</label><select className="input" value={form.category} onChange={set('category')} required><option value="">Select category</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
            <div><label className="label">Description</label><textarea className="input min-h-[100px]" value={form.description} onChange={set('description')} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Brand</label><input className="input" value={form.brand} onChange={set('brand')} /></div><div><label className="label">Pack size / unit</label><input className="input" value={form.unit} onChange={set('unit')} placeholder="e.g. 5 kg, 1 L, 12 pcs" /></div></div>
            <div><label className="label">Search tags</label><input className="input" value={form.tags} onChange={set('tags')} placeholder="atta, roti, flour (comma separated)" /></div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold mb-4">Images</h2>
            <p className="text-xs text-muted mb-4">Up to 6 images. Uploaded to Cloudinary with automatic resize and format. Products without photos show a coloured category tile.</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {kept.map((img, i) => (
                <div key={img.publicId || i} className="relative aspect-square rounded-xl overflow-hidden border border-line">
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setRemoveIds((p) => [...p, img.publicId])} className="absolute top-1.5 right-1.5 rounded-full bg-white/90 p-1 text-mirch" aria-label="Remove image"><X size={14} /></button>
                </div>
              ))}
              {previews.map((img, i) => (
                <div key={`new-${i}`} className="relative aspect-square rounded-xl overflow-hidden border border-dashed border-sabz">
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                  <div className="absolute bottom-0 inset-x-0 bg-sabz/80 text-white text-[10px] truncate px-1 py-0.5">{img.name}</div>
                  <button type="button" onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))} className="absolute top-1.5 right-1.5 rounded-full bg-white/90 p-1 text-mirch" aria-label="Remove new image"><X size={14} /></button>
                </div>
              ))}
              {totalImages < 6 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-line flex flex-col items-center justify-center gap-1 text-muted cursor-pointer hover:border-sabz hover:text-sabz">
                  <ImagePlus size={22} /><span className="text-xs font-semibold">Add image</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={onFiles} className="sr-only" />
                </label>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5 space-y-4">
            <h2 className="font-display text-lg font-bold">Pricing & stock</h2>
            <div><label className="label">Bazaar price (PKR) *</label><input className="input" type="number" min="0" value={form.marketPrice} onChange={set('marketPrice')} required /></div>
            <div><label className="label">Ghar Tak wholesale price (PKR) *</label><input className="input" type="number" min="0" value={form.price} onChange={set('price')} required /></div>
            <div><label className="label">Stock *</label><input className="input" type="number" min="0" value={form.stock} onChange={set('stock')} required /></div>
            <div className="grid grid-cols-2 gap-3"><div><label className="label">Min qty</label><input className="input" type="number" min="1" value={form.minQty} onChange={set('minQty')} /></div><div><label className="label">Max qty</label><input className="input" type="number" min="1" value={form.maxQty} onChange={set('maxQty')} /></div></div>
          </section>

          <section className="card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold">Visibility</h2>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={setCheck('isActive')} className="accent-sabz" /> Visible in store</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={setCheck('isFeatured')} className="accent-sabz" /> Feature on home / Aaj ka rate</label>
          </section>

          <button type="submit" disabled={saving || !categories.length} className="btn-primary w-full"><Save size={17} /> {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}</button>
          <Link to="/admin/products" className="btn-ghost w-full text-sm">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
