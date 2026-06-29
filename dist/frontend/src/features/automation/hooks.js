"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.automationKeys = void 0;
exports.useAutomationRules = useAutomationRules;
exports.useCreateAutomationRule = useCreateAutomationRule;
exports.useSetRuleActive = useSetRuleActive;
exports.useWorkflowInstances = useWorkflowInstances;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.automationKeys = {
    rules: (active) => ['automation-rules', { active }],
    instances: (status, relatedEntityId) => ['workflow-instances', { status, relatedEntityId }],
};
function useAutomationRules(active) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.automationKeys.rules(active),
        queryFn: () => api_1.automationApi.listRules(active),
    });
}
function useCreateAutomationRule() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.automationApi.createRule(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['automation-rules'] }),
    });
}
function useSetRuleActive() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, active }) => api_1.automationApi.setRuleActive(id, active),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['automation-rules'] }),
    });
}
function useWorkflowInstances(status, relatedEntityId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.automationKeys.instances(status, relatedEntityId),
        queryFn: () => api_1.automationApi.listWorkflowInstances(status, relatedEntityId),
    });
}
//# sourceMappingURL=hooks.js.map