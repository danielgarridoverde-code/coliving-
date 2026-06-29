"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RootPage;
const react_1 = require("react");
const navigation_1 = require("next/navigation");
const auth_store_1 = require("@/lib/auth-store");
function RootPage() {
    const router = (0, navigation_1.useRouter)();
    const isAuthenticated = (0, auth_store_1.useAuthStore)((s) => s.isAuthenticated());
    const role = (0, auth_store_1.useAuthStore)((s) => s.user?.role);
    (0, react_1.useEffect)(() => {
        router.replace(isAuthenticated ? (0, auth_store_1.homeRouteForRole)(role) : '/login');
    }, [isAuthenticated, role, router]);
    return null;
}
//# sourceMappingURL=page.js.map