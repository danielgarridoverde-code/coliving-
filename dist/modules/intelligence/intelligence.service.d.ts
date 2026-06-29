import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
export declare class IntelligenceService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    listInsights(status?: string): Promise<any[]>;
    setInsightStatus(id: string, status: 'ACKNOWLEDGED' | 'ACTED' | 'DISMISSED'): Promise<any>;
    listRecommendations(status?: string): Promise<any[]>;
    /**
     * Applying a recommendation either creates a follow-up `tasks` row for a
     * human (default) or, for the FILL_VACANCY action_type, re-emits
     * CandidateInvited handled by coliving-crm-vacancy.
     */
    applyRecommendation(id: string): Promise<{
        recommendation_id: string;
        task_id: any;
    }>;
    listForecasts(scopeId?: string, metric?: string): Promise<any[]>;
}
