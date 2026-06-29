"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.filesApi = exports.FILE_ENTITY_TYPES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.FILE_ENTITY_TYPES = ['PROPERTY', 'RESIDENT'];
exports.filesApi = {
    list: (entityType, entityId) => api_client_1.apiClient.get(`/files?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId)}`),
    upload: (input) => api_client_1.apiClient.post('/files', input),
};
//# sourceMappingURL=api.js.map