"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.automationApi = exports.TRIGGER_TYPES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.TRIGGER_TYPES = ['EVENT', 'SCHEDULE'];
exports.automationApi = {
    listRules: (active) => {
        const qs = active === undefined ? '' : `?active=${active}`;
        return api_client_1.apiClient.get(`/automation-rules${qs}`);
    },
    createRule: (input) => api_client_1.apiClient.post('/automation-rules', input),
    setRuleActive: (id, active) => api_client_1.apiClient.patch(`/automation-rules/${id}/active`, { active }),
    listWorkflowInstances: (status, relatedEntityId) => {
        const params = new URLSearchParams();
        if (status)
            params.set('status', status);
        if (relatedEntityId)
            params.set('related_entity_id', relatedEntityId);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/workflow-instances${qs ? `?${qs}` : ''}`);
    },
};
//# sourceMappingURL=api.js.map