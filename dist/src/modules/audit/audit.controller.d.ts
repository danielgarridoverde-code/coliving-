import { AuditService } from './audit.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
export declare class AuditController {
    private readonly audit;
    private readonly tenant;
    constructor(audit: AuditService, tenant: TenantContext);
    list(entityType?: string, entityId?: string, from?: string, to?: string): Promise<any[]>;
}
