import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
/**
 * The `residents` row already exists (status PROSPECT) by the time a
 * contract is created, since contracts.resident_id is NOT NULL. These
 * listeners transition that row's status as the lease activates/ends.
 */
export declare class ResidencyListeners {
    private readonly sys;
    private readonly bus;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    onContractActivated(envelope: EventEnvelope<{
        start_date: string;
    }>): Promise<void>;
    onCheckOutCompleted(envelope: EventEnvelope<Record<string, unknown>>): Promise<void>;
}
