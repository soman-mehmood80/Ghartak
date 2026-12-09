import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Phone, Lock, MapPin, Navigation, CheckCircle2, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useLiveLocation from '../../hooks/useLiveLocation';
import { getErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const location = useLiveLocation({ auto: true });

  const addressText = [location.address?.line1, location.address?.area, location.address?.city]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join(', ');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = { ...form };
      if (location.coords) {
        const a = location.address || {};
        payload.location = location.coords;
        payload.address = {
          fullName: form.name,
          phone: form.phone,
          line1: a.line1 || [a.area, a.city].filter(Boolean).join(', '),
          area: a.area || '',
          city: a.city || '',
          postalCode: a.postalCode || '',
          location: location.coords,
        };
      }
      const user = await register(payload);
      const firstName = user.name.split(' ')[0];
      toast.success(location.coords ? `Welcome ${firstName}! Your location is saved.` : `Welcome to Ghar Tak, ${firstName}!`);
      navigate(location.coords ? '/shop' : '/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-md card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Create account</p>
        <h1 className="font-display text-3xl font-extrabold mt-1">Register</h1>
        <p className="text-sm text-muted mt-1">Join for wholesale rates and easy COD ordering.</p>

        <div className={`mt-5 rounded-2xl border p-4 ${location.coords ? 'border-sabz/30 bg-sabz-50' : 'border-line bg-canvas'}`}>
          <div className="flex items-start gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${location.coords ? 'bg-sabz text-white' : 'bg-white text-sabz'}`}>
              {location.coords ? <CheckCircle2 size={20} /> : <MapPin size={20} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-ink">
                {location.coords ? 'Live location captured' : 'Enable live location'}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {location.coords
                  ? `${addressText || 'Your delivery pin is saved.'} Checkout will fill your address automatically.`
                  : 'We use your GPS pin to fill your delivery area and save your address. One tap, no typing.'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => location.detect()}
              disabled={location.locating}
              className="btn-outline !py-2 text-xs"
            >
              <Navigation size={14} />
              {location.locating ? 'Getting your location...' : location.coords ? 'Update my location' : 'Use my current location'}
            </button>
            {location.coords && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${location.coords.lat},${location.coords.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-sabz hover:underline"
              >
                <ExternalLink size={13} /> View pin
              </a>
            )}
          </div>
          {location.error && <p className="mt-2 text-xs text-mirch">{location.error}</p>}
          {!location.coords && !location.error && (
            <p className="mt-2 text-[11px] text-muted">On a computer you can skip this and add your address at checkout.</p>
          )}
        </div>

        {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="label">Full name</label><div className="relative"><User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></div></div>
          <div><label className="label">Email</label><div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required /></div></div>
          <div><label className="label">WhatsApp phone number</label><div className="relative"><Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="03xx xxxxxxx" inputMode="tel" required /></div><p className="text-xs text-muted mt-1">We send your delivery update on this WhatsApp number.</p></div>
          <div><label className="label">Password</label><div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="password" minLength={8} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required /></div><p className="text-xs text-muted mt-1">At least 8 characters.</p></div>
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="text-center text-sm text-muted mt-5">Already registered? <Link to="/login" className="font-bold text-sabz">Log in</Link></p>
      </div>
    </div>
  );
}
