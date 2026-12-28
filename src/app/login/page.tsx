'use client';

import Script from 'next/script';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const ERRORS: Record<string, string> = {
  denied: 'Ye email allowed list me nahi hai — access nahi milega.',
  state: 'Login state expire ho gaya — dobara try karo.',
  exchange: 'Google se token exchange fail hua — dobara try karo.',
  verify: 'Google token verify nahi ho paya — dobara try karo.',
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initCodeClient: (cfg: {
            client_id?: string;
            scope: string;
            ux_mode: string;
            callback: (resp: { code?: string; error?: string }) => void;
            error_callback?: (err: { type?: string }) => void;
          }) => { requestCode: () => void };
        };
      };
    };
  }
}

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const rawNext = params.get('next');
  const next = rawNext?.startsWith('/') ? rawNext : '/';
  const err = params.get('e') ? ERRORS[params.get('e')!] : null;
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);

  const signIn = () => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) { setFail('Google abhi load nahi hua — ek second me dobara dabao.'); return; }
    setBusy(true);
    setFail(null);
    oauth2.initCodeClient({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      ux_mode: 'popup',
      error_callback: () => {
        setBusy(false);
        setFail('Popup block ho gaya — browser me popups allow karo aur retry karo.');
      },
      callback: async (resp) => {
        if (!resp.code) {
          setBusy(false);
          if (resp.error) setFail('Google sign-in cancel/fail ho gaya — dobara try karo.');
          return;
        }
        const r = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code: resp.code }),
        });
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        setBusy(false);
        if (!r.ok) { setFail(ERRORS[j.error ?? ''] ?? 'Login fail — dobara try karo.'); return; }
        router.push(next);
      },
    }).requestCode();
  };

  return (
    <div className="logincard">
      <div className="loginlogo">NEXA</div>
      <h1>Member Intelligence</h1>
      <p className="dim">Sign in with your authorized Google account to continue.</p>
      {(fail ?? err) && <div className="loginerr">{fail ?? err}</div>}
      <button type="button" className="gbtn" onClick={signIn} disabled={busy}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.81z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"/>
          <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09z"/>
          <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.97 11.97 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.63l3.98 3.09C6.22 6.88 8.87 4.77 12 4.77z"/>
        </svg>
        {busy ? 'Signing in…' : 'Continue with Google'}
      </button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="loginwrap">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
