import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2, Eye, EyeOff, ImagePlus, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { PageLoader } from '../../components/Loading';

const empty = { name: '', description: '', icon: '', sortOrder: 0, isActive: true };

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [files, setFiles] = useState([]);
  const [removeImage, setRemoveImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get('/categories/admin/all'); setCategories(data.data || []); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const reset = () => { setForm(empty); setEditingId(null); setFiles([]); setRemoveImage(false); setError(''); };

  const edit = (c) => {
    setEditingId(c._id);
    setForm({ name: c.name, description: c.description || '', icon: c.icon || '', sortOrder: c.sortOrder || 0, isActive: !!c.isActive });
    setFiles([]); setRemoveImage(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, typeof v === 'boolean' ? String(v) : String(v ?? '')));
      body.append('removeImage', removeImage ? 'true' : 'false');
      if (files[0]) body.append('image', files[0]);
      if (editingId) await api.put(`/categories/${editingId}`, body);
      else await api.post('/categories', body);
      toast.success(editingId ? 'Category updated' : 'Category created');
      reset(); await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const toggle = async (c) => {
    try { await api.put(`/categories/${c._id}`, { isActive: !c.isActive, name: c.name }); await load(); toast.success('Visibility updated'); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"? This cannot be undone.`)) return;
    try { await api.delete(`/categories/${c._id}`); toast.success('Category deleted'); await load(); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="space-y-6">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">Categories</h1></div>

      <form onSubmit={submit} className="card p-5 sm:p-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><p className="font-display text-lg font-bold">{editingId ? `Editing: ${form.name}` : 'Add category'}</p></div>
        {error && <div className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div><label className="label">Name *</label><input className="input" value={form.name} onChange={set('name')} required /></div>
        <div><label className="label">Icon name / emoji</label><input className="input" value={form.icon} onChange={set('icon')} placeholder="e.g. Wheat or 🌾" /></div>
        <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input min-h-[70px]" value={form.description} onChange={set('description')} /></div>
        <div><label className="label">Sort order</label><input className="input" type="number" value={form.sortOrder} onChange={set('sortOrder')} /></div>
        <div className="flex items-end"><label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="accent-sabz" /> Visible</label></div>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-sabz hover:bg-sabz-50"><ImagePlus size={16} /> {files[0]?.name || 'Choose image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { setFiles(Array.from(e.target.files || []).slice(0, 1)); setRemoveImage(false); }} /></label>
          {(editingId && form.isActive !== undefined && categories.find((c) => c._id === editingId)?.image?.url) && !removeImage && (
            <button type="button" onClick={() => setRemoveImage(true)} className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-sm text-mirch"><X size={14} /> Remove current image</button>
          )}
          <div className="ml-auto flex gap-2"><button type="button" onClick={reset} className="btn-ghost !py-2.5 text-sm">Clear</button><button type="submit" disabled={saving} className="btn-primary !py-2.5">{saving ? 'Saving...' : editingId ? 'Save category' : 'Add category'}</button></div>
        </div>
      </form>

      {loading ? <PageLoader /> : (
        <div className="card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-sabz-50/70 text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Category</th><th className="px-5 py-3">Description</th><th className="px-5 py-3">Products</th><th className="px-5 py-3">Order</th><th className="px-5 py-3">Visible</th><th className="px-5 py-3"></th></tr></thead>
              <tbody className="divide-y divide-line">
                {categories.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3"><div className="flex items-center gap-3"><div className="h-10 w-10 rounded-lg bg-sabz-50 overflow-hidden flex items-center justify-center text-lg">{c.image?.url ? <img src={c.image.url} alt="" className="h-full w-full object-cover" /> : (c.icon || '🛍️')}</div><div><div className="font-semibold">{c.name}</div><div className="text-xs text-muted">/{c.slug}</div></div></div></td>
                    <td className="px-5 py-3 text-muted max-w-xs truncate">{c.description || '—'}</td>
                    <td className="px-5 py-3"><span className={`badge ${c.productCount > 0 ? 'bg-sabz-50 text-sabz' : 'bg-gray-100 text-gray-600'}`}>{c.productCount || 0}</span></td>
                    <td className="px-5 py-3 text-muted">{c.sortOrder}</td>
                    <td className="px-5 py-3"><button onClick={() => toggle(c)} className={`p-2 rounded-lg ${c.isActive ? 'bg-sabz text-white' : 'bg-gray-100 text-gray-500'}`} aria-label="Toggle visibility">{c.isActive ? <Eye size={16} /> : <EyeOff size={16} />}</button></td>
                    <td className="px-5 py-3 flex gap-2"><button onClick={() => edit(c)} className="text-sabz font-bold hover:underline">Edit</button><button onClick={() => remove(c)} disabled={c.productCount > 0} title={c.productCount > 0 ? 'Move products before deleting' : 'Delete'} className="text-mirch font-bold hover:underline disabled:opacity-40 disabled:no-underline inline-flex items-center gap-1"><Trash2 size={14} /> Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {categories.map((c) => (
              <div key={c._id} className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sabz-50 text-lg">{c.image?.url ? <img src={c.image.url} alt="" className="h-full w-full object-cover" /> : (c.icon || '🛍️')}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink">{c.name}</div>
                    <div className="text-xs text-muted">/{c.slug}</div>
                    <div className="mt-1 line-clamp-2 text-xs text-muted">{c.description || 'No description'}</div>
                    <div className="mt-1 text-xs text-muted">{c.productCount || 0} products • Order {c.sortOrder}</div>
                  </div>
                  <button onClick={() => toggle(c)} className={`shrink-0 rounded-lg p-2 ${c.isActive ? 'bg-sabz text-white' : 'bg-gray-100 text-gray-500'}`} aria-label="Toggle visibility">{c.isActive ? <Eye size={16} /> : <EyeOff size={16} />}</button>
                </div>
                <div className="flex items-center gap-4 text-sm font-bold">
                  <button onClick={() => edit(c)} className="text-sabz hover:underline">Edit</button>
                  <button onClick={() => remove(c)} disabled={c.productCount > 0} title={c.productCount > 0 ? 'Move products before deleting' : 'Delete'} className="inline-flex items-center gap-1 text-mirch hover:underline disabled:opacity-40 disabled:no-underline"><Trash2 size={14} /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
