import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { appOrigin, STATE_COOKIE } from '@/lib/auth';

// Kick off Google sign-in — same OAuth client as nexa.market.
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: 'GOOGLE_CLIENT_ID not set' }, { status: 500 });

  const state = randomBytes(16).toString('hex');
  const redirectUri = `${appOrigin(req)}/api/auth/callback`;
  const next = req.nextUrl.searchParams.get('next') || '/';

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', `${state}.${Buffer.from(next).toString('base64url')}`);
  url.searchParams.set('prompt', 'select_account');

  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return res;
}
