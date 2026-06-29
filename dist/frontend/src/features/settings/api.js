"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.settingsApi = {
    list: (scopeType, scopeId) => {
        const params = new URLSearchParams();
        if (scopeType)
            params.set('scope_type', scopeType);
        if (scopeId)
            params.set('scope_id', scopeId);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/settings${qs ? `?${qs}` : ''}`);
    },
    upsert: (input) => api_client_1.apiClient.put('/settings', input),
};
//# sourceMappingURL=api.js.map