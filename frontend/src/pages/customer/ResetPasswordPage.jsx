import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';

export default function ResetPasswordPage() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const token = sp.get('token') || '';
  const email = sp.get('email') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, token, password });
      toast.success('Password reset. Please log in.');
      navigate('/login');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-md card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Account recovery</p>
        <h1 className="font-display text-3xl font-extrabold mt-1">Set new password</h1>
        {!token || !email ? (
          <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">This reset link is incomplete. Please request a new one.</div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <div><label className="label">New password</label><div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required /></div></div>
            <div><label className="label">Confirm password</label><div className="relative"><Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></div></div>
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Saving...' : 'Save new password'}</button>
          </form>
        )}
        <p className="text-center text-sm text-muted mt-5"><Link to="/login" className="font-bold text-sabz">Back to login</Link></p>
      </div>
    </div>
  );
}
