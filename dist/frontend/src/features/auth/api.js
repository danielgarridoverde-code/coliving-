"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.logout = logout;
const api_client_1 = require("@/lib/api-client");
function login(payload) {
    return api_client_1.apiClient.post('/auth/login', payload, { unauthenticated: true });
}
function logout() {
    return api_client_1.apiClient.post('/auth/logout');
}
//# sourceMappingURL=api.js.map