"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reservationKeys = void 0;
exports.useReservations = useReservations;
exports.useCreateReservation = useCreateReservation;
exports.useCancelReservation = useCancelReservation;
exports.useEquityScore = useEquityScore;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.reservationKeys = {
    all: (resourceId) => ['reservations', { resourceId }],
};
function useReservations(resourceId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.reservationKeys.all(resourceId),
        queryFn: () => api_1.sharedResourcesApi.listReservations(resourceId),
    });
}
function useCreateReservation() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.sharedResourcesApi.createReservation(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
    });
}
function useCancelReservation() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, reason }) => api_1.sharedResourcesApi.cancelReservation(id, reason),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
    });
}
function useEquityScore(residentId) {
    return (0, react_query_1.useQuery)({
        queryKey: ['equity-score', residentId],
        queryFn: () => api_1.sharedResourcesApi.getEquityScore(residentId),
        enabled: !!residentId,
    });
}
//# sourceMappingURL=hooks.js.map