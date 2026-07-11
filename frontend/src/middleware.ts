import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login', '/403', '/404', '/500', '/admin.html', '/resident.html', '/admin-V1F.html', '/resident-V1F.html', '/login-V1F.html', '/', '/apply', '/claim', '/reset-pin', '/legal'];

/**
 * Edge-level gate: redirects to /login if there's no session cookie at all.
 * Role-based access and token-expiry checks happen client-side in
 * RouteGuard (the cookie only signals "a token was issued at some point").
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p)) || pathname === '/') {
    return NextResponse.next();
  }

  const hasSession = request.cookies.has('coliving_session');
  if (!hasSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
