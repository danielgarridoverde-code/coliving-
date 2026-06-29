import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
interface CreateRuleDto {
    name: string;
    trigger_type: string;
    trigger_definition: unknown;
    action_sequence: unknown;
}
export declare class AutomationService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    createRule(dto: CreateRuleDto): Promise<any>;
    listRules(active?: boolean): Promise<any[]>;
    setRuleActive(id: string, active: boolean): Promise<any>;
    listWorkflowInstances(status?: string, relatedEntityId?: string): Promise<any[]>;
}
export {};
