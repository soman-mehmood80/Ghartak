const configured = String(import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();

export function getAppDownloadUrl() {
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin;
  return 'http://localhost:5173';
}

export function isDirectApkUrl(url = getAppDownloadUrl()) {
  return /\.apk(\?|#|$)/i.test(url);
}

// QR codes and "get the app" links should land on the install page, where the
// visitor gets the right instructions for iPhone, iPad, Android or tablet.
export function getInstallPageUrl() {
  const base = getAppDownloadUrl();
  if (isDirectApkUrl(base)) return base;

  try {
    const url = new URL(base);
    if (url.pathname.replace(/\/$/, '') === '/download') return url.toString();
    url.pathname = '/download';
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return base;
  }
}
