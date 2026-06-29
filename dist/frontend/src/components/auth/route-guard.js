"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.RouteGuard = RouteGuard;
const react_1 = require("react");
const navigation_1 = require("next/navigation");
const auth_store_1 = require("@/lib/auth-store");
/**
 * Client-side guard for layouts. Server-side enforcement happens in
 * middleware.ts (token presence) and, ultimately, the backend's RolesGuard —
 * this is UX-level (redirect to the right home, avoid flashing wrong-role UI).
 */
function RouteGuard({ allow, children }) {
    const router = (0, navigation_1.useRouter)();
    const isAuthenticated = (0, auth_store_1.useAuthStore)((s) => s.isAuthenticated());
    const role = (0, auth_store_1.useAuthStore)((s) => s.user?.role);
    (0, react_1.useEffect)(() => {
        if (!isAuthenticated) {
            router.replace('/login');
            return;
        }
        if (role && !allow.includes(role)) {
            router.replace('/403');
        }
    }, [isAuthenticated, role, allow, router]);
    if (!isAuthenticated || (role && !allow.includes(role))) {
        return null;
    }
    return <>{children}</>;
}
//# sourceMappingURL=route-guard.js.map