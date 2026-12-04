import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, MapPin, Lock, LogOut, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

export default function AccountPage() {
  const { user, logout, refreshMe, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [address, setAddress] = useState({ fullName: '', phone: '', line1: '', line2: '', area: '', city: '', postalCode: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({ name: user.name || '', phone: user.phone || '' });
    const a = user.address || {};
    setAddress({ fullName: a.fullName || user.name || '', phone: a.phone || user.phone || '', line1: a.line1 || '', line2: a.line2 || '', area: a.area || '', city: a.city || '', postalCode: a.postalCode || '' });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { ...profile, address });
      await refreshMe();
      toast.success('Profile updated');
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) return toast.error('New password must be at least 8 characters.');
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords do not match.');
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    } catch (e) { toast.error(getErrorMessage(e)); }
    finally { setSavingPw(false); }
  };

  const doLogout = () => { logout(); navigate('/'); };

  return (
    <div className="container-app py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Account</p>
          <h1 className="font-display text-3xl font-extrabold">My account</h1>
          <p className="text-sm text-muted mt-1">{user?.email} {isAdmin ? '• Admin' : ''}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && <button onClick={() => navigate('/admin')} className="btn-outline !py-2.5 text-sm">Open admin</button>}
          <button onClick={doLogout} className="btn-ghost !py-2.5 text-sm text-mirch"><LogOut size={16} /> Logout</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 font-display font-bold text-lg"><User size={20} className="text-sabz" /> Profile</div>
          <div><label className="label">Name</label><input className="input" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required /></div>
          <div><label className="label">Phone</label><input className="input" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} /></div>

          <div className="flex items-center gap-2 font-display font-bold text-lg pt-2"><MapPin size={20} className="text-sabz" /> Saved address</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Full name</label><input className="input" value={address.fullName} onChange={(e) => setAddress((p) => ({ ...p, fullName: e.target.value }))} /></div>
            <div><label className="label">Phone</label><input className="input" value={address.phone} onChange={(e) => setAddress((p) => ({ ...p, phone: e.target.value }))} /></div>
            <div className="sm:col-span-2"><label className="label">Address line 1</label><input className="input" value={address.line1} onChange={(e) => setAddress((p) => ({ ...p, line1: e.target.value }))} /></div>
            <div className="sm:col-span-2"><label className="label">Address line 2</label><input className="input" value={address.line2} onChange={(e) => setAddress((p) => ({ ...p, line2: e.target.value }))} /></div>
            <div><label className="label">Area</label><input className="input" value={address.area} onChange={(e) => setAddress((p) => ({ ...p, area: e.target.value }))} /></div>
            <div><label className="label">City</label><input className="input" value={address.city} onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))} /></div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary"><Save size={16} /> {saving ? 'Saving...' : 'Save profile'}</button>
        </form>

        <form onSubmit={changePassword} className="card p-5 sm:p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 font-display font-bold text-lg"><Lock size={20} className="text-sabz" /> Change password</div>
          <div><label className="label">Current password</label><input className="input" type="password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} required /></div>
          <div><label className="label">New password</label><input className="input" type="password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} required minLength={8} /></div>
          <div><label className="label">Confirm new password</label><input className="input" type="password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} required minLength={8} /></div>
          <button type="submit" disabled={savingPw} className="btn-primary">{savingPw ? 'Updating...' : 'Update password'}</button>
        </form>
      </div>
    </div>
  );
}
