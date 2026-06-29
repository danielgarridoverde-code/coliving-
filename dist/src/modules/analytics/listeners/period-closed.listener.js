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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PeriodClosedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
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
 */
let PeriodClosedListener = class PeriodClosedListener {
    constructor(pool) {
        this.pool = pool;
    }
    async handle(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const companyId = envelope.company_id;
            const period = envelope.payload.period;
            const periodStart = period.slice(0, 8) + '01';
            const periodEnd = addMonthISO(periodStart);
            const { rows: properties } = await client.query(`SELECT id FROM properties WHERE company_id=$1 AND deleted_at IS NULL`, [companyId]);
            let _portfolioGross = 0, _portfolioOpex = 0, _portfolioDebt = 0, portfolioNoi = 0, portfolioCashFlow = 0;
            let portfolioMarketValue = 0, portfolioInvestment = 0, portfolioDebtBalance = 0;
            for (const property of properties) {
                const propertyId = property.id;
                const { rows: incomeRows } = await client.query(`SELECT COALESCE(SUM(amount),0) AS total FROM incomes WHERE property_id=$1 AND income_date >= $2 AND income_date < $3`, [propertyId, periodStart, periodEnd]);
                const grossIncome = Number(incomeRows[0].total);
                const { rows: expenseRows } = await client.query(`SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE property_id=$1 AND expense_date >= $2 AND expense_date < $3`, [propertyId, periodStart, periodEnd]);
                const operatingExpenses = Number(expenseRows[0].total);
                const { rows: debtRows } = await client.query(`SELECT COALESCE(SUM(ds.total_payment),0) AS total, MIN(ds.balance_after) AS balance
             FROM debt_service ds JOIN financing_arrangements fa ON fa.id = ds.financing_id
            WHERE fa.property_id=$1 AND ds.due_date >= $2 AND ds.due_date < $3`, [propertyId, periodStart, periodEnd]);
                const debtService = Number(debtRows[0].total);
                const debtBalance = Number(debtRows[0].balance ?? 0);
                const { rows: depRows } = await client.query(`SELECT COALESCE(SUM(d.depreciation_amount),0) AS period_dep, COALESCE(MAX(d.accumulated_depreciation),0) AS accumulated
             FROM depreciation_schedules d
            WHERE d.period >= $2 AND d.period < $3
              AND (
                (d.source_type='ACQUISITION' AND d.source_id IN (SELECT id FROM property_acquisitions WHERE property_id=$1))
                OR (d.source_type='CAPEX' AND d.source_id IN (SELECT id FROM capex_entries WHERE property_id=$1))
              )`, [propertyId, periodStart, periodEnd]);
                const { rows: valuationRows } = await client.query(`SELECT value FROM property_valuations WHERE property_id=$1 AND valuation_date <= $2 ORDER BY valuation_date DESC LIMIT 1`, [propertyId, periodEnd]);
                const marketValue = valuationRows[0] ? Number(valuationRows[0].value) : null;
                const { rows: acqRows } = await client.query(`SELECT total_initial_investment FROM property_acquisitions WHERE property_id=$1`, [propertyId]);
                const totalInvestment = acqRows[0] ? Number(acqRows[0].total_initial_investment) : null;
                const { rows: prevRows } = await client.query(`SELECT cumulative_cash_flow FROM financial_metric_snapshots WHERE scope_type='PROPERTY' AND scope_id=$1 AND period < $2 ORDER BY period DESC LIMIT 1`, [propertyId, periodStart]);
                const prevCumulative = prevRows[0] ? Number(prevRows[0].cumulative_cash_flow) : 0;
                const noi = grossIncome - operatingExpenses;
                const cashFlow = noi - debtService;
                const cumulativeCashFlow = prevCumulative + cashFlow;
                const capRate = marketValue ? (noi * 12) / marketValue : null;
                const cashOnCashReturn = totalInvestment ? (cashFlow * 12) / totalInvestment : null;
                const roi = totalInvestment ? cumulativeCashFlow / totalInvestment : null;
                const paybackProgress = totalInvestment ? Math.min(cumulativeCashFlow / totalInvestment, 1) : null;
                const equityValue = marketValue !== null ? marketValue - debtBalance : null;
                await client.query(`INSERT INTO financial_metric_snapshots
             (company_id, scope_type, scope_id, period, gross_income, operating_expenses, debt_service, noi, cash_flow,
              cumulative_cash_flow, cash_on_cash_return, roi, cap_rate, payback_progress, market_value, equity_value,
              depreciation_period, depreciation_accumulated)
           VALUES ($1,'PROPERTY',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
           ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
             gross_income=EXCLUDED.gross_income, operating_expenses=EXCLUDED.operating_expenses,
             debt_service=EXCLUDED.debt_service, noi=EXCLUDED.noi, cash_flow=EXCLUDED.cash_flow,
             cumulative_cash_flow=EXCLUDED.cumulative_cash_flow, cash_on_cash_return=EXCLUDED.cash_on_cash_return,
             roi=EXCLUDED.roi, cap_rate=EXCLUDED.cap_rate, payback_progress=EXCLUDED.payback_progress,
             market_value=EXCLUDED.market_value, equity_value=EXCLUDED.equity_value,
             depreciation_period=EXCLUDED.depreciation_period, depreciation_accumulated=EXCLUDED.depreciation_accumulated,
             computed_at=now()`, [
                    companyId, propertyId, periodStart, grossIncome, operatingExpenses, debtService, noi, cashFlow,
                    cumulativeCashFlow, cashOnCashReturn, roi, capRate, paybackProgress, marketValue, equityValue,
                    Number(depRows[0].period_dep), Number(depRows[0].accumulated),
                ]);
                await this.computeRoomSnapshots(client, companyId, propertyId, periodStart, periodEnd, operatingExpenses, debtService);
                _portfolioGross += grossIncome;
                _portfolioOpex += operatingExpenses;
                _portfolioDebt += debtService;
                portfolioNoi += noi;
                portfolioCashFlow += cashFlow;
                if (marketValue !== null)
                    portfolioMarketValue += marketValue;
                if (totalInvestment !== null)
                    portfolioInvestment += totalInvestment;
                portfolioDebtBalance += debtBalance;
            }
            const portfolioRoi = portfolioInvestment ? portfolioCashFlow * 12 / portfolioInvestment : null;
            await client.query(`INSERT INTO portfolio_snapshots
           (company_id, period, total_properties, total_invested_capital, total_market_value, total_debt, total_equity,
            portfolio_noi, portfolio_cash_flow, portfolio_roi)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (company_id, period) DO UPDATE SET
           total_properties=EXCLUDED.total_properties, total_invested_capital=EXCLUDED.total_invested_capital,
           total_market_value=EXCLUDED.total_market_value, total_debt=EXCLUDED.total_debt, total_equity=EXCLUDED.total_equity,
           portfolio_noi=EXCLUDED.portfolio_noi, portfolio_cash_flow=EXCLUDED.portfolio_cash_flow, portfolio_roi=EXCLUDED.portfolio_roi,
           computed_at=now()`, [
                companyId, periodStart, properties.length, portfolioInvestment, portfolioMarketValue, portfolioDebtBalance,
                portfolioMarketValue - portfolioDebtBalance, portfolioNoi, portfolioCashFlow, portfolioRoi,
            ]);
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    async computeRoomSnapshots(client, companyId, propertyId, periodStart, periodEnd, propertyOpex, propertyDebtService) {
        const { rows: rooms } = await client.query(`SELECT id FROM rooms WHERE property_id=$1`, [propertyId]);
        if (rooms.length === 0)
            return;
        const opexShare = propertyOpex / rooms.length;
        const debtShare = propertyDebtService / rooms.length;
        for (const room of rooms) {
            const { rows: incomeRows } = await client.query(`SELECT COALESCE(SUM(amount),0) AS total FROM incomes WHERE room_id=$1 AND income_date >= $2 AND income_date < $3`, [room.id, periodStart, periodEnd]);
            const grossIncome = Number(incomeRows[0].total);
            const noi = grossIncome - opexShare;
            const cashFlow = noi - debtShare;
            const { rows: prevRows } = await client.query(`SELECT cumulative_cash_flow FROM financial_metric_snapshots WHERE scope_type='ROOM' AND scope_id=$1 AND period < $2 ORDER BY period DESC LIMIT 1`, [room.id, periodStart]);
            const cumulativeCashFlow = (prevRows[0] ? Number(prevRows[0].cumulative_cash_flow) : 0) + cashFlow;
            await client.query(`INSERT INTO financial_metric_snapshots
           (company_id, scope_type, scope_id, period, gross_income, operating_expenses, debt_service, noi, cash_flow, cumulative_cash_flow)
         VALUES ($1,'ROOM',$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
           gross_income=EXCLUDED.gross_income, operating_expenses=EXCLUDED.operating_expenses,
           debt_service=EXCLUDED.debt_service, noi=EXCLUDED.noi, cash_flow=EXCLUDED.cash_flow,
           cumulative_cash_flow=EXCLUDED.cumulative_cash_flow, computed_at=now()`, [companyId, room.id, periodStart, grossIncome, opexShare, debtShare, noi, cashFlow, cumulativeCashFlow]);
        }
    }
};
exports.PeriodClosedListener = PeriodClosedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PERIOD_CLOSED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PeriodClosedListener.prototype, "handle", null);
exports.PeriodClosedListener = PeriodClosedListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], PeriodClosedListener);
function addMonthISO(dateISO) {
    const d = new Date(dateISO);
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
}
//# sourceMappingURL=period-closed.listener.js.map