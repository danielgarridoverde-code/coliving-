"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prospectKeys = void 0;
exports.useProspects = useProspects;
exports.useProspect = useProspect;
exports.useSetProspectStatus = useSetProspectStatus;
exports.useScheduleVisit = useScheduleVisit;
exports.useCompleteVisit = useCompleteVisit;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.prospectKeys = {
    all: (status) => ['prospects', { status }],
    detail: (id) => ['prospects', id],
};
function useProspects(status) {
    return (0, react_query_1.useQuery)({ queryKey: exports.prospectKeys.all(status), queryFn: () => api_1.prospectsApi.list(status) });
}
function useProspect(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.prospectKeys.detail(id), queryFn: () => api_1.prospectsApi.get(id), enabled: !!id });
}
function useSetProspectStatus(id) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ status, reason }) => api_1.prospectsApi.setStatus(id, status, reason),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.prospectKeys.detail(id) });
            qc.invalidateQueries({ queryKey: ['prospects'] });
        },
    });
}
function useScheduleVisit(id) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.prospectsApi.scheduleVisit(id, input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.prospectKeys.detail(id) });
            qc.invalidateQueries({ queryKey: ['prospects'] });
        },
    });
}
function useCompleteVisit(prospectId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ visitId, input }) => api_1.prospectsApi.completeVisit(visitId, input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.prospectKeys.detail(prospectId) });
            qc.invalidateQueries({ queryKey: ['prospects'] });
        },
    });
}
//# sourceMappingURL=hooks.js.map