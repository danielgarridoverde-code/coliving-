export declare const OBLIGATION_STATUSES: readonly ["PENDING", "PARTIAL", "PAID", "OVERDUE", "CANCELLED"];
export declare const DEPOSIT_STATUSES: readonly ["PENDING", "PARTIAL", "COMPLETE", "RETAINED", "PARTIAL_RETURN", "FULL_RETURN"];
export declare const PAYMENT_METHODS: readonly ["CASH", "ZELLE", "TRANSFER", "CARD", "OTHER"];
export declare const EXPENSE_CATEGORIES: readonly ["WATER", "ELECTRICITY", "INTERNET", "CLEANING", "REPAIRS", "MAINTENANCE", "SUPPLIES", "OTHER"];
export interface RecordPaymentInput {
    obligation_id?: string;
    contract_id: string;
    resident_id: string;
    amount: number;
    payment_date: string;
    method: (typeof PAYMENT_METHODS)[number];
}
export interface CreateExpenseInput {
    property_id: string;
    room_id?: string;
    category: (typeof EXPENSE_CATEGORIES)[number];
    amount: number;
    expense_date: string;
    vendor?: string;
}
export declare const financeOpsApi: {
    listObligations: (contractId?: string, status?: string) => any;
    listPayments: (contractId?: string) => any;
    recordPayment: (input: RecordPaymentInput) => any;
    listExpenses: (propertyId?: string) => any;
    createExpense: (input: CreateExpenseInput) => any;
    listDeposits: (status?: string) => any;
    getDeposit: (contractId: string) => any;
    settleDeposit: (contractId: string, returnedAmount: number) => any;
};
