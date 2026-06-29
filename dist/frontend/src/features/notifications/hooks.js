"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsKeys = void 0;
exports.useNotifications = useNotifications;
exports.useMarkNotificationRead = useMarkNotificationRead;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.notificationsKeys = {
    list: (status) => ['notifications', { status }],
};
function useNotifications(status) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.notificationsKeys.list(status),
        queryFn: () => api_1.notificationsApi.list(status),
    });
}
function useMarkNotificationRead() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (id) => api_1.notificationsApi.markRead(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
    });
}
//# sourceMappingURL=hooks.js.map