"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financeOpsKeys = void 0;
exports.useObligations = useObligations;
exports.usePayments = usePayments;
exports.useRecordPayment = useRecordPayment;
exports.useExpenses = useExpenses;
exports.useCreateExpense = useCreateExpense;
exports.useDeposits = useDeposits;
exports.useSettleDeposit = useSettleDeposit;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.financeOpsKeys = {
    obligations: (contractId, status) => ['payment-obligations', { contractId, status }],
    payments: (contractId) => ['payments', { contractId }],
    expenses: (propertyId) => ['expenses', { propertyId }],
    deposits: (status) => ['deposits', { status }],
};
function useObligations(contractId, status) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeOpsKeys.obligations(contractId, status),
        queryFn: () => api_1.financeOpsApi.listObligations(contractId, status),
    });
}
function usePayments(contractId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeOpsKeys.payments(contractId),
        queryFn: () => api_1.financeOpsApi.listPayments(contractId),
    });
}
function useRecordPayment() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeOpsApi.recordPayment(input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['payments'] });
            qc.invalidateQueries({ queryKey: ['payment-obligations'] });
        },
    });
}
function useExpenses(propertyId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeOpsKeys.expenses(propertyId),
        queryFn: () => api_1.financeOpsApi.listExpenses(propertyId),
    });
}
function useCreateExpense() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeOpsApi.createExpense(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
    });
}
function useDeposits(status) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeOpsKeys.deposits(status),
        queryFn: () => api_1.financeOpsApi.listDeposits(status),
    });
}
function useSettleDeposit() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ contractId, returnedAmount }) => api_1.financeOpsApi.settleDeposit(contractId, returnedAmount),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['deposits'] }),
    });
}
//# sourceMappingURL=hooks.js.map