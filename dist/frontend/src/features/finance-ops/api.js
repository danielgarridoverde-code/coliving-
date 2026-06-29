"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financeOpsApi = exports.EXPENSE_CATEGORIES = exports.PAYMENT_METHODS = exports.DEPOSIT_STATUSES = exports.OBLIGATION_STATUSES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.OBLIGATION_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED'];
exports.DEPOSIT_STATUSES = ['PENDING', 'PARTIAL', 'COMPLETE', 'RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN'];
exports.PAYMENT_METHODS = ['CASH', 'ZELLE', 'TRANSFER', 'CARD', 'OTHER'];
exports.EXPENSE_CATEGORIES = ['WATER', 'ELECTRICITY', 'INTERNET', 'CLEANING', 'REPAIRS', 'MAINTENANCE', 'SUPPLIES', 'OTHER'];
exports.financeOpsApi = {
    listObligations: (contractId, status) => {
        const params = new URLSearchParams();
        if (contractId)
            params.set('contract_id', contractId);
        if (status)
            params.set('status', status);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/payment-obligations${qs ? `?${qs}` : ''}`);
    },
    listPayments: (contractId) => {
        const qs = contractId ? `?contract_id=${contractId}` : '';
        return api_client_1.apiClient.get(`/payments${qs}`);
    },
    recordPayment: (input) => api_client_1.apiClient.post('/payments', input),
    listExpenses: (propertyId) => {
        const qs = propertyId ? `?property_id=${propertyId}` : '';
        return api_client_1.apiClient.get(`/expenses${qs}`);
    },
    createExpense: (input) => api_client_1.apiClient.post('/expenses', input),
    listDeposits: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/deposits${qs}`);
    },
    getDeposit: (contractId) => api_client_1.apiClient.get(`/contracts/${contractId}/deposit`),
    settleDeposit: (contractId, returnedAmount) => api_client_1.apiClient.patch(`/contracts/${contractId}/deposit/settle`, { returned_amount: returnedAmount }),
};
//# sourceMappingURL=api.js.map