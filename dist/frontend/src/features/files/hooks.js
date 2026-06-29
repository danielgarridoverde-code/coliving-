"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.filesKeys = void 0;
exports.useFiles = useFiles;
exports.useUploadFile = useUploadFile;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.filesKeys = {
    list: (entityType, entityId) => ['files', { entityType, entityId }],
};
function useFiles(entityType, entityId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.filesKeys.list(entityType, entityId),
        queryFn: () => api_1.filesApi.list(entityType, entityId),
        enabled: !!entityType && !!entityId,
    });
}
function useUploadFile() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.filesApi.upload(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['files'] }),
    });
}
//# sourceMappingURL=hooks.js.map