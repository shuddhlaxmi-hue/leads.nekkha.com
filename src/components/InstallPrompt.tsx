'use client';

import { useEffect, useState } from 'react';

// Captures the browser's `beforeinstallprompt` event (Chrome/Edge/Android)
// and shows a small dismissible banner offering to install the PWA — same
// pattern as zoom.nekkha.com. iOS Safari never fires the event, so the
// banner simply never renders there (users install via Share → Add to
// Home Screen). Mounted once from the root layout.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_STORAGE_KEY = 'leads_pwa_install_dismissed';

export default function InstallPrompt() {
  const [deferredEvent, setDeferredEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_STORAGE_KEY) === '1') {
      setDismissed(true);
    }

    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredEvent(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferredEvent || dismissed) return null;

  const handleInstall = async () => {
    await deferredEvent.prompt();
    const { outcome } = await deferredEvent.userChoice;
    if (outcome === 'accepted' || outcome === 'dismissed') {
      setDeferredEvent(null);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    setDismissed(true);
  };

  return (
    <div className="pwainstall">
      <div className="txt">Install NEXA Leads on this device for quick access.</div>
      <button type="button" className="go" onClick={handleInstall}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v13" />
          <path d="M7 11l5 5 5-5" />
          <path d="M4 21h16" />
        </svg>
        Install
      </button>
      <button type="button" className="x" onClick={handleDismiss} aria-label="Dismiss install prompt">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 5l14 14" />
          <path d="M19 5L5 19" />
        </svg>
      </button>
    </div>
  );
}
