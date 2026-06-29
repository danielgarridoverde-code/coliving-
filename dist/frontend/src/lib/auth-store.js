"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useAuthStore = void 0;
exports.homeRouteForRole = homeRouteForRole;
const zustand_1 = require("zustand");
const middleware_1 = require("zustand/middleware");
const jwt_1 = require("./jwt");
exports.useAuthStore = (0, zustand_1.create)()((0, middleware_1.persist)((set, get) => ({
    token: null,
    user: null,
    setToken: (token) => {
        if (!token) {
            set({ token: null, user: null });
            if (typeof document !== 'undefined')
                document.cookie = 'coliving_session=; Max-Age=0; path=/';
            return;
        }
        set({ token, user: (0, jwt_1.decodeJwt)(token) });
        // Mirrored into a cookie (non-sensitive presence flag) so middleware
        // can redirect unauthenticated users before any client JS runs.
        if (typeof document !== 'undefined') {
            document.cookie = `coliving_session=1; path=/; max-age=${60 * 60 * 24 * 7}`;
        }
    },
    logout: () => {
        set({ token: null, user: null });
        if (typeof document !== 'undefined')
            document.cookie = 'coliving_session=; Max-Age=0; path=/';
    },
    isAuthenticated: () => {
        const { token, user } = get();
        return !!token && !(0, jwt_1.isTokenExpired)(user);
    },
    hasRole: (...roles) => {
        const { user } = get();
        return !!user && roles.includes(user.role);
    },
}), {
    name: 'coliving-auth',
    partialize: (state) => ({ token: state.token, user: state.user }),
}));
/** Home route per role, used after login and by the root redirect. */
function homeRouteForRole(role) {
    switch (role) {
        case 'ADMIN':
            return '/admin/dashboard';
        case 'RESIDENT':
            return '/portal/dashboard';
        case 'PROSPECT':
            return '/apply/start';
        default:
            return '/login';
    }
}
//# sourceMappingURL=auth-store.js.map