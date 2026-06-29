"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.middleware = middleware;
const server_1 = require("next/server");
const PUBLIC_PATHS = ['/login', '/403', '/404', '/500'];
/**
 * Edge-level gate: redirects to /login if there's no session cookie at all.
 * Role-based access and token-expiry checks happen client-side in
 * RouteGuard (the cookie only signals "a token was issued at some point").
 */
function middleware(request) {
    const { pathname } = request.nextUrl;
    if (PUBLIC_PATHS.some((p) => pathname.startsWith(p)) || pathname === '/') {
        return server_1.NextResponse.next();
    }
    const hasSession = request.cookies.has('coliving_session');
    if (!hasSession) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return server_1.NextResponse.redirect(loginUrl);
    }
    return server_1.NextResponse.next();
}
exports.config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
//# sourceMappingURL=middleware.js.map