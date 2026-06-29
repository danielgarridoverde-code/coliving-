declare const PAYMENT_METHODS: readonly ["CASH", "ZELLE", "TRANSFER", "CARD", "OTHER"];
declare const EXPENSE_CATEGORIES: readonly ["WATER", "ELECTRICITY", "INTERNET", "CLEANING", "REPAIRS", "MAINTENANCE", "SUPPLIES", "OTHER"];
export declare class RecordPaymentDto {
    obligation_id?: string;
    contract_id: string;
    resident_id: string;
    amount: number;
    payment_date: string;
    method: typeof PAYMENT_METHODS[number];
}
export declare class CreateExpenseDto {
    property_id: string;
    room_id?: string;
    category: typeof EXPENSE_CATEGORIES[number];
    amount: number;
    expense_date: string;
    vendor?: string;
}
export {};
