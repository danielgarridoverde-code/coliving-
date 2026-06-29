import { SystemDatabaseService } from '../../common/database/system-database.service';
import { DomainEventBus } from '../../common/events/event-bus.service';
export declare class SchedulerService {
    private readonly sys;
    private readonly bus;
    private readonly logger;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    /**
     * Daily 02:00 — marks OVERDUE, applies $50/day mora (Section VI.B), and
     * after 5 consecutive overdue days issues a level-3 termination warning
     * (Section VII: "5 días consecutivos de mora → incumplimiento grave").
     *
     * Step 1 N+1 fix: single UPDATE FROM contracts returns all context in one
     * round-trip; single batch INSERT covers all new MORA penalties.
     * Step 3 N+1 fix: single INSERT … WHERE NOT EXISTS replaces the per-contract
     * SELECT + conditional INSERT loop.
     */
    runOverdueSweep(): Promise<void>;
    /** Hourly — was operations `POST /automation/run-sla-sweep`. */
    runSlaSweep(): Promise<void>;
    /**
     * Hourly — refreshes financial_metric_snapshots for the current period so
     * getFinancialOverview reads pre-computed data instead of scanning live tables.
     * Writes is_preliminary=true; PeriodClosedListener overwrites with false on close.
     * ON CONFLICT WHERE guard prevents overwriting a closed-period snapshot.
     */
    refreshCurrentPeriodSnapshot(): Promise<void>;
    /** Monthly, 1st at 03:00 — was analytics `POST /automation/close-period`. */
    closePreviousPeriod(): Promise<void>;
    /**
     * Daily 04:00 — opens renewal window 30 days before contract end_date.
     * Standard contract term is 3 months (Section VII); 30 days gives the
     * resident the required 15-day notice window plus 15 days of admin processing.
     */
    runRenewalPipeline(): Promise<void>;
    /**
     * Monthly, 1st at 06:00 — generates payment_obligation rows for every ACTIVE contract.
     * due_date = day 30 of the current month (payment window: days 28–30 per Section VI.A).
     * Idempotent: NOT EXISTS guard prevents duplicates on re-run.
     *
     * CTE fix: replaces 3×N correlated subqueries in RETURNING with a single JOIN,
     * eliminating O(3N) extra round-trips.
     */
    generateMonthlyObligations(): Promise<void>;
}
