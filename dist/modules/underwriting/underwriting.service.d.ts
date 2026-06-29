import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { UpdateUnderwritingAssumptionsDto } from './underwriting.dto';
export declare class UnderwritingService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    getAssumptions(): Promise<any>;
    updateAssumptions(dto: UpdateUnderwritingAssumptionsDto): Promise<any>;
    getCapacity(): Promise<{
        assumptions: {
            max_ltv: number;
            min_dscr: number;
            interest_rate: number;
            loan_term_months: number;
            cash_flow_reserve_months: number;
        };
        portfolio: {
            as_of_period: any;
            total_properties: number;
            total_market_value: number;
            total_existing_debt: number;
            total_annual_noi: number;
            avg_cap_rate: number;
            current_monthly_cash_flow: number;
        };
        refinance: {
            max_total_refinance_amount: number;
            available_equity_extraction: number;
            added_annual_debt_service: number;
            per_property: {
                property_id: string;
                property_name: string;
                market_value: number;
                annual_noi: number;
                existing_debt: number;
                implied_cap_rate: number;
                max_loan_amount: number;
                binding_constraint: string;
                refinance_proceeds: number;
            }[];
        };
        acquisition: {
            liquidity_contribution: number;
            acquisition_budget: number;
            effective_ltv: number;
            ltv_cap_by_dscr: number;
            avg_property_value: number;
            down_payment_per_property: number;
            max_purchase_price: number | null;
            estimated_acquirable_properties: number;
        };
        portfolio_impact: {
            current_monthly_cash_flow: number;
            projected_monthly_cash_flow: number;
            net_annual_cash_flow_change: number;
            acquisition_debt_service_annual: number;
            acquisition_noi_annual: number;
            refinance_debt_service_annual: number;
        };
    }>;
}
