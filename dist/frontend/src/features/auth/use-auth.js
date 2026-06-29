"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLogin = useLogin;
exports.useLogout = useLogout;
const react_query_1 = require("@tanstack/react-query");
const navigation_1 = require("next/navigation");
const api_1 = require("./api");
const auth_store_1 = require("@/lib/auth-store");
function useLogin() {
    const router = (0, navigation_1.useRouter)();
    const setToken = (0, auth_store_1.useAuthStore)((s) => s.setToken);
    return (0, react_query_1.useMutation)({
        mutationFn: (payload) => (0, api_1.login)(payload),
        onSuccess: ({ access_token }) => {
            setToken(access_token);
            const user = auth_store_1.useAuthStore.getState().user;
            router.replace((0, auth_store_1.homeRouteForRole)(user?.role));
        },
    });
}
function useLogout() {
    const router = (0, navigation_1.useRouter)();
    const logoutLocal = (0, auth_store_1.useAuthStore)((s) => s.logout);
    return (0, react_query_1.useMutation)({
        mutationFn: () => (0, api_1.logout)(),
        onSettled: () => {
            logoutLocal();
            router.replace('/login');
        },
    });
}
//# sourceMappingURL=use-auth.js.map