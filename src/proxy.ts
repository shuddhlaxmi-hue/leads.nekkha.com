import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/auth';

// Whole-site gate — no valid session → /login. Static assets, the login page
// and the auth API routes are public; everything else requires a signed-in,
// allowlisted Google account.
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && (await verifySession(token))) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (target !== '/') url.searchParams.set('next', target);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!login|api/auth|_next/static|_next/image|favicon|icon|robots|sw.js|manifest|offline.html|apple-touch-icon).*)'],
};
