"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsKeys = void 0;
exports.useSettings = useSettings;
exports.useUpsertSetting = useUpsertSetting;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.settingsKeys = {
    list: (scopeType, scopeId) => ['settings', { scopeType, scopeId }],
};
function useSettings(scopeType, scopeId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.settingsKeys.list(scopeType, scopeId),
        queryFn: () => api_1.settingsApi.list(scopeType, scopeId),
    });
}
function useUpsertSetting() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.settingsApi.upsert(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
    });
}
//# sourceMappingURL=hooks.js.map