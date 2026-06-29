export declare const financeOpsKeys: {
    obligations: (contractId?: string, status?: string) => readonly ["payment-obligations", {
        readonly contractId: string | undefined;
        readonly status: string | undefined;
    }];
    payments: (contractId?: string) => readonly ["payments", {
        readonly contractId: string | undefined;
    }];
    expenses: (propertyId?: string) => readonly ["expenses", {
        readonly propertyId: string | undefined;
    }];
    deposits: (status?: string) => readonly ["deposits", {
        readonly status: string | undefined;
    }];
};
export declare function useObligations(contractId?: string, status?: string): any;
export declare function usePayments(contractId?: string): any;
export declare function useRecordPayment(): any;
export declare function useExpenses(propertyId?: string): any;
export declare function useCreateExpense(): any;
export declare function useDeposits(status?: string): any;
export declare function useSettleDeposit(): any;
