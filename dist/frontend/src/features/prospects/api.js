"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prospectsApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.prospectsApi = {
    list: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/prospects${qs}`);
    },
    get: (id) => api_client_1.apiClient.get(`/prospects/${id}`),
    setStatus: (id, status, reason) => api_client_1.apiClient.patch(`/prospects/${id}/status`, { status, reason }),
    scheduleVisit: (id, input) => api_client_1.apiClient.post(`/prospects/${id}/visits`, input),
    completeVisit: (visitId, input) => api_client_1.apiClient.patch(`/visits/${visitId}/complete`, input),
};
//# sourceMappingURL=api.js.map