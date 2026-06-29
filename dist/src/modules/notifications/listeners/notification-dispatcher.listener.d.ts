import { Pool } from 'pg';
import { EventEnvelope } from '../../../common/events/domain-events';
/**
 * Wildcard subscriber mirroring AuditService.recordFromEvent's '*' pattern.
 * Resolves a recipient (prospect/resident's user, or the acting user),
 * writes one `notifications` row per channel, and dispatches via the
 * channel adapter — marking SENT/FAILED accordingly.
 */
export declare class NotificationDispatcherListener {
    private readonly pool;
    private readonly adapters;
    constructor(pool: Pool);
    handle(envelope: EventEnvelope): Promise<void>;
    private resolveRecipient;
    private renderTemplate;
}
