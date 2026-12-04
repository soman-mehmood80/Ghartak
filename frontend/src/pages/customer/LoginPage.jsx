import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      const next = sp.get('next');
      navigate(next && next.startsWith('/') ? next : user.role === 'admin' ? '/admin' : user.role === 'rider' ? '/rider' : '/');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log in.'));
    } finally { setLoading(false); }
  };

  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-md card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Welcome back</p>
        <h1 className="font-display text-3xl font-extrabold mt-1">Log in</h1>
        <p className="text-sm text-muted mt-1">Order wholesale grocery essentials at ghar tak.</p>
        {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label">Email</label>
            <div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required autoComplete="email" /></div>
          </div>
          <div>
            <div className="flex items-center justify-between"><label className="label">Password</label><Link to="/forgot-password" className="text-xs font-semibold text-sabz">Forgot password?</Link></div>
            <div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11 !pr-12" type={show ? 'text' : 'password'} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required autoComplete="current-password" /><button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-muted" onClick={() => setShow(!show)} aria-label="Toggle password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Logging in...' : 'Log in'}</button>
        </form>
        <p className="text-center text-sm text-muted mt-5">New to Ghar Tak? <Link to="/register" className="font-bold text-sabz">Create account</Link></p>
      </div>
    </div>
  );
}
