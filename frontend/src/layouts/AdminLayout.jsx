import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, FolderTree, Users, Truck, Settings, LogOut, Store, Menu, X, BadgePercent } from 'lucide-react';
import { useState } from 'react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const nav = [
  { to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Orders' },
  { to: '/admin/products', icon: Package, label: 'Products' },
  { to: '/admin/rates', icon: BadgePercent, label: 'Aaj ka Rate' },
  { to: '/admin/categories', icon: FolderTree, label: 'Categories' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/riders', icon: Truck, label: 'Riders' },
  { to: '/admin/settings', icon: Settings, label: 'Settings' },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const onLogout = () => { logout(); navigate('/'); };

  const Sidebar = ({ mobile = false }) => (
    <div className="flex h-full flex-col bg-sabz-dark text-white">
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Logo light />
        {mobile && <button onClick={() => setOpen(false)} className="p-2 text-white/70 hover:text-white" aria-label="Close menu"><X size={20} /></button>}
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-haldi text-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
            <item.icon size={18} /> {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-3 py-4 border-t border-white/10 space-y-1">
        <NavLink to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10"><Store size={18} /> View store</NavLink>
        <button onClick={onLogout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10"><LogOut size={18} /> Logout</button>
        <div className="px-3 pt-2 text-xs text-white/45 truncate">{user?.email}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen"><Sidebar /></aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]"><Sidebar mobile /></div>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/95 backdrop-blur px-4 py-3 lg:px-8">
          <button className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-sabz-50" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Admin</p>
            <p className="font-display text-lg font-bold text-ink leading-tight">Ghar Tak Dashboard</p>
          </div>
        </div>
        <div className="p-4 lg:p-8"><Outlet /></div>
      </div>
    </div>
  );
}
