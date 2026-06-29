import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
/**
 * Generates the amortization (debt_service) and straight-line
 * depreciation schedules referenced by financial_metric_snapshots
 * (debt_service, depreciation_period/accumulated).
 */
export declare class InvestmentListeners {
    private readonly sys;
    constructor(sys: SystemDatabaseService);
    /**
     * Standard mortgage amortization: monthly_payment is fixed (computed at
     * origination); split into principal/interest per period until balance
     * reaches zero.
     */
    onFinancingOriginated(envelope: EventEnvelope<{
        financing_id: string;
        principal_amount: number;
        interest_rate: number;
        term_months: number;
        start_date: string;
        monthly_payment: number;
    }>): Promise<void>;
    /** Straight-line depreciation over depreciation_life_months for CAPEX entries. */
    onCapexRecorded(envelope: EventEnvelope<{
        capex_id: string;
        amount: number;
        entry_date: string;
        depreciation_life_months: number;
    }>): Promise<void>;
    /** Standard 27.5yr (330mo) residential real-estate depreciation on the acquisition's total_initial_investment. */
    onPropertyAcquired(envelope: EventEnvelope<{
        acquisition_id: string;
        total_initial_investment: number;
    }>): Promise<void>;
    private generateStraightLineSchedule;
}
