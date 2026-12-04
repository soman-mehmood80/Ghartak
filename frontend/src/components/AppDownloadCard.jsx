import { CheckCircle2, Download, QrCode, Smartphone, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import useAppInstall from '../hooks/useAppInstall';
import { getAppDownloadUrl } from '../utils/appDownload';

export default function AppDownloadCard({ compact = false }) {
  const url = getAppDownloadUrl();
  const { canInstall, installed, install } = useAppInstall();

  const handleDownload = async () => {
    if (canInstall) {
      await install();
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className={`relative overflow-hidden rounded-3xl bg-gradient-to-br from-sabz-dark via-sabz-800 to-sabz text-white shadow-soft ${compact ? 'p-6 sm:p-8' : 'p-7 sm:p-10'}`}>
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-haldi/10" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-white/5" />

      <div className={`relative grid items-center gap-7 ${compact ? 'md:grid-cols-[1fr_auto]' : 'md:grid-cols-2'}`}>
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-haldi">
            <Smartphone size={13} /> Ghar Tak mobile app
          </div>
          <h2 className={`font-display font-extrabold leading-tight mt-4 ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}>
            Ghar Tak ab aapke <span className="text-haldi">mobile</span> mein
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
            Wholesale grocery rates, fresh essentials aur Orangi Town mein ghar tak delivery — sab kuch ek hi app mein.
          </p>

          <ul className={`mt-5 grid gap-2 text-sm text-white/85 ${compact ? 'sm:grid-cols-2' : ''}`}>
            <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-haldi" /> Categories aur products</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-haldi" /> Order tracking aur rider</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-haldi" /> Cash on Delivery</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-haldi" /> Roz ki saving</li>
          </ul>

          <button
            type="button"
            onClick={handleDownload}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-haldi px-5 py-3 text-sm font-extrabold text-ink shadow-soft transition hover:-translate-y-0.5 hover:bg-haldi-dark hover:text-white"
          >
            <Download size={17} />
            {installed ? 'App installed' : canInstall ? 'Install app' : 'Download app'}
          </button>
          <p className="mt-2 text-xs text-white/60">Scan the QR or tap the button to open on your phone.</p>
        </div>

        <div className="mx-auto w-full max-w-[250px] rounded-3xl bg-white p-4 text-center text-ink shadow-card sm:p-5">
          <img src="/app-icon.png" alt="Ghar Tak app icon" className="mx-auto h-14 w-14 rounded-2xl object-cover" />
          <div className="mt-2 font-display text-sm font-extrabold">Scan to download</div>
          <div className="mt-1 flex items-center justify-center gap-1 text-[11px] font-semibold text-muted">
            <QrCode size={12} /> Ghar Tak Mobile App
          </div>
          <div className="mt-3 flex justify-center rounded-xl bg-sabz-50 p-3">
            <QRCodeSVG value={url} size={compact ? 130 : 158} level="M" bgColor="#F1F8F4" fgColor="#08381F" marginSize={0} title="Ghar Tak app download QR" />
          </div>
          <p className="mt-3 break-all text-[10px] leading-tight text-muted" title={url}>{url}</p>
          <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-sabz">
            <Sparkles size={11} /> Fresh • Fast • Ghar Tak
          </div>
        </div>
      </div>
    </section>
  );
}
