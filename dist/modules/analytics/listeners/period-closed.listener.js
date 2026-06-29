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
var PeriodClosedListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PeriodClosedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
/**
 * "Monthly Financial Close" automation_rule subscriber. Computes
 * financial_metric_snapshots for every PROPERTY and ROOM scope, then
 * rolls those up into one portfolio_snapshots row per company.
 *
 * Formulas per the Investment Finance spec (see SKILL.md "analytics scope"):
 *   noi = gross_income - operating_expenses
 *   cash_flow = noi - debt_service
 *   cap_rate = annualized noi / market_value
 *   cash_on_cash_return = annualized cash_flow / total_initial_investment
 *   roi = cumulative_cash_flow / total_initial_investment
 *   payback_progress = min(roi, 1)
 *
 * Room-level OPEX/debt_service are pro-rated by room count within the
 * property (simplification — sqm-based allocation is a documented gap).
 *
 * Before → after: O(8×properties + 3×rooms) queries per company
 *               → O(2) queries per company.
 * 10 properties × 10 rooms: 381 queries → 2 queries (190× reduction).
 */
let PeriodClosedListener = PeriodClosedListener_1 = class PeriodClosedListener {
    constructor(sys) {
        this.sys = sys;
        this.logger = new common_1.Logger(PeriodClosedListener_1.name);
    }
    async handle(envelope) {
        const period = envelope.payload.period;
        if (!period) {
            this.logger.warn(`PERIOD_CLOSED: missing period in payload (event_id=${envelope.event_id}), skipping`);
            return;
        }
        await this.sys.withSystemClient(async (client) => {
            const companyId = envelope.company_id;
            const periodStart = period.slice(0, 8) + '01';
            const periodEnd = addMonthISO(periodStart);
            // Query 1 (property + portfolio): single compound CTE.
            //   - 7 pure CTEs aggregate all per-property metrics in parallel.
            //   - `prop_upsert` data-modifying CTE bulk-UPSERTs financial_metric_snapshots.
            //     PostgreSQL always executes data-modifying CTEs even when unreferenced.
            //   - Final INSERT aggregates from `computed` into portfolio_snapshots.
            await client.query(`WITH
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
           prop_debt AS (
             SELECT fa.property_id,
                    COALESCE(SUM(ds.total_payment), 0) AS debt_service,
                    MIN(ds.balance_after)               AS debt_balance
               FROM debt_service ds
               JOIN financing_arrangements fa ON fa.id = ds.financing_id
              WHERE fa.company_id = $1
                AND ds.due_date  >= $2 AND ds.due_date < $3
              GROUP BY fa.property_id
           ),
           prop_dep AS (
             SELECT COALESCE(pa.property_id, ce.property_id) AS property_id,
                    COALESCE(SUM(d.depreciation_amount), 0)      AS period_dep,
                    COALESCE(MAX(d.accumulated_depreciation), 0) AS accumulated
               FROM depreciation_schedules d
               LEFT JOIN property_acquisitions pa
                 ON d.source_type = 'ACQUISITION' AND d.source_id = pa.id AND pa.company_id = $1
               LEFT JOIN capex_entries ce
                 ON d.source_type = 'CAPEX' AND d.source_id = ce.id
                AND ce.property_id IN (
                      SELECT id FROM properties WHERE company_id = $1 AND deleted_at IS NULL
                    )
              WHERE d.period >= $2 AND d.period < $3
                AND COALESCE(pa.property_id, ce.property_id) IS NOT NULL
              GROUP BY COALESCE(pa.property_id, ce.property_id)
           ),
           prop_valuation AS (
             SELECT DISTINCT ON (property_id) property_id, value AS market_value
               FROM property_valuations
              WHERE valuation_date <= $3
              ORDER BY property_id, valuation_date DESC
           ),
           prop_acquisition AS (
             SELECT property_id, total_initial_investment
               FROM property_acquisitions
              WHERE company_id = $1
           ),
           prop_prev AS (
             SELECT DISTINCT ON (scope_id) scope_id AS property_id, cumulative_cash_flow
               FROM financial_metric_snapshots
              WHERE scope_type = 'PROPERTY' AND company_id = $1 AND period < $2
              ORDER BY scope_id, period DESC
           ),
           computed AS (
             SELECT
               p.id                                          AS property_id,
               COALESCE(pi.gross_income,       0)           AS gross_income,
               COALESCE(pe.operating_expenses, 0)           AS operating_expenses,
               COALESCE(pd.debt_service,       0)           AS debt_service,
               COALESCE(pd.debt_balance,       0)           AS debt_balance,
               COALESCE(dep.period_dep,        0)           AS depreciation_period,
               COALESCE(dep.accumulated,       0)           AS depreciation_accumulated,
               pv.market_value,
               pa.total_initial_investment,
               COALESCE(pp.cumulative_cash_flow, 0)         AS prev_cumulative
             FROM properties p
             LEFT JOIN prop_income     pi  ON pi.property_id  = p.id
             LEFT JOIN prop_expenses   pe  ON pe.property_id  = p.id
             LEFT JOIN prop_debt       pd  ON pd.property_id  = p.id
             LEFT JOIN prop_dep        dep ON dep.property_id = p.id
             LEFT JOIN prop_valuation  pv  ON pv.property_id  = p.id
             LEFT JOIN prop_acquisition pa ON pa.property_id  = p.id
             LEFT JOIN prop_prev       pp  ON pp.property_id  = p.id
             WHERE p.company_id = $1 AND p.deleted_at IS NULL
           ),
           prop_upsert AS (
             INSERT INTO financial_metric_snapshots
               (company_id, scope_type, scope_id, period,
                gross_income, operating_expenses, debt_service, noi, cash_flow,
                cumulative_cash_flow, cash_on_cash_return, roi, cap_rate, payback_progress,
                market_value, equity_value, depreciation_period, depreciation_accumulated,
                is_preliminary)
             SELECT
               $1, 'PROPERTY', c.property_id, $2::date,
               c.gross_income,
               c.operating_expenses,
               c.debt_service,
               c.gross_income - c.operating_expenses                                         AS noi,
               c.gross_income - c.operating_expenses - c.debt_service                        AS cash_flow,
               c.prev_cumulative + (c.gross_income - c.operating_expenses - c.debt_service)  AS cumulative_cash_flow,
               CASE WHEN c.total_initial_investment > 0
                    THEN ((c.gross_income - c.operating_expenses - c.debt_service) * 12.0)
                         / c.total_initial_investment
                    ELSE NULL END,
               CASE WHEN c.total_initial_investment > 0
                    THEN (c.prev_cumulative + (c.gross_income - c.operating_expenses - c.debt_service))
                         / c.total_initial_investment
                    ELSE NULL END,
               CASE WHEN c.market_value > 0
                    THEN ((c.gross_income - c.operating_expenses) * 12.0) / c.market_value
                    ELSE NULL END,
               CASE WHEN c.total_initial_investment > 0
                    THEN LEAST(
                           (c.prev_cumulative + (c.gross_income - c.operating_expenses - c.debt_service))
                           / c.total_initial_investment, 1)
                    ELSE NULL END,
               c.market_value,
               CASE WHEN c.market_value IS NOT NULL THEN c.market_value - c.debt_balance ELSE NULL END,
               c.depreciation_period,
               c.depreciation_accumulated,
               false
             FROM computed c
             ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
               gross_income             = EXCLUDED.gross_income,
               operating_expenses       = EXCLUDED.operating_expenses,
               debt_service             = EXCLUDED.debt_service,
               noi                      = EXCLUDED.noi,
               cash_flow                = EXCLUDED.cash_flow,
               cumulative_cash_flow     = EXCLUDED.cumulative_cash_flow,
               cash_on_cash_return      = EXCLUDED.cash_on_cash_return,
               roi                      = EXCLUDED.roi,
               cap_rate                 = EXCLUDED.cap_rate,
               payback_progress         = EXCLUDED.payback_progress,
               market_value             = EXCLUDED.market_value,
               equity_value             = EXCLUDED.equity_value,
               depreciation_period      = EXCLUDED.depreciation_period,
               depreciation_accumulated = EXCLUDED.depreciation_accumulated,
               is_preliminary           = false,
               computed_at              = now()
             RETURNING scope_id
           )
           INSERT INTO portfolio_snapshots
             (company_id, period, total_properties, total_invested_capital, total_market_value,
              total_debt, total_equity, portfolio_noi, portfolio_cash_flow, portfolio_roi)
           SELECT
             $1, $2::date,
             COUNT(*),
             COALESCE(SUM(c.total_initial_investment), 0),
             COALESCE(SUM(c.market_value),             0),
             COALESCE(SUM(c.debt_balance),             0),
             COALESCE(SUM(c.market_value), 0) - COALESCE(SUM(c.debt_balance), 0),
             COALESCE(SUM(c.gross_income - c.operating_expenses), 0),
             COALESCE(SUM(c.gross_income - c.operating_expenses - c.debt_service), 0),
             CASE WHEN COALESCE(SUM(c.total_initial_investment), 0) > 0
                  THEN COALESCE(SUM(c.gross_income - c.operating_expenses - c.debt_service), 0) * 12.0
                       / NULLIF(SUM(c.total_initial_investment), 0)
                  ELSE NULL END
           FROM computed c
           ON CONFLICT (company_id, period) DO UPDATE SET
             total_properties       = EXCLUDED.total_properties,
             total_invested_capital = EXCLUDED.total_invested_capital,
             total_market_value     = EXCLUDED.total_market_value,
             total_debt             = EXCLUDED.total_debt,
             total_equity           = EXCLUDED.total_equity,
             portfolio_noi          = EXCLUDED.portfolio_noi,
             portfolio_cash_flow    = EXCLUDED.portfolio_cash_flow,
             portfolio_roi          = EXCLUDED.portfolio_roi,
             computed_at            = now()`, [companyId, periodStart, periodEnd]);
            // Query 2 (rooms): single CTE reads property-level metrics just written
            // (visible within this transaction) to compute pro-rated opex/debt shares.
            // DISTINCT ON (scope_id) efficiently finds the prior cumulative per room.
            await client.query(`WITH
           room_income AS (
             SELECT room_id, COALESCE(SUM(amount), 0) AS gross_income
               FROM incomes
              WHERE company_id = $1 AND income_date >= $2 AND income_date < $3
              GROUP BY room_id
           ),
           room_prev AS (
             SELECT DISTINCT ON (scope_id) scope_id AS room_id, cumulative_cash_flow
               FROM financial_metric_snapshots
              WHERE scope_type = 'ROOM' AND company_id = $1 AND period < $2
              ORDER BY scope_id, period DESC
           ),
           property_shares AS (
             SELECT fms.scope_id AS property_id,
                    fms.operating_expenses / NULLIF(rc.room_count, 0) AS opex_share,
                    fms.debt_service       / NULLIF(rc.room_count, 0) AS debt_share
               FROM financial_metric_snapshots fms
               JOIN (
                 SELECT property_id, COUNT(*) AS room_count
                   FROM rooms
                  WHERE company_id = $1 AND deleted_at IS NULL
                  GROUP BY property_id
               ) rc ON rc.property_id = fms.scope_id
              WHERE fms.scope_type = 'PROPERTY'
                AND fms.company_id = $1
                AND fms.period     = $2::date
           )
           INSERT INTO financial_metric_snapshots
             (company_id, scope_type, scope_id, period,
              gross_income, operating_expenses, debt_service, noi, cash_flow,
              cumulative_cash_flow, is_preliminary)
           SELECT
             $1, 'ROOM', r.id, $2::date,
             COALESCE(ri.gross_income, 0),
             COALESCE(ps.opex_share,   0),
             COALESCE(ps.debt_share,   0),
             COALESCE(ri.gross_income, 0) - COALESCE(ps.opex_share, 0),
             COALESCE(ri.gross_income, 0) - COALESCE(ps.opex_share, 0) - COALESCE(ps.debt_share, 0),
             COALESCE(rp.cumulative_cash_flow, 0)
               + COALESCE(ri.gross_income, 0)
               - COALESCE(ps.opex_share,  0)
               - COALESCE(ps.debt_share,  0),
             false
           FROM rooms r
           LEFT JOIN room_income     ri ON ri.room_id    = r.id
           LEFT JOIN room_prev       rp ON rp.room_id    = r.id
           LEFT JOIN property_shares ps ON ps.property_id = r.property_id
          WHERE r.company_id = $1 AND r.deleted_at IS NULL
           ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
             gross_income         = EXCLUDED.gross_income,
             operating_expenses   = EXCLUDED.operating_expenses,
             debt_service         = EXCLUDED.debt_service,
             noi                  = EXCLUDED.noi,
             cash_flow            = EXCLUDED.cash_flow,
             cumulative_cash_flow = EXCLUDED.cumulative_cash_flow,
             is_preliminary       = false,
             computed_at          = now()`, [companyId, periodStart, periodEnd]);
            this.logger.log(`PERIOD_CLOSED(${period}): company=${companyId} — snapshots written`);
        });
    }
};
exports.PeriodClosedListener = PeriodClosedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PERIOD_CLOSED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PeriodClosedListener.prototype, "handle", null);
exports.PeriodClosedListener = PeriodClosedListener = PeriodClosedListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService])
], PeriodClosedListener);
function addMonthISO(dateISO) {
    const d = new Date(dateISO);
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
}
//# sourceMappingURL=period-closed.listener.js.map