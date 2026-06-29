"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeJwt = decodeJwt;
exports.isTokenExpired = isTokenExpired;
/**
 * Minimal base64url JWT payload decode — no signature verification.
 * The token is only ever trusted because it came back from our own
 * /auth/login response or was read from storage we wrote ourselves;
 * the backend re-verifies on every request.
 */
function decodeJwt(token) {
    try {
        const [, payload] = token.split('.');
        if (!payload)
            return null;
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const json = decodeURIComponent(atob(base64)
            .split('')
            .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
            .join(''));
        return JSON.parse(json);
    }
    catch {
        return null;
    }
}
function isTokenExpired(user) {
    if (!user)
        return true;
    return user.exp * 1000 <= Date.now();
}
//# sourceMappingURL=jwt.js.map