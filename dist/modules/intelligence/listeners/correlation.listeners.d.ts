import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
/**
 * Concrete implementations of `correlation_rules` (D16). The full spec
 * describes a generic JSON `condition` evaluator over `causal_link_to`
 * tables; rather than `eval()`-ing arbitrary conditions (security risk)
 * this hardcodes the six rules from db/seeds/002_correlation_rules.sql.
 */
export declare class CorrelationListeners {
    private readonly sys;
    private readonly bus;
    private readonly logger;
    constructor(sys: SystemDatabaseService, bus: DomainEventBus);
    /**
     * "NOI Decline Diagnosis": NOI dropped >10% vs prior period.
     * "Payback Milestone Reached": cumulative_cash_flow >= total_initial_investment.
     */
    onPeriodClosed(envelope: EventEnvelope<{
        period: string;
    }>): Promise<void>;
    /** "Chronic Late Payment Pattern": resident overdue >=2 of last 3 obligations. */
    onObligationOverdue(envelope: EventEnvelope<{
        obligation_id: string;
    }>): Promise<void>;
    /** "Refinance / Acquisition Capacity": equity/market_value crosses an LTV threshold (default 0.5). */
    onValuationUpdated(envelope: EventEnvelope<{
        valuation_id: string;
        value: number;
    }>): Promise<void>;
    /** "Renewal Risk Early Warning": renewal window opened for a resident with >=1 prior level-2+ warning. */
    onRenewalWindowOpened(envelope: EventEnvelope<{
        contract_id: string;
        end_date: string;
    }>): Promise<void>;
    private insert;
}
