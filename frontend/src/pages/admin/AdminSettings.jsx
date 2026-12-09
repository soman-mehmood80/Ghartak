import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save, Plus, Trash2, Send, Store, Truck, MapPin, Mail, Cloud, CheckCircle2, XCircle, Palette, RotateCcw, MessageCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { PageLoader } from '../../components/Loading';
import { useTheme } from '../../context/ThemeContext';
import { DEFAULT_THEME, THEME_FIELDS } from '../../utils/theme';

const emptyZone = { name: '', areas: '', charge: 0, isActive: true };
const emptyArea = { name: '', city: 'Lahore', zoneId: '', charge: 0, minOrder: 0, isActive: true, notes: '' };

export default function AdminSettings() {
  const { refreshTheme } = useTheme();
  const [settings, setSettings] = useState(null);
  const [zones, setZones] = useState([]);
  const [areas, setAreas] = useState([]);
  const [emails, setEmails] = useState('');
  const [waNumbers, setWaNumbers] = useState('');
  const [testWa, setTestWa] = useState('');
  const [testingWa, setTestingWa] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [smtp, setSmtp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [{ data }, smtpRes] = await Promise.all([api.get('/settings/admin'), api.get('/settings/smtp-status').catch(() => ({ data: { data: { configured: false, ok: false } } }))]);
      setSettings(data.data);
      setZones(data.data.deliveryZones || []);
      setAreas(data.data.deliveryAreas || []);
      setEmails((data.data.orderAlertEmails || []).join(', '));
      setWaNumbers((data.data.whatsappAlertNumbers || []).join(', '));
      setSmtp(smtpRes.data.data);
      setTestTo((data.data.orderAlertEmails || [])[0] || data.data.storeEmail || '');
      setTestWa((data.data.whatsappAlertNumbers || [])[0] || '');
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setSettings((p) => ({ ...p, [k]: e.target.value }));
  const setNum = (k) => (e) => setSettings((p) => ({ ...p, [k]: Number(e.target.value || 0) }));
  const setBool = (k) => (e) => setSettings((p) => ({ ...p, [k]: e.target.checked }));
  const setTheme = (k) => (e) => setSettings((p) => ({ ...p, theme: { ...(p.theme || {}), [k]: e.target.value } }));
  const setZone = (idx, key, value) => setZones((p) => p.map((z, i) => (i === idx ? { ...z, [key]: value } : z)));
  const setArea = (idx, key, value) => setAreas((p) => p.map((a, i) => (i === idx ? { ...a, [key]: value } : a)));

  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      await api.put('/settings', { ...settings, deliveryZones: zones, deliveryAreas: areas, orderAlertEmails: emails, whatsappAlertNumbers: waNumbers });
      toast.success('Settings saved'); await load(); await refreshTheme();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const testEmail = async () => {
    setTesting(true);
    try { const { data } = await api.post('/settings/test-email', { to: testTo }); toast.success(data.message || 'Test email sent'); }
    catch (e) { toast.error(getErrorMessage(e)); }
    finally { setTesting(false); }
  };

  const testWhatsApp = async () => {
    setTestingWa(true);
    try { const { data } = await api.post('/settings/test-whatsapp', { to: testWa || waNumbers }); toast.success(data.message || 'Test WhatsApp sent'); }
    catch (e) { toast.error(getErrorMessage(e)); }
    finally { setTestingWa(false); }
  };

  if (loading) return <PageLoader label="Loading settings..." />;
  if (!settings) return <div className="card p-6 text-red-700">{error || 'Could not load settings.'}</div>;

  return (
    <form onSubmit={save} className="max-w-5xl space-y-6">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Admin</p><h1 className="font-display text-3xl font-extrabold">Delivery & settings</h1></div>
      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg font-bold"><Store size={20} className="text-sabz" /> Store</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Store name</label><input className="input" value={settings.storeName || ''} onChange={set('storeName')} /></div>
          <div><label className="label">Urdu wordmark</label><input className="input font-urdu" dir="rtl" value={settings.storeNameUrdu || ''} onChange={set('storeNameUrdu')} /></div>
          <div><label className="label">Phone</label><input className="input" value={settings.storePhone || ''} onChange={set('storePhone')} /></div>
          <div><label className="label">WhatsApp number (digits only)</label><input className="input" value={settings.storeWhatsApp || ''} onChange={set('storeWhatsApp')} /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={settings.storeEmail || ''} onChange={set('storeEmail')} /></div>
          <div><label className="label">Address</label><input className="input" value={settings.storeAddress || ''} onChange={set('storeAddress')} /></div>
        </div>
        <div><label className="label">Delivery time text</label><input className="input" value={settings.deliveryTimeText || ''} onChange={set('deliveryTimeText')} /></div>
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!settings.isStoreOpen} onChange={setBool('isStoreOpen')} className="accent-sabz" /> Store open</label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!settings.smtpConfigured} readOnly disabled /> SMTP configured</label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!settings.cloudinaryConfigured} readOnly disabled /> Cloudinary configured</label>
        </div>
        <div><label className="label">Closed message</label><input className="input" value={settings.storeClosedMessage || ''} onChange={set('storeClosedMessage')} /></div>
      </section>

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg font-bold"><Truck size={20} className="text-sabz" /> Delivery charges</div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label">Minimum order (PKR)</label><input className="input" type="number" min="0" value={settings.minimumOrderAmount || 0} onChange={setNum('minimumOrderAmount')} /></div>
          <div><label className="label">Flat charge when no zones active (PKR)</label><input className="input" type="number" min="0" value={settings.flatDeliveryCharge || 0} onChange={setNum('flatDeliveryCharge')} /></div>
          <div><label className="label">Free delivery above (PKR, 0 = off)</label><input className="input" type="number" min="0" value={settings.freeDeliveryAbove || 0} onChange={setNum('freeDeliveryAbove')} /></div>
        </div>
        <div className="flex items-center justify-between"><h3 className="font-bold">Delivery zones</h3><button type="button" onClick={() => setZones((p) => [...p, { ...emptyZone }])} className="btn-outline !py-2 text-sm"><Plus size={15} /> Add zone</button></div>
        {zones.length === 0 && <p className="text-sm text-muted">No active zones. The flat delivery charge will be used at checkout.</p>}
        <div className="space-y-3">
          {zones.map((z, i) => (
            <div key={z._id || `new-zone-${i}`} className="grid gap-3 sm:grid-cols-[1fr_1fr_140px_90px_44px] rounded-xl border border-line p-3">
              <input className="input" placeholder="Zone name" value={z.name} onChange={(e) => setZone(i, 'name', e.target.value)} />
              <input className="input" placeholder="Areas / distance" value={z.areas} onChange={(e) => setZone(i, 'areas', e.target.value)} />
              <input className="input" type="number" min="0" placeholder="Charge" value={z.charge} onChange={(e) => setZone(i, 'charge', Number(e.target.value || 0))} />
              <label className="flex items-center justify-center gap-1 text-xs font-semibold"><input type="checkbox" checked={!!z.isActive} onChange={(e) => setZone(i, 'isActive', e.target.checked)} className="accent-sabz" /> Active</label>
              <button type="button" onClick={() => setZones((p) => p.filter((_, idx) => idx !== i))} className="flex h-11 w-11 items-center justify-center rounded-xl text-mirch hover:bg-red-50" aria-label="Remove zone"><Trash2 size={17} /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg font-bold"><MapPin size={20} className="text-sabz" /> Delivery areas (checkout limit)</div>
        <p className="text-sm text-muted">Customers can only order in active areas. Charge <strong>0</strong> uses the zone charge; minimum order <strong>0</strong> uses the global minimum.</p>
        <div className="flex items-center justify-between"><h3 className="font-bold">Areas</h3><button type="button" onClick={() => setAreas((p) => [...p, { ...emptyArea }])} className="btn-outline !py-2 text-sm"><Plus size={15} /> Add area</button></div>
        {areas.length === 0 && <p className="text-sm text-amber-700">No areas configured. Every delivery address will be accepted.</p>}
        <div className="space-y-3">
          {areas.map((a, i) => (
            <div key={a._id || `new-area-${i}`} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-2 lg:grid-cols-7">
              <input className="input" placeholder="Area name" value={a.name} onChange={(e) => setArea(i, 'name', e.target.value)} />
              <input className="input" placeholder="City" value={a.city} onChange={(e) => setArea(i, 'city', e.target.value)} />
              <select className="input" value={a.zoneId || ''} onChange={(e) => setArea(i, 'zoneId', e.target.value)} aria-label="Zone">
                <option value="">No zone / flat</option>
                {zones.filter((z) => z.name).map((z) => <option key={z._id || z.name} value={z._id || ''}>{z.name}</option>)}
              </select>
              <input className="input" type="number" min="0" placeholder="Charge override" value={a.charge} onChange={(e) => setArea(i, 'charge', Number(e.target.value || 0))} />
              <input className="input" type="number" min="0" placeholder="Minimum order" value={a.minOrder} onChange={(e) => setArea(i, 'minOrder', Number(e.target.value || 0))} />
              <label className="flex items-center justify-center gap-1 text-xs font-semibold"><input type="checkbox" checked={!!a.isActive} onChange={(e) => setArea(i, 'isActive', e.target.checked)} className="accent-sabz" /> Active</label>
              <button type="button" onClick={() => setAreas((p) => p.filter((_, idx) => idx !== i))} className="flex h-11 w-11 items-center justify-center rounded-xl text-mirch hover:bg-red-50" aria-label="Remove area"><Trash2 size={17} /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-lg font-bold"><Mail size={20} className="text-sabz" /> Notifications & integrations</div>
        <div>
          <label className="label">Order alert email list (comma separated)</label>
          <input className="input" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="you@gmail.com, manager@gmail.com" />
          <p className="mt-1 text-xs text-muted">Every new order and status change is emailed here. The selected rider also gets an assignment email when you assign them.</p>
        </div>
        <div>
          <label className="label">Order alert WhatsApp numbers (comma separated)</label>
          <input className="input" value={waNumbers} onChange={(e) => setWaNumbers(e.target.value)} placeholder="03148462530, 03001234567" inputMode="tel" />
          <p className="mt-1 text-xs text-muted">New orders and status changes are sent to these numbers on WhatsApp. Customers get a delivery update and the assigned rider gets their delivery details. Numbers can be written as 0314… or +92314…</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input className="input flex-1" value={testWa} onChange={(e) => setTestWa(e.target.value)} placeholder="03148462530" inputMode="tel" aria-label="Test WhatsApp number" />
            <button type="button" onClick={testWhatsApp} disabled={testingWa || !(testWa || waNumbers)} className="btn-outline !py-2.5"><MessageCircle size={16} /> {testingWa ? 'Sending…' : 'Send test WhatsApp'}</button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line p-4"><div className="flex items-center gap-2 font-bold text-sm"><Cloud size={17} /> Cloudinary</div><div className={`mt-1 flex items-center gap-1 text-sm ${settings.cloudinaryConfigured ? 'text-sabz' : 'text-mirch'}`}>{settings.cloudinaryConfigured ? <CheckCircle2 size={15} /> : <XCircle size={15} />}{settings.cloudinaryConfigured ? 'Configured' : 'Not configured'}</div></div>
          <div className="rounded-xl border border-line p-4"><div className="flex items-center gap-2 font-bold text-sm"><Mail size={17} /> SMTP</div><div className={`mt-1 flex items-center gap-1 text-sm ${smtp?.ok ? 'text-sabz' : 'text-mirch'}`}>{smtp?.ok ? <CheckCircle2 size={15} /> : <XCircle size={15} />}{smtp?.message || 'Not configured'}</div></div>
          <div className="rounded-xl border border-line p-4"><div className="flex items-center gap-2 font-bold text-sm"><MessageCircle size={17} /> WhatsApp</div><div className={`mt-1 flex items-center gap-1 text-sm ${settings.whatsappConfigured ? 'text-sabz' : 'text-mirch'}`}>{settings.whatsappConfigured ? <CheckCircle2 size={15} /> : <XCircle size={15} />}{settings.whatsappConfigured ? `Connected (${settings.whatsappProvider})` : 'Connect UltraMsg or Cloud API'}</div></div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2"><input className="input flex-1" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="recipient@example.com" /><button type="button" onClick={testEmail} disabled={testing || !testTo} className="btn-outline !py-2.5"><Send size={16} /> {testing ? 'Sending...' : 'Send test email'}</button></div>
      </section>

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-lg font-bold"><Palette size={20} className="text-sabz" /> Theme colors</div>
          <button type="button" onClick={() => setSettings((p) => ({ ...p, theme: { ...DEFAULT_THEME } }))} className="btn-outline !py-2 text-sm"><RotateCcw size={15} /> Reset to default</button>
        </div>
        <p className="text-sm text-muted">Changes apply to the customer store, admin panel and rider app after saving. Choose colors that match your brand.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_FIELDS.map(([key, label]) => {
            const value = settings.theme?.[key] || DEFAULT_THEME[key];
            return (
              <label key={key} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <input type="color" value={value} onChange={setTheme(key)} className="h-10 w-10 cursor-pointer rounded-lg border-0 bg-transparent p-0" aria-label={label} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold">{label}</span>
                  <input className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-1 font-mono text-xs uppercase text-muted" value={value} onChange={setTheme(key)} aria-label={`${label} hex value`} />
                </span>
              </label>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
          <span className="text-xs font-bold text-muted">Preview</span>
          <span className="rounded-lg px-3 py-2 text-xs font-bold text-white" style={{ background: settings.theme?.primary || DEFAULT_THEME.primary }}>Primary button</span>
          <span className="rounded-lg px-3 py-2 text-xs font-bold text-ink" style={{ background: settings.theme?.accent || DEFAULT_THEME.accent }}>Accent badge</span>
          <span className="rounded-lg border px-3 py-2 text-xs" style={{ borderColor: settings.theme?.line || DEFAULT_THEME.line, background: settings.theme?.canvas || DEFAULT_THEME.canvas, color: settings.theme?.ink || DEFAULT_THEME.ink }}>Page style</span>
        </div>
      </section>

      <button type="submit" disabled={saving} className="btn-primary"><Save size={17} /> {saving ? 'Saving...' : 'Save settings'}</button>
    </form>
  );
}
