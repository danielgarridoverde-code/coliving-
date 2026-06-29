"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sharedResourcesApi = exports.RESERVATION_STATUSES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.RESERVATION_STATUSES = ['RESERVED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'];
exports.sharedResourcesApi = {
    listReservations: (resourceId) => {
        const qs = resourceId ? `?resource_id=${resourceId}` : '';
        return api_client_1.apiClient.get(`/reservations${qs}`);
    },
    createReservation: (input) => api_client_1.apiClient.post('/reservations', input),
    cancelReservation: (id, reason) => {
        const qs = reason ? `?reason=${reason}` : '';
        return api_client_1.apiClient.delete(`/reservations/${id}${qs}`);
    },
    getEquityScore: (residentId) => api_client_1.apiClient.get(`/residents/${residentId}/equity-score`),
};
//# sourceMappingURL=api.js.map