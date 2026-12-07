import { useCallback, useEffect, useMemo, useState } from 'react';

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return {
      isIos: false,
      isIpad: false,
      isAndroid: false,
      isSafari: false,
      isInAppBrowser: false,
      isTablet: false,
    };
  }

  const ua = navigator.userAgent || '';
  const ipadOs = /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints || 0) > 1;
  const isIpad = /iPad/i.test(ua) || ipadOs;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || ipadOs;
  const isAndroid = /Android/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/i.test(ua);
  const isInAppBrowser = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Twitter|MicroMessenger/i.test(ua);
  const isTablet = isIpad || (isAndroid && !/Mobile/i.test(ua));

  return { isIos, isIpad, isAndroid, isSafari, isInAppBrowser, isTablet };
}

function isStandalone() {
  if (typeof window === 'undefined') return false;
  const media = window.matchMedia?.('(display-mode: standalone)')?.matches;
  return Boolean(media || window.navigator.standalone === true);
}

export default function useAppInstall() {
  const platform = useMemo(detectPlatform, []);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    const media = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayMode = () => setInstalled(isStandalone());
    media?.addEventListener?.('change', onDisplayMode);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      media?.removeEventListener?.('change', onDisplayMode);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome === 'accepted';
  }, [deferredPrompt]);

  return {
    ...platform,
    canInstall: Boolean(deferredPrompt),
    installed,
    install,
  };
}
