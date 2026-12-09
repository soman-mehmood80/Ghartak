import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Truck, UserPlus, Plus, Phone, Mail, ShieldBan, ShieldCheck, Trash2, Pencil, Save, X, MessageCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';

const emptyForm = { name: '', email: '', phone: '', password: '' };

export default function AdminRiders() {
  const [riders, setRiders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', password: '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/riders');
      setRiders(data.data || []);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/riders', form);
      toast.success('Rider account created');
      setForm(emptyForm);
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const startEdit = (rider) => {
    setEditing(rider);
    setEditForm({ name: rider.name || '', phone: rider.phone || '', password: '' });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      await api.patch(`/admin/riders/${editing._id}`, {
        name: editForm.name,
        phone: editForm.phone,
        password: editForm.password || undefined,
      });
      toast.success('Rider updated');
      setEditing(null);
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSavingEdit(false); }
  };

  const toggleBlock = async (rider) => {    try {
      await api.patch(`/admin/customers/${rider._id}/block`);
      toast.success(rider.isBlocked ? 'Rider unblocked' : 'Rider blocked');
      await load();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const remove = async (rider) => {
    if (!window.confirm(`Remove rider "${rider.name}"? Assigned orders will be unassigned.`)) return;
    try {
      await api.delete(`/admin/riders/${rider._id}`);
      toast.success('Rider removed');
      await load();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">Delivery riders</h1><p className="text-sm text-muted mt-1">Create rider logins and assign them to orders from the order detail page.</p></div>

      <form onSubmit={create} className="card p-5 sm:p-6">
        <div className="flex items-center gap-2 font-display text-lg font-bold mb-4"><UserPlus size={20} className="text-sabz" /> Add rider account</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Full name *</label><input className="input" value={form.name} onChange={set('name')} required /></div>
          <div><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={set('email')} required /></div>
          <div><label className="label">WhatsApp phone</label><input className="input" value={form.phone} onChange={set('phone')} placeholder="03xx xxxxxxx" inputMode="tel" /></div>
          <div><label className="label">Temporary password *</label><input className="input" type="password" minLength={8} value={form.password} onChange={set('password')} required autoComplete="new-password" /></div>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted"><MessageCircle size={13} className="mt-0.5 shrink-0" /> New delivery details are sent to this WhatsApp number when you assign an order.</p>
        <button type="submit" disabled={saving} className="btn-primary mt-4"><Plus size={16} /> {saving ? 'Creating...' : 'Create rider'}</button>
      </form>

      {editing && (
        <form onSubmit={saveEdit} className="card border-sabz/40 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold"><Pencil size={19} className="text-sabz" /> Edit {editing.name}</div>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost !p-2" aria-label="Cancel edit"><X size={18} /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="label">Full name</label><input className="input" value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} required /></div>
            <div><label className="label">WhatsApp phone</label><input className="input" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} placeholder="03xx xxxxxxx" inputMode="tel" /></div>
            <div><label className="label">New password (optional)</label><input className="input" type="password" minLength={8} value={editForm.password} onChange={(e) => setEditForm((p) => ({ ...p, password: e.target.value }))} placeholder="Leave empty to keep" autoComplete="new-password" /></div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={savingEdit} className="btn-primary !py-2.5"><Save size={16} /> {savingEdit ? 'Saving...' : 'Save rider'}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-outline !py-2.5">Cancel</button>
          </div>
        </form>
      )}

      {loading ? <PageLoader /> : !riders.length ? <EmptyState icon={Truck} title="No riders yet" description="Create a rider account above, then assign it to orders." /> : (
        <div className="card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-sabz-50/70 text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Rider</th><th className="px-5 py-3">Phone</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {riders.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3"><div className="font-semibold">{r.name}</div><div className="flex items-center gap-1 text-xs text-muted"><Mail size={12} /> {r.email}</div></td>
                    <td className="px-5 py-3 text-muted"><span className="inline-flex items-center gap-1"><Phone size={13} /> {r.phone || '—'}</span></td>
                    <td className="px-5 py-3"><span className={`badge ${r.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{r.isBlocked ? 'Blocked' : 'Active'}</span></td>
                    <td className="px-5 py-3"><div className="flex items-center gap-4"><button onClick={() => startEdit(r)} className="inline-flex items-center gap-1 text-sm font-bold text-sabz hover:underline"><Pencil size={15} /> Edit</button><button onClick={() => toggleBlock(r)} className={`inline-flex items-center gap-1 text-sm font-bold hover:underline ${r.isBlocked ? 'text-sabz' : 'text-mirch'}`}>{r.isBlocked ? <ShieldCheck size={15} /> : <ShieldBan size={15} />}{r.isBlocked ? 'Unblock' : 'Block'}</button><button onClick={() => remove(r)} className="inline-flex items-center gap-1 text-sm font-bold text-mirch hover:underline" title="Remove rider"><Trash2 size={15} /> Remove</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {riders.map((r) => (
              <div key={r._id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-ink">{r.name}</div>
                    <div className="flex items-center gap-1 truncate text-xs text-muted"><Mail size={12} /> {r.email}</div>
                    <div className="flex items-center gap-1 text-xs text-muted"><Phone size={12} /> {r.phone || 'No phone'}</div>
                  </div>
                  <span className={`badge shrink-0 ${r.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{r.isBlocked ? 'Blocked' : 'Active'}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => startEdit(r)} className="btn-outline !py-2 text-sm text-sabz"><Pencil size={15} /> Edit</button>
                  <button onClick={() => toggleBlock(r)} className={`btn-outline !py-2 text-sm ${r.isBlocked ? 'text-sabz' : 'text-mirch'}`}>{r.isBlocked ? <ShieldCheck size={15} /> : <ShieldBan size={15} />}{r.isBlocked ? 'Unblock' : 'Block'}</button>
                  <button onClick={() => remove(r)} className="btn-ghost !py-2 text-sm text-mirch"><Trash2 size={15} /> Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
