import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
interface CheckOutPayload {
    check_out_id: string;
    damages_found: boolean;
}
/**
 * CheckOutCompleted -> settle the deposit. If damages were found, the
 * check_outs.settlement JSON (set by coliving-leasing's checkOut) is
 * expected to carry a `deduction` amount; otherwise the full deposit
 * is returned. Publishes DepositSettled.
 */
export declare class DepositSettlementListener {
    private readonly sys;
    private readonly bus;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    handle(envelope: EventEnvelope<CheckOutPayload>): Promise<void>;
}
export {};
