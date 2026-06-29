import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
export declare class NotificationsService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    list(status?: string): Promise<any[]>;
    markRead(id: string): Promise<any>;
}
