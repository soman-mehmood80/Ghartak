import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Printer, CheckCircle2, XCircle, Mail, Truck, MessageCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatPKR, formatDateTime, STATUS_LABELS } from '../../utils/format';
import { waLink } from '../../utils/whatsapp';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loading';

const NEXT = { placed: 'confirmed', confirmed: 'packed', packed: 'out_for_delivery', out_for_delivery: 'delivered' };
const NEXT_LABEL = { confirmed: 'Confirm order', packed: 'Mark packed', out_for_delivery: 'Mark out for delivery', delivered: 'Mark delivered' };
const STATUSES = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [notify, setNotify] = useState(true);
  const [riders, setRiders] = useState([]);
  const [riderId, setRiderId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [{ data }, ridersRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get('/admin/riders').catch(() => ({ data: { data: [] } })),
      ]);
      setOrder(data.data);
      setStatus(data.data.status);
      setRiders(ridersRes.data.data || []);
      setRiderId(data.data.rider?._id ? String(data.data.rider._id) : '');
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  const updateStatus = async (next, customNote = note) => {
    if (!next || next === order.status) return;
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/admin/${id}/status`, { status: next, note: customNote, notifyCustomer: notify });
      setOrder(data.data);
      setStatus(data.data.status);
      toast.success(`Order marked ${STATUS_LABELS[next] || next}`);
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const cancel = async () => {
    const reason = window.prompt('Cancellation reason (this will be emailed to the customer):') || 'Cancelled by admin';
    await updateStatus('cancelled', reason);
  };

  const markPaid = async () => {
    setBusy(true);
    try { const { data } = await api.patch(`/orders/admin/${id}/pay`); setOrder(data.data); toast.success('Cash received marked'); }
    catch (e) { toast.error(getErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const assignRider = async (value) => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/orders/admin/${id}/assign`, { riderId: value });
      toast.success(data.message || (value ? 'Rider assigned' : 'Rider unassigned'));
      await load();
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setBusy(false); }
  };

  if (loading) return <PageLoader label="Loading order..." />;
  if (!order) return <div className="card p-8 text-center text-red-600">Order not found. <Link to="/admin/orders" className="text-sabz font-bold ml-2">Back to orders</Link></div>;

  const next = NEXT[order.status];
  const a = order.shippingAddress || {};

  return (
    <div>
      <div className="print:hidden space-y-6">
        <button onClick={() => navigate('/admin/orders')} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-sabz"><ArrowLeft size={16} /> Back to orders</button>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-3xl font-extrabold">{order.orderNumber}</h1><StatusBadge status={order.status} /></div>
            <p className="text-sm text-muted mt-1">Placed {formatDateTime(order.createdAt)} • {order.customerSnapshot?.name}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => window.print()} className="btn-outline !py-2.5 text-sm"><Printer size={16} /> Delivery slip</button>
            {next && <button disabled={busy} onClick={() => updateStatus(next)} className="btn-primary !py-2.5 text-sm"><CheckCircle2 size={16} /> {NEXT_LABEL[next]}</button>}
            {['placed', 'confirmed'].includes(order.status) && <button disabled={busy} onClick={cancel} className="btn-danger !py-2.5 text-sm"><XCircle size={16} /> Cancel</button>}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Items ({order.items?.length || 0})</h2>
              <div className="divide-y divide-line">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 py-3">
                    <div className="h-14 w-14 rounded-xl bg-sabz-50 overflow-hidden shrink-0">{(item.imageSnapshot || item.categoryImageSnapshot) ? <img src={item.imageSnapshot || item.categoryImageSnapshot} alt="" className="h-full w-full object-cover" /> : null}</div>
                    <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{item.nameSnapshot}</div><div className="text-xs text-muted">{item.unitSnapshot} × {item.quantity} • Bazaar {formatPKR(item.marketPrice)}</div></div>
                    <div className="text-right"><div className="font-bold">{formatPKR(item.lineTotal)}</div><div className="text-xs text-sabz">Save {formatPKR(item.lineSavings)}</div></div>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-line pt-4 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted">Items total</span><span>{formatPKR(order.itemsTotal)}</span></div>
                <div className="flex justify-between"><span className="text-muted">Delivery ({order.deliveryZone?.name})</span><span>{formatPKR(order.deliveryCharge)}</span></div>
                <div className="flex justify-between font-display text-xl font-extrabold"><span>Total</span><span className="text-sabz">{formatPKR(order.totalAmount)}</span></div>
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Status history</h2>
              <div className="space-y-2">
                {[...(order.statusHistory || [])].reverse().map((h, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-xl bg-sabz-50/70 px-4 py-3">
                    <div className="h-2.5 w-2.5 rounded-full bg-sabz mt-1.5 shrink-0" />
                    <div className="min-w-0"><div className="text-sm font-semibold">{STATUS_LABELS[h.status] || h.status}</div><div className="text-xs text-muted">{formatDateTime(h.changedAt)}{h.note ? ` — ${h.note}` : ''}</div></div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Update status</h2>
              <label className="label">New status</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
              <label className="label mt-3">Note / reason</label>
              <textarea className="input min-h-[90px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the customer (optional)" />
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="accent-sabz" /><Mail size={15} /> Email the customer about this update</label>
              <p className="mt-1 text-xs text-muted">Admin order alerts are always sent to the order alert email list.</p>
              <button disabled={busy || status === order.status} onClick={() => updateStatus(status)} className="btn-primary w-full mt-4">Update status</button>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Payment</h2>
              <div className="rounded-xl bg-sabz-50 px-4 py-3 text-sm"><div className="text-muted">Method</div><div className="font-bold">Cash on Delivery</div></div>
              <div className="mt-2 rounded-xl bg-sabz-50 px-4 py-3 text-sm"><div className="text-muted">Status</div><div className={`font-bold ${order.paymentStatus === 'paid' ? 'text-sabz' : 'text-amber-700'}`}>{order.paymentStatus}</div></div>
              {order.paymentStatus !== 'paid' && <button onClick={markPaid} disabled={busy} className="btn-primary w-full mt-4"><CheckCircle2 size={16} /> Mark cash received</button>}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4 flex items-center gap-2"><Truck size={20} className="text-sabz" /> Delivery rider</h2>
              {order.rider ? (
                <div className="rounded-xl bg-sabz-50 px-4 py-3 text-sm mb-3">
                  <div className="font-bold">{order.rider.name}</div>
                  <div className="text-muted">{order.rider.phone || 'No phone'}</div>
                  <div className="text-muted">{order.rider.email}</div>
                </div>
              ) : (
                <p className="text-sm text-muted mb-3">No rider assigned yet.</p>
              )}
              <label className="label">Assign rider</label>
              <select
                className="input"
                value={riderId}
                disabled={busy || ['delivered', 'cancelled'].includes(order.status)}
                onChange={(e) => assignRider(e.target.value)}
              >
                <option value="">Unassigned</option>
                {riders.map((r) => <option key={r._id} value={r._id}>{r.name}{r.phone ? ` — ${r.phone}` : ''}</option>)}
              </select>
              {!riders.length && <p className="text-xs text-muted mt-2">No riders yet. Add one from Admin &gt; Riders.</p>}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Customer & delivery</h2>
              <div className="text-sm leading-6">
                <div className="font-semibold">{order.customerSnapshot?.name}</div>
                <div className="text-muted">{order.customerSnapshot?.email}</div>
                <div className="text-muted">{order.customerSnapshot?.phone}</div>
                <div className="mt-3 border-t border-line pt-3">{a.fullName}<br />{a.phone}<br />{[a.line1, a.line2, a.area, a.city, a.postalCode].filter(Boolean).join(', ')}</div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {a.phone && (
                  <a
                    href={waLink(a.phone, `Assalam-o-Alaikum ${a.fullName || ''}, this is Ghar Tak about your order ${order.orderNumber}. Total to collect is ${formatPKR(order.totalAmount)}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline !py-2 text-sm"
                  >
                    <MessageCircle size={15} /> WhatsApp customer
                  </a>
                )}
                {order.customerSnapshot?.email && (
                  <a href={`mailto:${order.customerSnapshot.email}`} className="btn-outline !py-2 text-sm"><Mail size={15} /> Email customer</a>
                )}
              </div>
              {order.note && <div className="mt-3 text-sm"><span className="font-semibold">Customer note:</span> <span className="text-muted">{order.note}</span></div>}
              {order.adminNote && <div className="mt-1 text-sm"><span className="font-semibold">Admin note:</span> <span className="text-muted">{order.adminNote}</span></div>}
            </section>
          </div>
        </div>
      </div>

      {/* Printable delivery slip */}
      <div className="hidden print:block">
        <div className="border-b-4 border-sabz pb-4 mb-6">
          <h1 className="font-display text-3xl font-extrabold text-sabz">Ghar Tak – Delivery Slip</h1>
          <p className="text-sm text-muted">Order {order.orderNumber} • {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="grid grid-cols-2 gap-8 mb-6 text-sm">
          <div><h2 className="font-bold text-lg mb-2">Deliver to</h2><p>{a.fullName}<br />{a.phone}<br />{[a.line1, a.line2, a.area, a.city, a.postalCode].filter(Boolean).join(', ')}</p></div>
          <div><h2 className="font-bold text-lg mb-2">Order details</h2><p>Zone: {order.deliveryZone?.name || 'Flat rate'}<br />Payment: COD<br />Total to collect: <strong>{formatPKR(order.totalAmount)}</strong></p>{order.note && <p className="mt-2">Note: {order.note}</p>}</div>
        </div>
        <table className="w-full text-left text-sm border-collapse">
          <thead><tr className="bg-sabz-50"><th className="border border-line p-2">Item</th><th className="border border-line p-2">Qty</th><th className="border border-line p-2">Unit price</th><th className="border border-line p-2">Total</th></tr></thead>
          <tbody>{order.items.map((i, idx) => <tr key={idx}><td className="border border-line p-2">{i.nameSnapshot} ({i.unitSnapshot})</td><td className="border border-line p-2">{i.quantity}</td><td className="border border-line p-2">{formatPKR(i.unitPrice)}</td><td className="border border-line p-2">{formatPKR(i.lineTotal)}</td></tr>)}</tbody>
        </table>
        <div className="mt-10 grid grid-cols-2 gap-8 text-sm"><div><div className="border-t border-ink pt-2">Packed by</div></div><div><div className="border-t border-ink pt-2">Received by / signature</div></div></div>
      </div>
      <style>{`@media print { body * { visibility: hidden; } .print\\:block, .print\\:block * { visibility: visible; } .print\\:block { position: absolute; inset: 0; width: 100%; padding: 24px; background: white; } }`}</style>
    </div>
  );
}
