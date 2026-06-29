"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiClient = exports.ApiError = void 0;
const auth_store_1 = require("./auth-store");
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
class ApiError extends Error {
    constructor(status, body, message) {
        super(message);
        this.status = status;
        this.body = body;
        this.name = 'ApiError';
    }
}
exports.ApiError = ApiError;
async function request(path, options = {}) {
    const { body, unauthenticated, headers, ...rest } = options;
    const token = auth_store_1.useAuthStore.getState().token;
    const finalHeaders = {
        Accept: 'application/json',
        ...headers,
    };
    if (body !== undefined) {
        finalHeaders['Content-Type'] = 'application/json';
    }
    if (token && !unauthenticated) {
        finalHeaders['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        headers: finalHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
        auth_store_1.useAuthStore.getState().logout();
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
    }
    if (!res.ok) {
        let parsed = null;
        try {
            parsed = await res.json();
        }
        catch {
            /* no body */
        }
        const message = parsed?.message ?? `Request failed with status ${res.status}`;
        throw new ApiError(res.status, parsed, message);
    }
    if (res.status === 204) {
        return undefined;
    }
    return (await res.json());
}
exports.apiClient = {
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
//# sourceMappingURL=api-client.js.map