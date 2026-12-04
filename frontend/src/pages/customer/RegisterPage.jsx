import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Phone, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const user = await register(form);
      toast.success(`Welcome to Ghar Tak, ${user.name.split(' ')[0]}!`);
      navigate('/');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-md card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Create account</p>
        <h1 className="font-display text-3xl font-extrabold mt-1">Register</h1>
        <p className="text-sm text-muted mt-1">Join for wholesale rates and easy COD ordering.</p>
        {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="label">Full name</label><div className="relative"><User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></div></div>
          <div><label className="label">Email</label><div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required /></div></div>
          <div><label className="label">Phone (optional)</label><div className="relative"><Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} /></div></div>
          <div><label className="label">Password</label><div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="password" minLength={8} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required /></div><p className="text-xs text-muted mt-1">At least 8 characters.</p></div>
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="text-center text-sm text-muted mt-5">Already registered? <Link to="/login" className="font-bold text-sabz">Log in</Link></p>
      </div>
    </div>
  );
}
