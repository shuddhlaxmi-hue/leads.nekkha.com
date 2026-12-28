import { NextRequest, NextResponse } from 'next/server';
import { appOrigin, SESSION_COOKIE } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/login', appOrigin(req)));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
