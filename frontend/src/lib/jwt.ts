import type { AuthUser } from '@/types/auth';

/**
 * Minimal base64url JWT payload decode — no signature verification.
 * The token is only ever trusted because it came back from our own
 * /auth/login response or was read from storage we wrote ourselves;
 * the backend re-verifies on every request.
 */
export function decodeJwt(token: string): AuthUser | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json) as AuthUser;
  } catch {
    return null;
  }
}

export function isTokenExpired(user: AuthUser | null): boolean {
  if (!user) return true;
  return user.exp * 1000 <= Date.now();
}
