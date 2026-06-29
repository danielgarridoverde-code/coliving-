"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contractsApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.contractsApi = {
    list: (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.status)
            params.set('status', filters.status);
        if (filters.property_id)
            params.set('property_id', filters.property_id);
        if (filters.resident_id)
            params.set('resident_id', filters.resident_id);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/contracts${qs ? `?${qs}` : ''}`);
    },
    get: (id) => api_client_1.apiClient.get(`/contracts/${id}`),
    send: (id) => api_client_1.apiClient.post(`/contracts/${id}/send`),
    sign: (id, signer) => api_client_1.apiClient.post(`/contracts/${id}/sign`, { signer }),
    activate: (id) => api_client_1.apiClient.post(`/contracts/${id}/activate`),
    getRenewalProcess: (id) => api_client_1.apiClient.get(`/contracts/${id}/renewal-process`),
    respondToRenewal: (id, response) => api_client_1.apiClient.post(`/contracts/${id}/renew`, { response }),
    checkIn: (id, body) => api_client_1.apiClient.post(`/contracts/${id}/checkin`, body),
    checkOut: (id, body) => api_client_1.apiClient.post(`/contracts/${id}/checkout`, body),
};
//# sourceMappingURL=api.js.map