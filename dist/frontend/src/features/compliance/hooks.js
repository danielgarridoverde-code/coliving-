"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.complianceKeys = void 0;
exports.usePenalties = usePenalties;
exports.useCreatePenalty = useCreatePenalty;
exports.useSetPenaltyStatus = useSetPenaltyStatus;
exports.useWarnings = useWarnings;
exports.useCreateWarning = useCreateWarning;
exports.useRules = useRules;
exports.useCreateRule = useCreateRule;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.complianceKeys = {
    penalties: (status) => ['compliance', 'penalties', status ?? 'all'],
    warnings: () => ['compliance', 'warnings'],
    rules: () => ['compliance', 'rules'],
};
function usePenalties(status) {
    return (0, react_query_1.useQuery)({ queryKey: exports.complianceKeys.penalties(status), queryFn: () => api_1.complianceApi.listPenalties(status) });
}
function useCreatePenalty() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.complianceApi.createPenalty(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['compliance', 'penalties'] }),
    });
}
function useSetPenaltyStatus() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, status }) => api_1.complianceApi.setPenaltyStatus(id, status),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['compliance', 'penalties'] }),
    });
}
function useWarnings() {
    return (0, react_query_1.useQuery)({ queryKey: exports.complianceKeys.warnings(), queryFn: () => api_1.complianceApi.listWarnings() });
}
function useCreateWarning() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.complianceApi.createWarning(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.complianceKeys.warnings() }),
    });
}
function useRules() {
    return (0, react_query_1.useQuery)({ queryKey: exports.complianceKeys.rules(), queryFn: () => api_1.complianceApi.listRules() });
}
function useCreateRule() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.complianceApi.createRule(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.complianceKeys.rules() }),
    });
}
//# sourceMappingURL=hooks.js.map