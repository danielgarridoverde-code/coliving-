import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
interface SlotPayload {
    resource_id: string;
    slot_start: string;
    slot_end: string;
}
/**
 * "Premium Resource Reassignment" automation_rule: on PremiumSlotAvailable,
 * rank residents by equity_scores (lowest premium_count first, tiebreak by
 * cancellations/no_shows) excluding anyone already offered+expired for this
 * slot, and offer the top-ranked resident a 20-minute window. On
 * PremiumPriorityExpired, recurse to the next-ranked resident.
 */
export declare class PremiumReassignmentListener {
    private readonly sys;
    private readonly bus;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    onSlotAvailable(envelope: EventEnvelope<SlotPayload>): Promise<void>;
    onPriorityExpired(envelope: EventEnvelope<SlotPayload & {
        resident_id: string;
    }>): Promise<void>;
    private offerNext;
}
export {};
