import { NextRequest, NextResponse } from 'next/server';
import { appOrigin, isAllowed, sessionCookie, signSession, STATE_COOKIE } from '@/lib/auth';

function back(req: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, appOrigin(req)));
}

// Google OAuth callback — exchange the code, verify the id_token via Google's
// tokeninfo endpoint, then allow only emails listed in allowed-emails.txt.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const rawState = req.nextUrl.searchParams.get('state') ?? '';
  const [state, nextB64] = rawState.split('.');
  const next = nextB64 ? Buffer.from(nextB64, 'base64url').toString() : '/';

  const cookieState = req.cookies.get(STATE_COOKIE)?.value;
  const res = back(req, next.startsWith('/') ? next : '/');
  res.cookies.delete(STATE_COOKIE);
  if (!code || !state || state !== cookieState) return back(req, '/login?e=state');

  const origin = appOrigin(req);
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      code,
      grant_type: 'authorization_code',
      redirect_uri: `${origin}/api/auth/callback`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!tokenRes.ok) return back(req, '/login?e=exchange');

  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) return back(req, '/login?e=exchange');

  const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${id_token}`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!infoRes.ok) return back(req, '/login?e=verify');
  const info = (await infoRes.json()) as { email?: string; email_verified?: string | boolean; aud?: string };
  if (info.aud !== process.env.GOOGLE_CLIENT_ID) return back(req, '/login?e=verify');

  const verified = info.email_verified === true || info.email_verified === 'true';
  if (!verified || !isAllowed(info.email)) return back(req, '/login?e=denied');

  res.cookies.set(sessionCookie(await signSession(info.email!)));
  return res;
}
