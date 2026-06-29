import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
export declare class ConfigDomainService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    list(scopeType?: string, scopeId?: string): Promise<any[]>;
    upsert(scopeType: string, scopeId: string | null, key: string, value: unknown): Promise<any>;
}
