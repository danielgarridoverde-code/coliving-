import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { NotifyService } from '../../common/notify/notify.service';
export declare class ComplianceService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    private readonly notify;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus, notify: NotifyService);
    private actor;
    private assertPermission;
    createPenalty(dto: {
        contract_id: string;
        resident_id: string;
        type: string;
        amount: number;
        reason: string;
        evidence_file_id: string;
    }): Promise<any>;
    setPenaltyStatus(id: string, status: string): Promise<any>;
    createWarning(residentId: string, ruleId: string | undefined, description: string): Promise<any>;
    listWarnings(residentId?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    createStrike(dto: {
        resident_id: string;
        contract_id?: string;
        reason: string;
        rule_id?: string;
    }): Promise<any>;
    listStrikes(residentId?: string, limit?: number, offset?: number): Promise<{
        data: any[];
        total: number;
    }>;
    strikeCountForResident(residentId: string): Promise<{
        count: number;
    }>;
    listRules(): Promise<any[]>;
    createRule(dto: {
        type: string;
        description: string;
    }): Promise<any>;
}
