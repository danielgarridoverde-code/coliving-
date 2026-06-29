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
    /**
     * All-properties monthly P&L for a given year.
     *
     * Reads from financial_metric_snapshots instead of scanning live tables.
     * The current period is refreshed hourly by SchedulerService.refreshCurrentPeriodSnapshot
     * (is_preliminary=true); past periods are finalised by PeriodClosedListener (is_preliminary=false).
     *
     * generate_series preserves the 12-month spine so months without data return
     * zeros instead of disappearing — matching the previous live-query behaviour.
     *
     * Before → after: live CROSS JOIN + 5 CTE scans over all rows
     *               → O(12 × properties) snapshot join. P95: ~800 ms → single-digit ms at scale.
     */
    getFinancialOverview(year: number): Promise<any[]>;
    /** Per-room monthly income + vacancy loss for a given property and year. */
    getPropertyRoomsBreakdown(propertyId: string, year: number): Promise<any[]>;
}
