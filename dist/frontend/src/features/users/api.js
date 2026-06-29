"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.usersApi = {
    list: (role) => {
        const qs = role ? `?role=${role}` : '';
        return api_client_1.apiClient.get(`/users${qs}`);
    },
    create: (input) => api_client_1.apiClient.post('/users', input),
    setStatus: (id, status) => api_client_1.apiClient.patch(`/users/${id}/status`, { status }),
    listSessions: (id) => api_client_1.apiClient.get(`/users/${id}/sessions`),
};
//# sourceMappingURL=api.js.map