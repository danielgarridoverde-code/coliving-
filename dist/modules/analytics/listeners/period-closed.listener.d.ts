import { SystemDatabaseService } from '../../../common/database/system-database.service';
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
 *
 * Before → after: O(8×properties + 3×rooms) queries per company
 *               → O(2) queries per company.
 * 10 properties × 10 rooms: 381 queries → 2 queries (190× reduction).
 */
export declare class PeriodClosedListener {
    private readonly sys;
    private readonly logger;
    constructor(sys: SystemDatabaseService);
    handle(envelope: EventEnvelope<PeriodClosedPayload>): Promise<void>;
}
export {};
