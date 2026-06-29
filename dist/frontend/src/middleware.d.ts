import type { NextRequest } from 'next/server';
/**
 * Edge-level gate: redirects to /login if there's no session cookie at all.
 * Role-based access and token-expiry checks happen client-side in
 * RouteGuard (the cookie only signals "a token was issued at some point").
 */
export declare function middleware(request: NextRequest): any;
export declare const config: {
    matcher: string[];
};
