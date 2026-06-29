"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var SchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const system_database_service_1 = require("../../common/database/system-database.service");
const domain_events_1 = require("../../common/events/domain-events");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const SYSTEM_ACTOR = { user_id: null, role: 'SYSTEM' };
const DEFAULT_SLA_HOURS = { CRITICAL: 1, HIGH: 4, MEDIUM: 24, LOW: 72 };
/** Daily mora charge per contract terms: $50/day after due date. */
const MORA_DAILY_USD = 50;
/** After 5 consecutive overdue days the contract may be terminated per Section VII. */
const MORA_TERMINATION_DAYS = 5;
/**
 * Hourly current-period snapshot refresh (migration 034).
 * Params: $1=company_id, $2=period_start (first day of month), $3=period_end (first day of next month).
 * Writes one row per active property with gross_income, operating_expenses, noi,
 * pending_income, and vacancy_loss computed as of this moment.
 * ON CONFLICT … WHERE is_preliminary=true prevents overwriting a closed-period
 * snapshot (is_preliminary=false) that PeriodClosedListener already finalised.
 */
const REFRESH_CURRENT_PERIOD_SQL = `
WITH
  prop_income AS (
    SELECT property_id, COALESCE(SUM(amount), 0) AS gross_income
      FROM incomes
     WHERE company_id = $1 AND income_date >= $2 AND income_date < $3
     GROUP BY property_id
  ),
  prop_expenses AS (
    SELECT property_id, COALESCE(SUM(amount), 0) AS operating_expenses
      FROM expenses
     WHERE company_id = $1 AND expense_date >= $2 AND expense_date < $3
     GROUP BY property_id
  ),
  prop_pending AS (
    SELECT c.property_id,
           COALESCE(SUM(po.amount_due - COALESCE(po.amount_paid, 0)), 0) AS pending_income
      FROM payment_obligations po
      JOIN contracts c ON c.id = po.contract_id
     WHERE po.company_id = $1
       AND po.status IN ('PENDING','PARTIAL','OVERDUE')
       AND po.due_date >= $2 AND po.due_date < $3
     GROUP BY c.property_id
  ),
  prop_vacancy AS (
    SELECT r.property_id, COALESCE(SUM(r.monthly_rent), 0) AS vacancy_loss
      FROM rooms r
     WHERE r.company_id = $1 AND r.deleted_at IS NULL
       AND NOT EXISTS (
             SELECT 1 FROM contracts c2
              WHERE c2.room_id = r.id
                AND c2.status IN ('ACTIVE','SIGNED')
                AND c2.start_date  < $3::date
                AND (c2.end_date IS NULL OR c2.end_date > $2::date)
           )
     GROUP BY r.property_id
  )
INSERT INTO financial_metric_snapshots
  (company_id, scope_type, scope_id, period,
   gross_income, operating_expenses, noi, pending_income, vacancy_loss, is_preliminary)
SELECT $1, 'PROPERTY', p.id, $2::date,
       COALESCE(pi.gross_income,    0),
       COALESCE(pe.operating_expenses, 0),
       COALESCE(pi.gross_income,    0) - COALESCE(pe.operating_expenses, 0),
       COALESCE(pp.pending_income,  0),
       COALESCE(pv.vacancy_loss,    0),
       true
  FROM properties p
  LEFT JOIN prop_income   pi ON pi.property_id = p.id
  LEFT JOIN prop_expenses pe ON pe.property_id = p.id
  LEFT JOIN prop_pending  pp ON pp.property_id = p.id
  LEFT JOIN prop_vacancy  pv ON pv.property_id = p.id
 WHERE p.company_id = $1 AND p.deleted_at IS NULL
ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
  gross_income       = EXCLUDED.gross_income,
  operating_expenses = EXCLUDED.operating_expenses,
  noi                = EXCLUDED.noi,
  pending_income     = EXCLUDED.pending_income,
  vacancy_loss       = EXCLUDED.vacancy_loss,
  is_preliminary     = true,
  computed_at        = now()
WHERE financial_metric_snapshots.is_preliminary = true
`;
let SchedulerService = SchedulerService_1 = class SchedulerService {
    constructor(sys, bus) {
        this.sys = sys;
        this.bus = bus;
        this.logger = new common_1.Logger(SchedulerService_1.name);
    }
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
    async runOverdueSweep() {
        try {
            const count = await this.sys.withSystemClient(async (client) => {
                // Step 1: Transition PENDING/PARTIAL → OVERDUE, joining contracts inline
                // so we get all context without N extra SELECTs.
                const { rows: overdue } = await client.query(`UPDATE payment_obligations po
              SET status = 'OVERDUE'
             FROM contracts c
            WHERE po.contract_id = c.id
              AND po.status IN ('PENDING','PARTIAL')
              AND po.due_date < CURRENT_DATE
            RETURNING po.id, po.amount_due, po.due_date,
                      c.id AS contract_id, c.company_id,
                      c.room_id, c.resident_id, c.property_id`);
                if (overdue.length > 0) {
                    // Publish overdue events (in-process EventEmitter — no DB cost).
                    for (const row of overdue) {
                        await this.bus.publish(domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE, row.company_id, SYSTEM_ACTOR, { contract_id: row.contract_id, room_id: row.room_id, resident_id: row.resident_id, property_id: row.property_id }, { obligation_id: row.id, due_date: row.due_date, amount_due: row.amount_due });
                    }
                    // Build lookup map — used to enrich PENALTY_CREATED event payloads
                    // without touching the DB again.
                    const contractCtx = new Map(overdue.map(r => [r.contract_id, r]));
                    // Single batch INSERT: one MORA penalty per newly-overdue obligation.
                    // The correlated subquery for responsible_user_id is cheap — Postgres
                    // caches the result per distinct company_id across the entire batch.
                    const { rows: penaltyRows } = await client.query(`INSERT INTO penalties
               (company_id, contract_id, resident_id, type, amount, reason, responsible_user_id, status)
             SELECT po.company_id, po.contract_id, c.resident_id,
                    'MORA', $1, 'Mora por pago tardío — día 1',
                    (SELECT u.id FROM users u
                      WHERE u.company_id = po.company_id AND u.role = 'ADMIN'
                      ORDER BY u.created_at LIMIT 1),
                    'PENDING'
               FROM payment_obligations po
               JOIN contracts c ON c.id = po.contract_id
              WHERE po.id = ANY($2::uuid[])
             RETURNING id, company_id, contract_id`, [MORA_DAILY_USD, overdue.map(r => r.id)]);
                    for (const pen of penaltyRows) {
                        const ctx = contractCtx.get(pen.contract_id);
                        await this.bus.publish(domain_events_1.DomainEvent.PENALTY_CREATED, pen.company_id, SYSTEM_ACTOR, { contract_id: pen.contract_id, room_id: ctx?.room_id, resident_id: ctx?.resident_id, property_id: ctx?.property_id }, { penalty_id: pen.id, type: 'MORA' });
                    }
                }
                // Step 2: For obligations already OVERDUE before today, add $50 to their
                // PENDING MORA penalty. Already a single UPDATE — unchanged.
                const { rows: incremented } = await client.query(`UPDATE penalties p
              SET amount  = p.amount + $1,
                  reason  = 'Mora por pago tardío — día ' || (CURRENT_DATE - po.due_date::date)
             FROM payment_obligations po
            WHERE p.contract_id = po.contract_id
              AND p.type        = 'MORA'
              AND p.status      = 'PENDING'
              AND po.status     = 'OVERDUE'
              AND p.created_at::date < CURRENT_DATE
           RETURNING p.id, p.amount, p.company_id, p.contract_id, p.resident_id,
                     (CURRENT_DATE - po.due_date::date) AS days_overdue`, [MORA_DAILY_USD]);
                // Step 3: Batch-insert level-3 termination warnings for any contract that
                // reached MORA_TERMINATION_DAYS. Deduplicate by contract_id (a contract can
                // appear multiple times in `incremented` if it has multiple penalties).
                // NOT EXISTS guard makes this idempotent on re-run.
                const terminationMap = new Map();
                for (const row of incremented) {
                    if (Number(row.days_overdue) < MORA_TERMINATION_DAYS)
                        continue;
                    const prev = terminationMap.get(row.contract_id);
                    if (!prev || Number(row.days_overdue) > Number(prev.days_overdue)) {
                        terminationMap.set(row.contract_id, row);
                    }
                }
                if (terminationMap.size > 0) {
                    const candidates = [...terminationMap.values()];
                    const { rows: newWarnings } = await client.query(`INSERT INTO warnings (company_id, contract_id, resident_id, description, level, status)
             SELECT x.company_id::uuid, x.contract_id::uuid, x.resident_id::uuid,
                    '5 días de mora consecutivos — posible terminación inmediata del contrato (Sección VII)',
                    3, 'ACTIVE'
               FROM unnest($1::text[], $2::text[], $3::text[])
                      AS x(company_id, contract_id, resident_id)
              WHERE NOT EXISTS (
                      SELECT 1 FROM warnings w
                       WHERE w.contract_id = x.contract_id::uuid
                         AND w.status      = 'ACTIVE'
                         AND w.description LIKE '%5 días de mora%'
                    )
             RETURNING contract_id::text AS contract_id`, [
                        candidates.map(r => r.company_id),
                        candidates.map(r => r.contract_id),
                        candidates.map(r => r.resident_id),
                    ]);
                    for (const w of newWarnings) {
                        const c = terminationMap.get(w.contract_id);
                        this.logger.warn(`Termination warning issued for contract ${w.contract_id} (${c?.days_overdue} days overdue)`);
                    }
                }
                return overdue.length;
            });
            this.logger.log(`runOverdueSweep: ${count} new OVERDUE obligations`);
        }
        catch (err) {
            this.logger.error('runOverdueSweep failed', err);
        }
    }
    /** Hourly — was operations `POST /automation/run-sla-sweep`. */
    async runSlaSweep() {
        try {
            const breached = await this.sys.withSystemClient(async (client) => {
                // Single UPDATE replaces the previous O(N) SELECT + N individual UPDATEs.
                // RETURNING delivers the affected rows so we can still publish per-ticket events.
                const { rows } = await client.query(`UPDATE tickets
              SET priority = CASE priority
                WHEN 'LOW'    THEN 'MEDIUM'
                WHEN 'MEDIUM' THEN 'HIGH'
                WHEN 'HIGH'   THEN 'CRITICAL'
                ELSE priority
              END
            WHERE status NOT IN ('RESOLVED', 'CLOSED')
              AND (
                (priority = 'CRITICAL' AND created_at < NOW() - INTERVAL '1 hour')
                OR (priority = 'HIGH'     AND created_at < NOW() - INTERVAL '4 hours')
                OR (priority = 'MEDIUM'   AND created_at < NOW() - INTERVAL '24 hours')
                OR (priority = 'LOW'      AND created_at < NOW() - INTERVAL '72 hours')
              )
            RETURNING id, company_id, property_id, room_id, resident_id, priority AS new_priority`);
                for (const ticket of rows) {
                    await this.bus.publish(domain_events_1.DomainEvent.TICKET_SLA_BREACHED, ticket.company_id, SYSTEM_ACTOR, { property_id: ticket.property_id, room_id: ticket.room_id ?? undefined, resident_id: ticket.resident_id ?? undefined }, { ticket_id: ticket.id, new_priority: ticket.priority });
                }
                return rows.length;
            });
            this.logger.log(`runSlaSweep: ${breached} tickets escalated`);
        }
        catch (err) {
            this.logger.error('runSlaSweep failed', err);
        }
    }
    /**
     * Hourly — refreshes financial_metric_snapshots for the current period so
     * getFinancialOverview reads pre-computed data instead of scanning live tables.
     * Writes is_preliminary=true; PeriodClosedListener overwrites with false on close.
     * ON CONFLICT WHERE guard prevents overwriting a closed-period snapshot.
     */
    async refreshCurrentPeriodSnapshot() {
        const periodStart = currentMonthFirstDay();
        const periodEnd = nextMonthFirstDay();
        try {
            await this.sys.withSystemClient(async (client) => {
                const { rows: companies } = await client.query(`SELECT id FROM companies WHERE deleted_at IS NULL`);
                for (const company of companies) {
                    await client.query(REFRESH_CURRENT_PERIOD_SQL, [company.id, periodStart, periodEnd]);
                }
            });
            this.logger.log(`refreshCurrentPeriodSnapshot(${periodStart}): done`);
        }
        catch (err) {
            this.logger.error('refreshCurrentPeriodSnapshot failed', err);
        }
    }
    /** Monthly, 1st at 03:00 — was analytics `POST /automation/close-period`. */
    async closePreviousPeriod() {
        const period = previousMonthFirstDay();
        try {
            const companies = await this.sys.withSystemClient(async (client) => {
                const { rows } = await client.query(`SELECT id FROM companies WHERE deleted_at IS NULL`);
                return rows;
            });
            for (const company of companies) {
                await this.bus.publish(domain_events_1.DomainEvent.PERIOD_CLOSED, company.id, SYSTEM_ACTOR, {}, { period });
            }
            this.logger.log(`closePreviousPeriod: published PERIOD_CLOSED(${period}) for ${companies.length} companies`);
        }
        catch (err) {
            this.logger.error('closePreviousPeriod failed', err);
        }
    }
    /**
     * Daily 04:00 — opens renewal window 30 days before contract end_date.
     * Standard contract term is 3 months (Section VII); 30 days gives the
     * resident the required 15-day notice window plus 15 days of admin processing.
     */
    async runRenewalPipeline() {
        try {
            const count = await this.sys.withSystemClient(async (client) => {
                const { rows: contracts } = await client.query(`SELECT c.* FROM contracts c
            WHERE c.status='ACTIVE'
              AND c.end_date <= CURRENT_DATE + INTERVAL '30 days'
              AND NOT EXISTS (SELECT 1 FROM renewal_processes rp WHERE rp.contract_id = c.id)`);
                for (const contract of contracts) {
                    await this.bus.publish(domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED, contract.company_id, SYSTEM_ACTOR, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { contract_id: contract.id, end_date: contract.end_date });
                }
                return contracts.length;
            });
            this.logger.log(`runRenewalPipeline: opened renewal window for ${count} contracts`);
        }
        catch (err) {
            this.logger.error('runRenewalPipeline failed', err);
        }
    }
    /**
     * Monthly, 1st at 06:00 — generates payment_obligation rows for every ACTIVE contract.
     * due_date = day 30 of the current month (payment window: days 28–30 per Section VI.A).
     * Idempotent: NOT EXISTS guard prevents duplicates on re-run.
     *
     * CTE fix: replaces 3×N correlated subqueries in RETURNING with a single JOIN,
     * eliminating O(3N) extra round-trips.
     */
    async generateMonthlyObligations() {
        const dueDate = currentMonthDueDate();
        try {
            const created = await this.sys.withSystemClient(async (client) => {
                const { rows: inserted } = await client.query(`WITH inserted AS (
             INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due)
             SELECT c.company_id, c.id, $1::date, c.monthly_rent
               FROM contracts c
              WHERE c.status = 'ACTIVE'
                AND NOT EXISTS (
                      SELECT 1 FROM payment_obligations po
                       WHERE po.contract_id = c.id
                         AND date_trunc('month', po.due_date) = date_trunc('month', $1::date)
                    )
             RETURNING id, company_id, contract_id, amount_due
           )
           SELECT i.id, i.company_id, i.contract_id, i.amount_due,
                  c.resident_id, c.room_id, c.property_id
             FROM inserted i
             JOIN contracts c ON c.id = i.contract_id`, [dueDate]);
                for (const row of inserted) {
                    await this.bus.publish(domain_events_1.DomainEvent.PAYMENT_OBLIGATION_CREATED, row.company_id, SYSTEM_ACTOR, {
                        contract_id: row.contract_id,
                        room_id: row.room_id,
                        resident_id: row.resident_id,
                        property_id: row.property_id,
                    }, { obligation_id: row.id, due_date: dueDate, amount_due: row.amount_due });
                }
                return inserted.length;
            });
            this.logger.log(`generateMonthlyObligations(${dueDate}): created ${created} obligations`);
        }
        catch (err) {
            this.logger.error('generateMonthlyObligations failed', err);
        }
    }
};
exports.SchedulerService = SchedulerService;
__decorate([
    (0, schedule_1.Cron)('0 2 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runOverdueSweep", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runSlaSweep", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "refreshCurrentPeriodSnapshot", null);
__decorate([
    (0, schedule_1.Cron)('0 3 1 * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "closePreviousPeriod", null);
__decorate([
    (0, schedule_1.Cron)('0 4 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runRenewalPipeline", null);
__decorate([
    (0, schedule_1.Cron)('0 6 1 * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "generateMonthlyObligations", null);
exports.SchedulerService = SchedulerService = SchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService,
        event_bus_service_1.DomainEventBus])
], SchedulerService);
/**
 * Payment due date = day 30 of the current month (or last day of month for
 * months shorter than 30 days). Payment window is days 28–30 per Section VI.A.
 */
function currentMonthDueDate() {
    const now = new Date();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const day = Math.min(30, lastDayOfMonth);
    return new Date(now.getFullYear(), now.getMonth(), day).toISOString().slice(0, 10);
}
function previousMonthFirstDay() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10);
}
function currentMonthFirstDay() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}
function nextMonthFirstDay() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10);
}
//# sourceMappingURL=scheduler.service.js.map