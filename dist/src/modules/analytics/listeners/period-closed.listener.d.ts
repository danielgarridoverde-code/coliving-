import { Pool } from 'pg';
import { EventEnvelope } from '../../../common/events/domain-events';
interface PeriodClosedPayload {
    period: string;
}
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
export declare class PeriodClosedListener {
    private readonly pool;
    constructor(pool: Pool);
    handle(envelope: EventEnvelope<PeriodClosedPayload>): Promise<void>;
    private computeRoomSnapshots;
}
export {};
