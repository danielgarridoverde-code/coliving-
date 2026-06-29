"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.complianceApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.complianceApi = {
    listPenalties: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/penalties${qs}`);
    },
    createPenalty: (input) => api_client_1.apiClient.post('/penalties', input),
    setPenaltyStatus: (id, status) => api_client_1.apiClient.patch(`/penalties/${id}/status`, { status }),
    listWarnings: () => api_client_1.apiClient.get('/warnings'),
    createWarning: (input) => api_client_1.apiClient.post('/warnings', input),
    listRules: () => api_client_1.apiClient.get('/rules'),
    createRule: (input) => api_client_1.apiClient.post('/rules', input),
};
//# sourceMappingURL=api.js.map