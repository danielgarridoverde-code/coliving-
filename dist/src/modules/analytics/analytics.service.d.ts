import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
/**
 * Read-only reporting layer — serves directly from the snapshot tables
 * populated by PeriodClosedListener (now triggered by SchedulerService's
 * monthly cron, not a manual endpoint).
 */
export declare class AnalyticsService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    getPropertyReport(propertyId: string, from?: string, to?: string): Promise<any[]>;
    getRoomReport(roomId: string, from?: string, to?: string): Promise<any[]>;
    getPortfolioSnapshots(from?: string, to?: string): Promise<any[]>;
    getLatestPortfolioSnapshot(): Promise<any>;
}
