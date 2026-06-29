import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
/**
 * RenewalWindowOpened is published by the automation engine ("Renewal
 * Pipeline" automation_rule, ~60 days before contract end_date). This
 * opens the renewal_processes row so the resident's response (via
 * LeasingService.respondToRenewal) has somewhere to land.
 */
export declare class RenewalWindowOpenedListener {
    private readonly sys;
    private readonly logger;
    constructor(sys: SystemDatabaseService);
    handle(envelope: EventEnvelope<Record<string, unknown>>): Promise<void>;
}
