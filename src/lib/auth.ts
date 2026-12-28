import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SignJWT, jwtVerify } from 'jose';

// Google-login gate for the whole site. Session = HS256 JWT in an httpOnly
// cookie; access is limited to emails listed in allowed-emails.txt.
export const SESSION_COOKIE = 'leads_session';
export const STATE_COOKIE = 'leads_oauth_state';
const ISSUER = 'leads-nekkha';
const SESSION_DAYS = 30;

function secret(): Uint8Array {
  // AUTH_SECRET lives in server .env (gitignored). A missing secret fails
  // closed — sessions can't be forged because signing is impossible.
  return new TextEncoder().encode(process.env.AUTH_SECRET || '');
}

const LIST_PATH = path.join(process.cwd(), 'allowed-emails.txt');
let cachedList: { at: number; emails: Set<string> } | null = null;

export function allowedEmails(): Set<string> {
  // re-read at most once a minute — edits land without a redeploy
  if (cachedList && Date.now() - cachedList.at < 60_000) return cachedList.emails;
  const emails = new Set(
    readFileSync(LIST_PATH, 'utf8')
      .split('\n')
      .map((l) => l.trim().toLowerCase())
      .filter((l) => l && !l.startsWith('#'))
  );
  cachedList = { at: Date.now(), emails };
  return emails;
}

export const isAllowed = (email?: string | null) =>
  !!email && allowedEmails().has(email.toLowerCase());

export async function signSession(email: string): Promise<string> {
  return new SignJWT({ email: email.toLowerCase() })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setAudience(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER, audience: ISSUER });
    const email = typeof payload.email === 'string' ? payload.email : null;
    return isAllowed(email) ? email : null;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  };
}

// redirect_uri for the Google consent screen — same client as nexa.market;
// APP_ORIGIN overrides when the host header isn't the public domain
export function appOrigin(req: Request): string {
  return (process.env.APP_ORIGIN || new URL(req.url).origin).replace(/\/$/, '');
}
