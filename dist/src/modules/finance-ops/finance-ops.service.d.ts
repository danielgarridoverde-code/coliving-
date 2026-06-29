import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
export declare class FinanceOpsService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    listObligations(contractId?: string, status?: string): Promise<any[]>;
    listPayments(contractId?: string): Promise<any[]>;
    /**
     * Records a payment against an obligation (or freestanding), updates the
     * obligation's amount_paid/status, writes the matching `incomes` row, and
     * publishes PaymentReceived + IncomeRecorded — the sole inputs to the
     * financial_metric_snapshots computed by coliving-analytics.
     */
    recordPayment(dto: RecordPaymentDto): Promise<any>;
    createExpense(dto: CreateExpenseDto): Promise<any>;
    listExpenses(propertyId?: string): Promise<any[]>;
    listDeposits(status?: string): Promise<any[]>;
    getDeposit(contractId: string): Promise<any>;
    /**
     * Manual settlement endpoint (admin can also rely on the automatic
     * settlement performed by DepositSettlementListener on CheckOutCompleted).
     */
    settleDeposit(contractId: string, returnedAmount: number): Promise<any>;
    listPenalties(status?: string): Promise<any[]>;
}
