import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Download, Share, X } from 'lucide-react';
import useAppInstall from '../hooks/useAppInstall';

const DISMISS_KEY = 'ghartak-install-banner-dismissed';

export default function InstallBanner() {
  const location = useLocation();
  const { canInstall, installed, install, isIos, isSafari, isInAppBrowser } = useAppInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const browsing = location.pathname === '/' || location.pathname === '/shop' || location.pathname.startsWith('/product/');
  if (installed || dismissed || !browsing) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch { /* storage may be blocked */ }
  };

  const message = isIos && isSafari
    ? 'Install Ghar Tak: tap Share, then “Add to Home Screen”.'
    : isInAppBrowser
      ? 'Open this page in Safari or Chrome to install the Ghar Tak app.'
      : isIos
        ? 'Open this page in Safari to add Ghar Tak to your Home Screen.'
        : 'Install Ghar Tak for faster one-tap ordering on this device.';

  const target = isIos ? '/download#ios' : '/download#android';

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 md:hidden">
      <div className="flex items-start gap-3 rounded-2xl border border-sabz/20 bg-white p-3 shadow-card">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sabz-50 text-sabz">
          {canInstall ? <Download size={18} /> : <Share size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug text-ink">Get the Ghar Tak app</p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted">{message}</p>
        </div>
        {canInstall ? (
          <button type="button" onClick={() => install()} className="shrink-0 rounded-lg bg-sabz px-3 py-2 text-[11px] font-extrabold text-white">
            Install
          </button>
        ) : (
          <Link to={target} onClick={dismiss} className="shrink-0 rounded-lg bg-sabz px-3 py-2 text-[11px] font-extrabold text-white">
            Show me
          </Link>
        )}
        <button type="button" onClick={dismiss} aria-label="Dismiss install banner" className="-mr-1 -mt-1 shrink-0 rounded-lg p-1 text-muted hover:bg-canvas">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
