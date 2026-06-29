import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
export declare class ComplianceService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    createPenalty(dto: {
        contract_id: string;
        resident_id: string;
        type: string;
        amount: number;
        reason: string;
        evidence_file_id: string;
    }): Promise<any>;
    setPenaltyStatus(id: string, status: string): Promise<any>;
    /**
     * Escalation: level = count of warnings for this resident in the last
     * 90 days + 1, capped at 3. Publishes WarningIssued.
     */
    createWarning(residentId: string, ruleId: string | undefined, description: string): Promise<any>;
    listWarnings(residentId?: string): Promise<any[]>;
    listRules(): Promise<any[]>;
    createRule(dto: {
        type: string;
        description: string;
    }): Promise<any>;
}
