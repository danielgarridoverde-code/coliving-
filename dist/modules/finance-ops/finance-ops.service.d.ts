import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
import { NotifyService } from '../../common/notify/notify.service';
export declare class FinanceOpsService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    private readonly notify;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus, notify: NotifyService);
    private actor;
    createObligation(dto: {
        contract_id: string;
        due_date: string;
        amount_due: number;
        description?: string;
    }): Promise<any>;
    listObligations(contractId?: string, status?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    listPayments(contractId?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    /**
     * Records a payment against an obligation (or freestanding), updates the
     * obligation's amount_paid/status, writes the matching `incomes` row, and
     * publishes PaymentReceived + IncomeRecorded — the sole inputs to the
     * financial_metric_snapshots computed by coliving-analytics.
     */
    recordPayment(dto: RecordPaymentDto): Promise<any>;
    createExpense(dto: CreateExpenseDto): Promise<any>;
    listExpenses(propertyId?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    listDeposits(status?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    getDeposit(contractId: string): Promise<any>;
    /**
     * Manual settlement endpoint (admin can also rely on the automatic
     * settlement performed by DepositSettlementListener on CheckOutCompleted).
     */
    settleDeposit(contractId: string, returnedAmount: number): Promise<any>;
    confirmPayment(paymentId: string): Promise<any>;
    listDepositDeductions(depositId: string): Promise<any[]>;
    addDepositDeduction(depositId: string, dto: {
        description: string;
        category: string;
        amount: number;
    }): Promise<any>;
    removeDepositDeduction(depositId: string, deductionId: string): Promise<{
        deleted: boolean;
    }>;
    getDepositStatement(depositId: string): Promise<{
        deposit: any;
        deductions: any[];
    }>;
    sendDepositStatement(depositId: string): Promise<any>;
    acknowledgeDeposit(depositId: string, dto: {
        full_name: string;
    }): Promise<any>;
    getMyDeposit(): Promise<{
        deposit: any;
        deductions: any[];
    } | null>;
    listPenalties(status?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    generateMonthlyObligations(dueDate: string, description?: string): Promise<{
        created: number;
        skipped: number;
        total?: undefined;
    } | {
        created: number;
        skipped: number;
        total: number;
    }>;
    updatePayment(paymentId: string, dto: {
        amount?: number;
        payment_date?: string;
        method?: string;
    }): Promise<any>;
    updateExpense(expenseId: string, dto: {
        vendor?: string;
        amount?: number;
        category?: string;
        expense_date?: string;
    }): Promise<any>;
    deletePayment(paymentId: string): Promise<{
        ok: boolean;
    }>;
    deleteExpense(expenseId: string): Promise<{
        ok: boolean;
    }>;
}
