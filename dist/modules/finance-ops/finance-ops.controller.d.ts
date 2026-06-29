import { FinanceOpsService } from './finance-ops.service';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
export declare class FinanceOpsController {
    private readonly finance;
    constructor(finance: FinanceOpsService);
    createObligation(dto: {
        contract_id: string;
        due_date: string;
        amount_due: number;
        description?: string;
    }): Promise<any>;
    generateMonthly(dto: {
        due_date: string;
        description?: string;
    }): Promise<{
        created: number;
        skipped: number;
        total?: undefined;
    } | {
        created: number;
        skipped: number;
        total: number;
    }>;
    listObligations(contractId?: string, status?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    listPayments(contractId?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    recordPayment(dto: RecordPaymentDto): Promise<any>;
    confirmPayment(id: string): Promise<any>;
    createExpense(dto: CreateExpenseDto): Promise<any>;
    listExpenses(propertyId?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    updatePayment(id: string, dto: {
        amount?: number;
        payment_date?: string;
        method?: string;
    }): Promise<any>;
    deletePayment(id: string): Promise<{
        ok: boolean;
    }>;
    updateExpense(id: string, dto: {
        vendor?: string;
        amount?: number;
        category?: string;
        expense_date?: string;
    }): Promise<any>;
    deleteExpense(id: string): Promise<{
        ok: boolean;
    }>;
    listDeposits(status?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
    getDeposit(contractId: string): Promise<any>;
    settleDeposit(contractId: string, returnedAmount: number): Promise<any>;
    getDepositStatement(id: string): Promise<{
        deposit: any;
        deductions: any[];
    }>;
    listDeductions(id: string): Promise<any[]>;
    addDeduction(id: string, dto: {
        description: string;
        category: string;
        amount: number;
    }): Promise<any>;
    removeDeduction(depositId: string, deductionId: string): Promise<{
        deleted: boolean;
    }>;
    sendStatement(id: string): Promise<any>;
    getMyDeposit(): Promise<{
        deposit: any;
        deductions: any[];
    } | null>;
    acknowledgeDeposit(id: string, dto: {
        full_name: string;
    }): Promise<any>;
    listPenalties(status?: string, limit?: string, offset?: string): Promise<{
        data: any[];
        total: number;
    }>;
}
