"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.notificationsApi = {
    list: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/notifications${qs}`);
    },
    markRead: (id) => api_client_1.apiClient.patch(`/notifications/${id}/read`),
};
//# sourceMappingURL=api.js.map