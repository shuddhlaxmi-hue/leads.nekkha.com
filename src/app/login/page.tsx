import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sign in — Leads' };

const ERRORS: Record<string, string> = {
  denied: 'Ye email allowed list me nahi hai — access nahi milega.',
  state: 'Login state expire ho gaya — dobara try karo.',
  exchange: 'Google se token exchange fail hua — dobara try karo.',
  verify: 'Google token verify nahi ho paya — dobara try karo.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const p = await searchParams;
  const next = p.next && p.next.startsWith('/') ? p.next : '/';
  const err = p.e ? ERRORS[p.e] : null;

  return (
    <main className="loginwrap">
      <div className="logincard">
        <div className="loginlogo">NEXA</div>
        <h1>Member Intelligence</h1>
        <p className="dim">Sign in with your authorized Google account to continue.</p>
        {err && <div className="loginerr">{err}</div>}
        <a className="gbtn" href={`/api/auth/login?next=${encodeURIComponent(next)}`}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
            <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.81z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"/>
            <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.29a12 12 0 0 0 0 10.74l3.98-3.09z"/>
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.97 11.97 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.63l3.98 3.09C6.22 6.88 8.87 4.77 12 4.77z"/>
          </svg>
          Continue with Google
        </a>
      </div>
    </main>
  );
}
