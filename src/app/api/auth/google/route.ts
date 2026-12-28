import { NextRequest, NextResponse } from 'next/server';
import { isAllowed, sessionCookie, signSession } from '@/lib/auth';

// Google sign-in via the GIS code-popup flow — the browser exchanges a code
// with redirect_uri "postmessage", so no redirect URI needs registering in
// the Google console (same mechanism nexa.market uses).
export async function POST(req: NextRequest) {
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  if (!code) return NextResponse.json({ error: 'exchange' }, { status: 400 });

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      code,
      grant_type: 'authorization_code',
      redirect_uri: 'postmessage',
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!tokenRes.ok) return NextResponse.json({ error: 'exchange' }, { status: 401 });

  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) return NextResponse.json({ error: 'exchange' }, { status: 401 });

  const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${id_token}`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!infoRes.ok) return NextResponse.json({ error: 'verify' }, { status: 401 });
  const info = (await infoRes.json()) as { email?: string; email_verified?: string | boolean; aud?: string };
  if (info.aud !== process.env.GOOGLE_CLIENT_ID) return NextResponse.json({ error: 'verify' }, { status: 401 });

  const verified = info.email_verified === true || info.email_verified === 'true';
  if (!verified || !isAllowed(info.email)) return NextResponse.json({ error: 'denied' }, { status: 403 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie(await signSession(info.email!)));
  return res;
}
