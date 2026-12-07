import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Truck, BadgePercent, ShoppingBasket, Phone, MessageCircle, Clock, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import ProductCard from '../../components/ProductCard';
import AppDownloadCard from '../../components/AppDownloadCard';
import { ProductCardSkeleton } from '../../components/Loading';
import { formatPKR } from '../../utils/format';

export default function HomePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [mostOrdered, setMostOrdered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [sRes, cRes, fRes, mRes] = await Promise.all([
          api.get('/settings/public'),
          api.get('/categories'),
          api.get('/products', { params: { featured: true, limit: 8, sort: 'most-ordered' } }),
          api.get('/products', { params: { limit: 8, sort: 'most-ordered' } }),
        ]);
        if (!mounted) return;
        setSettings(sRes.data.data);
        setCategories(cRes.data.data || []);
        setFeatured(fRes.data.data || []);
        setMostOrdered(mRes.data.data || []);
      } catch (err) {
        if (mounted) setError(getErrorMessage(err, 'Could not load home page.'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/shop?search=${encodeURIComponent(term)}` : '/shop');
  };

  const whatsapp = settings?.storeWhatsApp || '923000000000';
  const phone = settings?.storePhone || '+923000000000';
  const rateBoard = (featured.length ? featured : mostOrdered).slice(0, 6);
  const bestRates = (featured.length ? featured : mostOrdered).slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-sabz-dark text-white">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #F2B705 0, transparent 25%), radial-gradient(circle at 80% 0%, #0E6B3B 0, transparent 30%)' }} />
        <div className="container-app relative py-14 md:py-20 grid gap-10 lg:grid-cols-2 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-haldi">
              <BadgePercent size={14} /> Wholesale rates • Pakistan
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl md:text-6xl">
              Wholesale rates, <span className="text-haldi">delivered ghar tak.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">
              Everything your kiryana needs - atta, daal, oil, spices and more - at bazaar-beating wholesale prices. You save on goods, we earn on delivery.
            </p>

            <form onSubmit={onSearch} className="mt-7 flex flex-col sm:flex-row gap-3 max-w-xl">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input value={q} onChange={(e) => setQ(e.target.value)} className="input !pl-11 !py-3.5 !text-base" placeholder="Search atta, rice, oil..." aria-label="Search products" />
              </div>
              <button type="submit" className="btn-accent !px-6">Search</button>
            </form>

            <div className="mt-7 flex flex-wrap gap-4 text-sm text-white/80">
              <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-haldi" /> COD available</div>
              <div className="flex items-center gap-2"><Truck size={16} className="text-haldi" /> {settings?.deliveryTimeText || 'Fast local delivery'}</div>
              <div className="flex items-center gap-2"><Clock size={16} className="text-haldi" /> {settings?.isStoreOpen ? 'Store open' : 'Store closed'}</div>
            </div>
          </div>

          {/* Aaj ka rate */}
          <div className="chalkboard rounded-3xl border border-white/10 p-6 sm:p-8 shadow-2xl">
            <div className="relative">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/15 pb-4">
                <div>
                  <p className="font-urdu text-2xl text-haldi" lang="ur" dir="rtl">آج کا ریٹ</p>
                  <h2 className="font-display text-2xl font-bold text-white">Aaj ka Rate</h2>
                </div>
                <span className="text-xs text-white/60">Today&apos;s featured prices</span>
              </div>
              <div className="mt-4 space-y-3">
                {!loading && !rateBoard.length ? (
                  <p className="text-sm text-white/60">Today&apos;s rates are being updated. Check back shortly.</p>
                ) : (loading && !rateBoard.length ? Array.from({ length: 5 }) : rateBoard).map((p, idx) => (
                  <div key={p?._id || idx} className="flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-white/95">{p?.name || <span className="inline-block h-4 w-40 rounded bg-white/10 animate-pulse" />}</div>
                      {p?.unit && <div className="text-xs text-white/50">{p.unit}</div>}
                    </div>
                    <div className="shrink-0 text-right">
                      {p ? (
                        <>
                          <div className="text-xs text-white/45 line-through">{formatPKR(p.marketPrice)}</div>
                          <div className="font-bold text-haldi">{formatPKR(p.price)}</div>
                        </>
                      ) : <div className="h-4 w-16 rounded bg-white/10 animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/shop" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-haldi hover:text-white">
                View all rates <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {error && <div className="container-app mt-6"><div className="rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div></div>}

      {/* Categories */}
      <section className="container-app py-12">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Shop by category</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">Kiryana essentials</h2>
          </div>
          <Link to="/shop" className="text-sm font-bold text-sabz hover:text-sabz-700 inline-flex items-center gap-1">All products <ArrowRight size={16} /></Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {(loading ? Array.from({ length: 8 }) : categories).map((c, i) => (
            loading ? <div key={i} className="card p-4 h-28 skeleton" /> : (
              <Link key={c._id} to={`/shop?category=${c._id}`} className="card p-4 text-center hover:border-sabz/30 hover:shadow-soft transition">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-sabz-50 text-sabz overflow-hidden">
                  {c.image?.url ? <img src={c.image.url} alt="" className="h-full w-full object-cover" /> : (c.icon ? <span className="text-2xl" aria-hidden="true">{c.icon}</span> : <ShoppingBasket size={22} />)}
                </div>
                <div className="text-xs font-bold text-ink leading-tight">{c.name}</div>
              </Link>
            )
          ))}
        </div>
      </section>

      {/* Best rates */}
      <section className="container-app pb-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Best rates this week</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Save on everyday essentials</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />) : bestRates.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Mobile app download */}
      <section className="container-app pb-12">
        <AppDownloadCard compact />
      </section>

      {/* How it works */}
      <section className="bg-white border-y border-line">
        <div className="container-app py-14">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">How it works</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Grocery shopping, made simple</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: 'Pick your essentials', desc: 'Browse kiryana items, compare bazaar vs wholesale rates, and add to cart.', icon: ShoppingBasket },
              { title: 'Place COD order', desc: 'Choose your delivery zone, confirm address, and place your Cash on Delivery order.', icon: BadgePercent },
              { title: 'Delivered ghar tak', desc: 'We pack and deliver to your door. Pay cash when your order arrives.', icon: Truck },
            ].map((s, i) => (
              <div key={s.title} className="card p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sabz-50 text-sabz mb-4"><s.icon size={24} /></div>
                <div className="text-xs font-bold text-haldi-dark mb-1">Step {i + 1}</div>
                <h3 className="font-display text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Most ordered */}
      <section className="container-app py-12">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Most ordered</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Loved by households nearby</h2>
          </div>
          <Link to="/shop?sort=most-ordered" className="text-sm font-bold text-sabz hover:text-sabz-700 inline-flex items-center gap-1">See all <ArrowRight size={16} /></Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />) : mostOrdered.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Bulk buyer */}
      <section className="container-app pb-8">
        <div className="rounded-3xl bg-sabz-dark text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-haldi">For shopkeepers & bulk buyers</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold">Buying for your shop or monthly ration?</h2>
            <p className="mt-2 text-white/75 max-w-2xl">Get wholesale rates on every order. Message us on WhatsApp for bulk quantities or regular monthly supply.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="btn-accent"><MessageCircle size={18} /> WhatsApp</a>
            <a href={`tel:${phone}`} className="btn border border-white/20 text-white hover:bg-white/10"><Phone size={18} /> Call us</a>
          </div>
        </div>
      </section>
    </div>
  );
}
