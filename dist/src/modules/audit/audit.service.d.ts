import { Pool } from 'pg';
import { EventEnvelope } from '../../common/events/domain-events';
/**
 * Single guaranteed subscriber for every domain event (DomainEventBus.publish
 * calls this before fan-out). Writes to the immutable, monthly-partitioned
 * audit_logs table. Uses the system_worker role (BYPASSRLS) since audit spans
 * the company_id of the event, not a request-bound tenant context.
 */
export declare class AuditService {
    private readonly pool;
    constructor(pool: Pool);
    recordFromEvent(envelope: EventEnvelope): Promise<void>;
    query(companyId: string, filters: {
        entityType?: string;
        entityId?: string;
        from?: string;
        to?: string;
    }): Promise<any[]>;
}
