import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Search, ShoppingCart, ClipboardList, User, MapPin, Phone, MessageCircle, Download, Truck } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import Logo from '../components/Logo';
import InstallBanner from '../components/InstallBanner';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

function NavItem({ to, icon: Icon, label, badge }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold min-h-[56px] ${isActive ? 'text-sabz' : 'text-muted'}`}
    >
      <Icon size={22} strokeWidth={1.8} />
      <span>{label}</span>
      {badge > 0 && <span className="absolute top-1.5 right-1/2 translate-x-5 min-w-[18px] h-[18px] px-1 rounded-full bg-mirch text-white text-[10px] leading-[18px] text-center font-bold">{badge > 99 ? '99+' : badge}</span>}
    </NavLink>
  );
}

export default function AppLayout() {
  const { count } = useCart();
  const { isAuthed, isAdmin, isRider } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname, location.search]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let handle;
    (async () => {
      handle = await CapApp.addListener('backButton', ({ canGoBack }) => {
        const rootPaths = ['/', '/shop', '/cart', '/orders', '/account'];
        if (!canGoBack || rootPaths.includes(location.pathname)) {
          CapApp.exitApp();
        } else {
          navigate(-1);
        }
      });
    })();
    return () => { handle?.remove?.(); };
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:bg-haldi focus:px-4 focus:py-2">Skip to content</a>

      {/* Top bar */}
      <div className="bg-sabz-dark text-white text-xs safe-top">
        <div className="container-app flex items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-2 text-white/85 min-w-0"><MapPin size={14} className="shrink-0" /><span className="truncate">Wholesale groceries, delivered in Pakistan</span></div>
          <div className="hidden sm:flex items-center gap-4 text-white/85">
            <a href="tel:+923000000000" className="inline-flex items-center gap-1.5 hover:text-haldi"><Phone size={14} />Call us</a>
            <a href="https://wa.me/923000000000" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-haldi"><MessageCircle size={14} />WhatsApp</a>
            <Link to="/download" className="inline-flex items-center gap-1.5 hover:text-haldi"><Download size={14} />Download App</Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="Ghar Tak home"><Logo /></Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-semibold ${isActive ? 'text-sabz bg-sabz-50' : 'text-ink hover:bg-sabz-50'}`}>Home</NavLink>
            <NavLink to="/shop" className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-semibold ${isActive ? 'text-sabz bg-sabz-50' : 'text-ink hover:bg-sabz-50'}`}>Shop</NavLink>
            {isRider ? (
              <NavLink to="/rider" className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-semibold ${isActive ? 'text-sabz bg-sabz-50' : 'text-ink hover:bg-sabz-50'}`}>Deliveries</NavLink>
            ) : (
              <NavLink to="/orders" className={({ isActive }) => `px-3 py-2 rounded-lg text-sm font-semibold ${isActive ? 'text-sabz bg-sabz-50' : 'text-ink hover:bg-sabz-50'}`}>Orders</NavLink>
            )}
            {isAdmin && <NavLink to="/admin" className="px-3 py-2 rounded-lg text-sm font-semibold text-haldi-dark hover:bg-haldi-soft">Admin</NavLink>}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/download" className="btn-ghost !px-3 !py-2 hidden sm:inline-flex" aria-label="Download app"><Download size={20} /></Link>
            <Link to="/shop" className="btn-ghost !px-3 !py-2 hidden sm:inline-flex" aria-label="Search products"><Search size={20} /></Link>
            {!isRider && (
              <Link to="/cart" className="relative btn-ghost !px-3 !py-2" aria-label="Cart">
                <ShoppingCart size={20} />
                {count > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-mirch text-white text-[10px] leading-[18px] text-center font-bold">{count > 99 ? '99+' : count}</span>}
              </Link>
            )}
            <Link to={isAuthed ? '/account' : '/login'} className="hidden sm:inline-flex btn-primary !py-2.5 !px-4 text-sm">
              <User size={16} />{isAuthed ? 'Account' : 'Login'}
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="page-pad"><Outlet /></main>

      <footer className="hidden md:block bg-sabz-dark text-white mt-10">
        <div className="container-app py-12 grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-md text-sm text-white/75">Wholesale grocery rates, delivered ghar tak. We sell everyday kiryana essentials at lower prices and earn through a transparent delivery charge.</p>
          </div>
          <div>
            <h4 className="font-display font-bold text-haldi mb-3">Explore</h4>
            <div className="flex flex-col gap-2 text-sm text-white/80">
              <Link to="/shop" className="hover:text-haldi">Shop</Link>
              <Link to="/orders" className="hover:text-haldi">My Orders</Link>
              <Link to="/account" className="hover:text-haldi">Account</Link>
              <Link to="/download" className="hover:text-haldi">Download App</Link>
            </div>
          </div>
          <div>
            <h4 className="font-display font-bold text-haldi mb-3">Contact</h4>
            <div className="flex flex-col gap-2 text-sm text-white/80">
              <a href="tel:+923000000000" className="hover:text-haldi">Call: +92 300 0000000</a>
              <a href="https://wa.me/923000000000" target="_blank" rel="noreferrer" className="hover:text-haldi">WhatsApp us</a>
              <span>Cash on Delivery available</span>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/55">© {new Date().getFullYear()} Ghar Tak. All rights reserved.</div>
      </footer>

      <InstallBanner />

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-line bg-white/95 backdrop-blur safe-bottom" aria-label="Mobile navigation">
        <div className={`grid ${isRider ? 'grid-cols-4' : 'grid-cols-5'} px-2`}>
          <NavItem to="/" icon={Home} label="Home" />
          <NavItem to="/shop" icon={Search} label="Shop" />
          {isRider ? (
            <NavItem to="/rider" icon={Truck} label="Deliveries" />
          ) : (
            <NavItem to="/cart" icon={ShoppingCart} label="Cart" badge={count} />
          )}
          {!isRider && <NavItem to="/orders" icon={ClipboardList} label="Orders" />}
          <NavItem to={isAuthed ? '/account' : '/login'} icon={User} label="Account" />
        </div>
      </nav>
    </div>
  );
}
