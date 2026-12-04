import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('Check your email for a reset link.');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="container-app py-10">
      <div className="mx-auto max-w-md card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Account recovery</p>
        <h1 className="font-display text-3xl font-extrabold mt-1">Forgot password?</h1>
        {sent ? (
          <div className="mt-6 rounded-xl bg-sabz-50 p-5 text-sm text-ink">
            <p className="font-semibold">Reset link sent.</p>
            <p className="text-muted mt-2">If that email is registered, a password reset link has been sent. The link is valid for 30 minutes.</p>
            <Link to="/login" className="btn-primary mt-4 w-full">Back to login</Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted mt-1">Enter your email and we’ll send you a 30-minute reset link.</p>
            {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div><label className="label">Email</label><div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-11" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div></div>
              <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Sending...' : 'Send reset link'}</button>
            </form>
          </>
        )}
        <p className="text-center text-sm text-muted mt-5"><Link to="/login" className="font-bold text-sabz">Back to login</Link></p>
      </div>
    </div>
  );
}
