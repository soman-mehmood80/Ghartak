const configured = String(import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();

export function getAppDownloadUrl() {
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin;
  return 'http://localhost:5173';
}

export function isDirectApkUrl(url = getAppDownloadUrl()) {
  return /\.apk(\?|#|$)/i.test(url);
}
