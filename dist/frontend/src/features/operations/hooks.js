"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.operationsKeys = void 0;
exports.useTickets = useTickets;
exports.useCreateTicket = useCreateTicket;
exports.useSetTicketStatus = useSetTicketStatus;
exports.useMaintenanceOrders = useMaintenanceOrders;
exports.useCreateMaintenanceOrder = useCreateMaintenanceOrder;
exports.useCompleteMaintenanceOrder = useCompleteMaintenanceOrder;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.operationsKeys = {
    tickets: (status, propertyId) => ['tickets', { status, propertyId }],
    maintenanceOrders: (status) => ['maintenance-orders', { status }],
};
function useTickets(status, propertyId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.operationsKeys.tickets(status, propertyId),
        queryFn: () => api_1.operationsApi.listTickets(status, propertyId),
    });
}
function useCreateTicket() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.operationsApi.createTicket(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
    });
}
function useSetTicketStatus() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, status }) => api_1.operationsApi.setTicketStatus(id, status),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
    });
}
function useMaintenanceOrders(status) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.operationsKeys.maintenanceOrders(status),
        queryFn: () => api_1.operationsApi.listMaintenanceOrders(status),
    });
}
function useCreateMaintenanceOrder() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ ticketId, input }) => api_1.operationsApi.createMaintenanceOrder(ticketId, input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['tickets'] });
            qc.invalidateQueries({ queryKey: ['maintenance-orders'] });
        },
    });
}
function useCompleteMaintenanceOrder() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (id) => api_1.operationsApi.completeMaintenanceOrder(id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['maintenance-orders'] });
            qc.invalidateQueries({ queryKey: ['tickets'] });
        },
    });
}
//# sourceMappingURL=hooks.js.map