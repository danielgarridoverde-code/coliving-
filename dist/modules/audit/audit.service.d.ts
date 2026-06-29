import { OnModuleDestroy } from '@nestjs/common';
import { SystemDatabaseService } from '../../common/database/system-database.service';
import { EventEnvelope } from '../../common/events/domain-events';
/**
 * Single guaranteed subscriber for every domain event (DomainEventBus.publish
 * calls this before fan-out). Writes to the immutable, monthly-partitioned
 * audit_logs table. Uses system_worker (BYPASSRLS) since audit spans the
 * company_id of the event, not a request-bound tenant context.
 *
 * audit_logs.category: 'OPERATIONAL' for resident/operations events visible to
 * ADMIN; 'FINANCIAL' for investment/analytics events visible to OWNER only.
 * audit_logs.resident_id: populated when context.resident_id is present so the
 * resident timeline endpoint can filter efficiently.
 */
export declare class AuditService implements OnModuleDestroy {
    private readonly sys;
    private readonly auditPool;
    constructor(sys: SystemDatabaseService);
    onModuleDestroy(): Promise<void>;
    private withAuditClient;
    recordFromEvent(envelope: EventEnvelope): Promise<void>;
    /** OWNER-only: full audit log query for a company. */
    query(companyId: string, filters: {
        entityType?: string;
        entityId?: string;
        from?: string;
        to?: string;
    }): Promise<any[]>;
    /**
     * Resident timeline — OPERATIONAL events for a specific resident.
     * callerIsOwner=true returns all categories (OWNER can see financial too).
     */
    queryTimeline(companyId: string, residentId: string, callerIsOwner: boolean): Promise<any[]>;
}
