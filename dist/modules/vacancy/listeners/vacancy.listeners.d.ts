import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
interface NonRenewalPayload {
    effective_date?: string;
}
interface CheckOutPayload {
    damages_found: boolean;
}
/**
 * Event listeners run outside any HTTP request, so they use the raw pool
 * with `system_worker` (BYPASSRLS) rather than the request-scoped
 * DatabaseService/TenantContext — mirrors finance-ops's ContractActivatedListener.
 */
export declare class VacancyListeners {
    private readonly sys;
    private readonly bus;
    private readonly logger;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    onNonRenewalDeclared(envelope: EventEnvelope<NonRenewalPayload>): Promise<void>;
    /**
     * CheckOutCompleted -> VacancyAvailable. Resolves any existing FUTURE
     * vacancy for the room (or creates a new AVAILABLE one), sets room
     * status, then immediately kicks off candidate ranking.
     */
    onCheckOutCompleted(envelope: EventEnvelope<CheckOutPayload>): Promise<void>;
    /**
     * VacancyAvailable -> immediately rank & invite top 3 candidates
     * ("Vacancy Fill Pipeline" automation_rule, step 1-2). The "expand to
     * top 10 after 3 days if still vacant" step is left to the automation
     * engine's scheduled re-evaluation (workflow_instances), not here.
     */
    onVacancyAvailable(envelope: EventEnvelope<{
        vacancy_id: string;
    }>): Promise<void>;
}
export {};
