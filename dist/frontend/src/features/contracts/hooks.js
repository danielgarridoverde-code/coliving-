"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contractKeys = void 0;
exports.useContracts = useContracts;
exports.useContract = useContract;
exports.useRenewalProcess = useRenewalProcess;
exports.useSendContract = useSendContract;
exports.useActivateContract = useActivateContract;
exports.useSignContract = useSignContract;
exports.useRespondToRenewal = useRespondToRenewal;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.contractKeys = {
    all: (filters = {}) => ['contracts', filters],
    detail: (id) => ['contracts', id],
    renewal: (id) => ['contracts', id, 'renewal-process'],
};
function useContracts(filters = {}) {
    return (0, react_query_1.useQuery)({ queryKey: exports.contractKeys.all(filters), queryFn: () => api_1.contractsApi.list(filters) });
}
function useContract(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.contractKeys.detail(id), queryFn: () => api_1.contractsApi.get(id), enabled: !!id });
}
function useRenewalProcess(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.contractKeys.renewal(id), queryFn: () => api_1.contractsApi.getRenewalProcess(id), enabled: !!id });
}
function useContractAction(id, fn) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: () => fn(id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.contractKeys.detail(id) });
            qc.invalidateQueries({ queryKey: ['contracts'] });
        },
    });
}
function useSendContract(id) {
    return useContractAction(id, api_1.contractsApi.send);
}
function useActivateContract(id) {
    return useContractAction(id, api_1.contractsApi.activate);
}
function useSignContract(id) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (signer) => api_1.contractsApi.sign(id, signer),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.contractKeys.detail(id) });
            qc.invalidateQueries({ queryKey: ['contracts'] });
        },
    });
}
function useRespondToRenewal(id) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (response) => api_1.contractsApi.respondToRenewal(id, response),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.contractKeys.renewal(id) });
            qc.invalidateQueries({ queryKey: exports.contractKeys.detail(id) });
        },
    });
}
//# sourceMappingURL=hooks.js.map