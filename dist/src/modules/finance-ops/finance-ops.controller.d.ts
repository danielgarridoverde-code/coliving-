import { FinanceOpsService } from './finance-ops.service';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
export declare class FinanceOpsController {
    private readonly finance;
    constructor(finance: FinanceOpsService);
    listObligations(contractId?: string, status?: string): Promise<any[]>;
    listPayments(contractId?: string): Promise<any[]>;
    recordPayment(dto: RecordPaymentDto): Promise<any>;
    createExpense(dto: CreateExpenseDto): Promise<any>;
    listExpenses(propertyId?: string): Promise<any[]>;
    listDeposits(status?: string): Promise<any[]>;
    getDeposit(contractId: string): Promise<any>;
    settleDeposit(contractId: string, returnedAmount: number): Promise<any>;
    listPenalties(status?: string): Promise<any[]>;
}
