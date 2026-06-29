import { Pool } from 'pg';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
interface RuleViolationPayload {
    rule_id?: string;
    description: string;
}
/**
 * RuleViolationDetected is published by tickets/visits anomaly detection
 * (e.g. repeated TRASH/KITCHEN_DIRTY tickets against the same resident).
 * Escalates level 1->2->3 based on the count of warnings in the last 90 days.
 */
export declare class RuleViolationDetectedListener {
    private readonly pool;
    private readonly bus;
    constructor(pool: Pool, bus: DomainEventBus);
    handle(envelope: EventEnvelope<RuleViolationPayload>): Promise<void>;
}
export {};
