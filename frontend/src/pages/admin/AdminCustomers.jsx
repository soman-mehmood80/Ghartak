import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, ShieldBan, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDate } from '../../utils/format';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Loading';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/customers', { params: { q: search, page: meta.page, limit: 20 } });
      setCustomers(data.data || []); setMeta(data.meta || meta);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [search, meta.page]); // eslint-disable-line

  const patch = async (id, body, successMsg) => {
    try {
      const key = body.role ? 'roles' : 'block';
      if (key === 'roles') await api.patch(`/admin/customers/${id}/role`, body);
      else await api.patch(`/admin/customers/${id}/block`, body);
      toast.success(successMsg); await load();
    } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="space-y-6">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">Customers</h1></div>
      <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); setMeta((p) => ({ ...p, page: 1 })); }} className="relative max-w-xl"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone" /></form>

      {loading ? <PageLoader /> : !customers.length ? <EmptyState icon={Search} title="No customers found" description="Registered customers will appear here." /> : (
        <div className="card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-sabz-50/70 text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Orders</th><th className="px-5 py-3">Delivered value</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {customers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3"><div className="font-semibold">{u.name}</div><div className="text-xs text-muted">{u.email}</div><div className="text-xs text-muted">{u.phone || '—'}</div></td>
                    <td className="px-5 py-3 text-muted">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3 font-semibold">{u.orderCount}</td>
                    <td className="px-5 py-3 font-bold text-sabz">{formatPKR(u.deliveredValue)}</td>
                    <td className="px-5 py-3"><select className="input !w-32 !py-1.5 text-xs" value={u.role} onChange={(e) => patch(u.id, { role: e.target.value }, 'Role updated')}><option value="customer">Customer</option><option value="admin">Admin</option><option value="rider">Rider</option></select></td>
                    <td className="px-5 py-3"><span className={`badge ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                    <td className="px-5 py-3"><button onClick={() => patch(u.id, {}, u.isBlocked ? 'Customer unblocked' : 'Customer blocked')} className={`inline-flex items-center gap-1 text-sm font-bold hover:underline ${u.isBlocked ? 'text-sabz' : 'text-mirch'}`}>{u.isBlocked ? <ShieldCheck size={15} /> : <ShieldBan size={15} />}{u.isBlocked ? 'Unblock' : 'Block'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line md:hidden">
            {customers.map((u) => (
              <div key={u.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">{u.name}</div>
                    <div className="truncate text-xs text-muted">{u.email}</div>
                    <div className="text-xs text-muted">{u.phone || 'No phone'} • Joined {formatDate(u.createdAt)}</div>
                  </div>
                  <span className={`badge shrink-0 ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sabz-50/50 px-3 py-2 text-sm">
                  <span className="text-muted">{u.orderCount} orders</span>
                  <span className="font-bold text-sabz">{formatPKR(u.deliveredValue)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <select className="input !w-auto flex-1 !py-2 text-xs" value={u.role} onChange={(e) => patch(u.id, { role: e.target.value }, 'Role updated')}>
                    <option value="customer">Customer</option><option value="admin">Admin</option><option value="rider">Rider</option>
                  </select>
                  <button onClick={() => patch(u.id, {}, u.isBlocked ? 'Customer unblocked' : 'Customer blocked')} className={`btn-outline !py-2 text-sm ${u.isBlocked ? 'text-sabz' : 'text-mirch'}`}>
                    {u.isBlocked ? <ShieldCheck size={15} /> : <ShieldBan size={15} />}{u.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {meta.pages > 1 && <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-3 text-sm sm:flex-row sm:justify-between"><button className="btn-outline !py-2" disabled={meta.page <= 1} onClick={() => setMeta((p) => ({ ...p, page: p.page - 1 }))}><ChevronLeft size={16} /> Previous</button><span className="text-muted">Page {meta.page} of {meta.pages}</span><button className="btn-outline !py-2" disabled={meta.page >= meta.pages} onClick={() => setMeta((p) => ({ ...p, page: p.page + 1 }))}>Next <ChevronRight size={16} /></button></div>}
        </div>
      )}
    </div>
  );
}
