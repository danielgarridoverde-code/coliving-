export declare class RecordPaymentDto {
    obligation_id?: string;
    contract_id: string;
    resident_id: string;
    amount: number;
    payment_date: string;
    method: 'CASH' | 'ZELLE' | 'TRANSFER' | 'CARD' | 'OTHER';
}
export declare class CreateExpenseDto {
    property_id: string;
    room_id?: string;
    category: 'WATER' | 'ELECTRICITY' | 'INTERNET' | 'CLEANING' | 'REPAIRS' | 'MAINTENANCE' | 'SUPPLIES' | 'OTHER';
    amount: number;
    expense_date: string;
    vendor?: string;
}
