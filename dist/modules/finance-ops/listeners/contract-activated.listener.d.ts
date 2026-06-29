import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
interface ContractActivatedPayload {
    start_date: string;
    end_date: string;
    monthly_rent: number;
    deposit_amount: number;
}
/**
 * Subscriber to ContractActivated (Event Model, D6 Finance row):
 * generates one PaymentObligation per month of the contract term and
 * the initial Deposit record. Runs with system_worker (BYPASSRLS) since
 * it executes outside the originating request's tenant transaction.
 */
export declare class ContractActivatedListener {
    private readonly sys;
    private readonly logger;
    constructor(sys: SystemDatabaseService);
    handle(envelope: EventEnvelope<ContractActivatedPayload>): Promise<void>;
}
export {};
