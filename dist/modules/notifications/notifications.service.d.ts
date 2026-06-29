import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
export declare class NotificationsService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    list(status?: string): Promise<any[]>;
    markRead(id: string): Promise<any>;
    broadcast(dto: {
        title: string;
        message?: string;
        priority?: string;
        property_id?: string;
    }): Promise<{
        sent: number;
    }>;
    sendToUser(dto: {
        user_id: string;
        title: string;
        message?: string;
        priority?: string;
    }): Promise<any>;
}
