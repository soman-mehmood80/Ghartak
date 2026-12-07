import { Link } from 'react-router-dom';
import { Apple, ArrowRight, CheckCircle2, Download, MoreVertical, PlusSquare, ScanLine, Share, Smartphone, Tablet } from 'lucide-react';
import AppDownloadCard from '../../components/AppDownloadCard';
import useAppInstall from '../../hooks/useAppInstall';
import { getInstallPageUrl } from '../../utils/appDownload';

function Step({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sabz text-xs font-extrabold text-white">{n}</span>
      <span className="text-sm leading-relaxed text-ink/85">{children}</span>
    </li>
  );
}

function PlatformCard({ icon: Icon, title, subtitle, children, id }) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sabz-50 text-sabz"><Icon size={22} /></span>
        <div>
          <h2 className="font-display text-lg font-extrabold">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
      </div>
      <ol className="mt-4 space-y-3">{children}</ol>
    </section>
  );
}

export default function DownloadPage() {
  const { canInstall, installed, install, isIos, isSafari, isInAppBrowser } = useAppInstall();
  const installUrl = getInstallPageUrl();

  return (
    <div className="container-app py-10">
      <div className="mb-7 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sabz">Ghar Tak on mobile</p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Install the app on any device</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">
          Ghar Tak is a progressive web app, so it installs straight from your browser — no Play Store or App Store needed. Works on iPhone, iPad, Android phones and tablets.
        </p>
      </div>

      <AppDownloadCard />

      {(canInstall || installed) && (
        <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center justify-between gap-3 rounded-2xl border border-sabz/20 bg-sabz-50 p-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="shrink-0 text-sabz" size={22} />
            <p className="text-sm text-ink/80">
              {installed ? 'Ghar Tak is installed on this device. Open it from your Home Screen.' : 'Your browser supports one-tap install.'}
            </p>
          </div>
          {!installed && (
            <button type="button" onClick={() => install()} className="btn-primary shrink-0 !py-2.5 text-sm">
              <Download size={16} /> Install now
            </button>
          )}
        </div>
      )}

      {isIos && !isSafari && (
        <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-haldi/40 bg-haldi-soft p-4 text-sm text-ink/85">
          <strong>iPhone / iPad:</strong> Apple only allows Home Screen installs from <strong>Safari</strong>. Tap the browser menu and choose “Open in Safari” first.
        </div>
      )}

      {isInAppBrowser && (
        <div className="mx-auto mt-4 max-w-3xl rounded-2xl border border-haldi/40 bg-haldi-soft p-4 text-sm text-ink/85">
          You are viewing this page inside another app (such as Facebook, Instagram or WhatsApp). Tap the menu and choose <strong>“Open in browser”</strong>, then follow the steps below.
        </div>
      )}

      <div className="mx-auto mt-7 grid max-w-5xl gap-5 lg:grid-cols-2">
        <PlatformCard id="ios" icon={Apple} title="iPhone & iPad" subtitle="Safari browser">
          <Step n={1}>Open <strong>ghartak-five.vercel.app</strong> in <strong>Safari</strong>.</Step>
          <Step n={2}>Tap the <strong>Share</strong> button <Share size={14} className="inline -mt-0.5" /> at the bottom of the screen.</Step>
          <Step n={3}>Scroll down and tap <strong>“Add to Home Screen”</strong> <PlusSquare size={14} className="inline -mt-0.5" />.</Step>
          <Step n={4}>Tap <strong>Add</strong> in the top-right corner. The Ghar Tak icon appears on your Home Screen.</Step>
        </PlatformCard>

        <PlatformCard id="android" icon={Smartphone} title="Android phone" subtitle="Chrome, Edge or Samsung Internet">
          <Step n={1}>Open <strong>ghartak-five.vercel.app</strong> in Chrome.</Step>
          <Step n={2}>Tap the <strong>three-dot menu</strong> <MoreVertical size={14} className="inline -mt-0.5" /> in the top-right corner.</Step>
          <Step n={3}>Tap <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.</Step>
          <Step n={4}>Confirm <strong>Install</strong>. Ghar Tak opens like a normal app with its own icon.</Step>
        </PlatformCard>

        <PlatformCard id="tablet" icon={Tablet} title="iPad & Android tablets" subtitle="Same steps, bigger screen">
          <Step n={1}>On iPad, use <strong>Safari</strong>: Share → <strong>Add to Home Screen</strong>.</Step>
          <Step n={2}>On an Android tablet, use Chrome: menu → <strong>Install app</strong>.</Step>
          <Step n={3}>The app fills the screen in portrait or landscape and keeps your cart and login.</Step>
        </PlatformCard>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sabz-50 text-sabz"><ScanLine size={22} /></span>
            <div>
              <h2 className="font-display text-lg font-extrabold">Share with someone</h2>
              <p className="text-xs text-muted">Point any phone camera at the code</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-ink/85">
            The QR code above opens this page on any device. Send the link on WhatsApp so family and customers can install Ghar Tak in a few taps.
          </p>
          <p className="mt-4 break-all rounded-xl bg-canvas p-3 text-xs font-semibold text-muted">{installUrl}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn-primary !py-2.5 text-sm" href={`https://wa.me/?text=${encodeURIComponent(`Install Ghar Tak: ${installUrl}`)}`} target="_blank" rel="noreferrer">
              Share on WhatsApp
            </a>
            <Link to="/shop" className="btn-ghost !py-2.5 text-sm">Continue shopping <ArrowRight size={15} /></Link>
          </div>
        </section>
      </div>

      <div className="mx-auto mt-7 max-w-3xl rounded-2xl border border-line bg-white p-4 text-xs leading-relaxed text-muted">
        <strong className="text-ink">No app store required.</strong> Ghar Tak installs from the browser and updates automatically. If your browser does not show an install option, open the page in Safari (iPhone/iPad) or Chrome (Android), or add a bookmark to your Home Screen.
      </div>
    </div>
  );
}
