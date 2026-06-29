"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersKeys = void 0;
exports.useUsers = useUsers;
exports.useCreateUser = useCreateUser;
exports.useSetUserStatus = useSetUserStatus;
exports.useUserSessions = useUserSessions;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.usersKeys = {
    list: (role) => ['users', role ?? 'all'],
    sessions: (id) => ['users', id, 'sessions'],
};
function useUsers(role) {
    return (0, react_query_1.useQuery)({ queryKey: exports.usersKeys.list(role), queryFn: () => api_1.usersApi.list(role) });
}
function useCreateUser() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.usersApi.create(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
    });
}
function useSetUserStatus() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, status }) => api_1.usersApi.setStatus(id, status),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
    });
}
function useUserSessions(id, enabled = true) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.usersKeys.sessions(id),
        queryFn: () => api_1.usersApi.listSessions(id),
        enabled: enabled && !!id,
    });
}
//# sourceMappingURL=hooks.js.map