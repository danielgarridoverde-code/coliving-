import { Pool } from 'pg';
import { DomainEventBus } from '../../common/events/event-bus.service';
/**
 * Replaces the manual `POST /automation/*` endpoints with cron-driven jobs.
 * All jobs use the raw pool + `system_worker` (BYPASSRLS) and operate
 * across all companies in a single pass — mirrors the per-tenant SQL that
 * previously lived in finance-ops/operations/analytics services.
 */
export declare class SchedulerService {
    private readonly pool;
    private readonly bus;
    private readonly logger;
    constructor(pool: Pool, bus: DomainEventBus);
    /** Daily 02:00 — was finance-ops `POST /automation/run-overdue-sweep`. */
    runOverdueSweep(): Promise<void>;
    /** Hourly — was operations `POST /automation/run-sla-sweep`. */
    runSlaSweep(): Promise<void>;
    /** Monthly, 1st at 03:00 — was analytics `POST /automation/close-period`. Closes the prior month for every company. */
    closePreviousPeriod(): Promise<void>;
    /** Daily 04:00 — "Renewal Pipeline": opens a renewal window ~60 days before contract end_date. */
    runRenewalPipeline(): Promise<void>;
}
