'use client';

import { useEffect } from 'react';

// Registers /sw.js on mount (same pattern as zoom.nekkha.com). Silent on
// failure — a failed SW registration must never break the app.
export default function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((reg) => reg.unregister());
      });
      if (typeof caches !== 'undefined') {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      }
      return;
    }

    navigator.serviceWorker.oncontrollerchange = () => {
      window.location.reload();
    };

    const handleLoad = () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => reg.update())
        .catch((err) => {
          console.error('[PWA] Service worker registration failed:', err);
        });
    };

    // `load` may have already fired by the time this effect runs (fast
    // cached page) — register immediately in that case, else wait for it.
    if (document.readyState === 'complete') {
      handleLoad();
      return;
    }
    window.addEventListener('load', handleLoad);
    return () => window.removeEventListener('load', handleLoad);
  }, []);

  return null;
}
