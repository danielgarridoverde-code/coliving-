import type { AuthUser } from '@/types/auth';
/**
 * Minimal base64url JWT payload decode — no signature verification.
 * The token is only ever trusted because it came back from our own
 * /auth/login response or was read from storage we wrote ourselves;
 * the backend re-verifies on every request.
 */
export declare function decodeJwt(token: string): AuthUser | null;
export declare function isTokenExpired(user: AuthUser | null): boolean;
