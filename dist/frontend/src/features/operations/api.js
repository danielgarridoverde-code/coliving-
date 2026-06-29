"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.operationsApi = exports.TICKET_STATUSES = exports.TICKET_CATEGORIES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.TICKET_CATEGORIES = [
    'TRASH',
    'BATHROOM',
    'KITCHEN_DIRTY',
    'KITCHEN_OCCUPIED',
    'HOT',
    'COLD',
    'DAMAGE_ROOM',
    'DAMAGE_COMMON',
    'OTHER',
];
exports.TICKET_STATUSES = ['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
exports.operationsApi = {
    listTickets: (status, propertyId) => {
        const params = new URLSearchParams();
        if (status)
            params.set('status', status);
        if (propertyId)
            params.set('property_id', propertyId);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/tickets${qs ? `?${qs}` : ''}`);
    },
    createTicket: (input) => api_client_1.apiClient.post('/tickets', input),
    setTicketStatus: (id, status) => api_client_1.apiClient.patch(`/tickets/${id}/status`, { status }),
    listMaintenanceOrders: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/maintenance-orders${qs}`);
    },
    createMaintenanceOrder: (ticketId, input) => api_client_1.apiClient.post(`/tickets/${ticketId}/maintenance-orders`, input),
    completeMaintenanceOrder: (id) => api_client_1.apiClient.patch(`/maintenance-orders/${id}/complete`),
};
//# sourceMappingURL=api.js.map