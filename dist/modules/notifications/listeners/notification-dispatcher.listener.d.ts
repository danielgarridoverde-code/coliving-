import { Pool } from 'pg';
import { EventEnvelope } from '../../../common/events/domain-events';
export declare class NotificationDispatcherListener {
    private readonly pool;
    private readonly logger;
    private readonly adapters;
    constructor(pool: Pool);
    private withNotifClient;
    handle(envelope: EventEnvelope): void;
    private dispatch;
    private resolveRecipient;
}
