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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnderwritingService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const underwriting_math_1 = require("./underwriting.math");
const DEFAULT_ASSUMPTIONS = {
    max_ltv: 0.75,
    min_dscr: 1.2,
    interest_rate: 0.065,
    loan_term_months: 360,
    cash_flow_reserve_months: 0,
};
let UnderwritingService = class UnderwritingService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    getAssumptions() {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM underwriting_assumptions WHERE company_id = $1`, [this.tenant.companyId]);
            if (rows[0])
                return rows[0];
            const { rows: inserted } = await client.query(`INSERT INTO underwriting_assumptions (company_id, max_ltv, min_dscr, interest_rate, loan_term_months, cash_flow_reserve_months)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING *`, [
                this.tenant.companyId,
                DEFAULT_ASSUMPTIONS.max_ltv,
                DEFAULT_ASSUMPTIONS.min_dscr,
                DEFAULT_ASSUMPTIONS.interest_rate,
                DEFAULT_ASSUMPTIONS.loan_term_months,
                DEFAULT_ASSUMPTIONS.cash_flow_reserve_months,
            ]);
            return inserted[0];
        });
    }
    updateAssumptions(dto) {
        return this.db.withTenantClient(async (client) => {
            await this.getAssumptions();
            const allowedKeys = [
                'max_ltv',
                'min_dscr',
                'interest_rate',
                'loan_term_months',
                'cash_flow_reserve_months',
            ];
            const fields = allowedKeys
                .filter((key) => dto[key] !== undefined)
                .map((key) => [key, dto[key]]);
            if (fields.length === 0) {
                const { rows } = await client.query(`SELECT * FROM underwriting_assumptions WHERE company_id = $1`, [this.tenant.companyId]);
                return rows[0];
            }
            const setClauses = fields.map(([key], i) => `${key} = $${i + 2}`);
            const values = fields.map(([, v]) => v);
            const { rows } = await client.query(`UPDATE underwriting_assumptions
            SET ${setClauses.join(', ')}, updated_at = now()
          WHERE company_id = $1
          RETURNING *`, [this.tenant.companyId, ...values]);
            return rows[0];
        });
    }
    async getCapacity() {
        const assumptions = await this.getAssumptions();
        const maxLtv = Number(assumptions.max_ltv);
        const minDscr = Number(assumptions.min_dscr);
        const interestRate = Number(assumptions.interest_rate);
        const loanTermMonths = Number(assumptions.loan_term_months);
        const cashFlowReserveMonths = Number(assumptions.cash_flow_reserve_months);
        const { properties, portfolio, totalProperties, monthlyOpex } = await this.db.withTenantReadClient(async (client) => {
            const { rows: propertyRows } = await client.query(`SELECT DISTINCT ON (s.scope_id)
                s.scope_id AS property_id, p.name AS property_name,
                s.market_value, s.noi, s.operating_expenses
           FROM financial_metric_snapshots s
           JOIN properties p ON p.id = s.scope_id
          WHERE s.scope_type = 'PROPERTY'
          ORDER BY s.scope_id, s.period DESC`);
            const { rows: debtRows } = await client.query(`SELECT property_id, COALESCE(SUM(principal_amount), 0) AS existing_debt
           FROM financing_arrangements
          WHERE status = 'ACTIVE'
          GROUP BY property_id`);
            const debtByProperty = new Map(debtRows.map((r) => [r.property_id, Number(r.existing_debt)]));
            const { rows: portfolioRows } = await client.query(`SELECT * FROM portfolio_snapshots ORDER BY period DESC LIMIT 1`);
            const { rows: countRows } = await client.query(`SELECT COUNT(*)::int AS count FROM properties WHERE deleted_at IS NULL`);
            const properties = propertyRows.map((r) => ({
                property_id: r.property_id,
                property_name: r.property_name,
                market_value: Number(r.market_value) || 0,
                monthly_noi: Number(r.noi) || 0,
                existing_debt: debtByProperty.get(r.property_id) ?? 0,
            }));
            const monthlyOpex = propertyRows.reduce((sum, r) => sum + (Number(r.operating_expenses) || 0), 0);
            return {
                properties,
                portfolio: portfolioRows[0] ?? null,
                totalProperties: Number(countRows[0]?.count ?? properties.length),
                monthlyOpex,
            };
        });
        // --- Per-property refinance capacity ---
        const perProperty = properties.map((prop) => {
            const annualNoi = prop.monthly_noi * 12;
            const maxLoanByLtv = prop.market_value * maxLtv;
            const maxAnnualDebtService = minDscr > 0 ? annualNoi / minDscr : 0;
            const maxLoanByDscr = (0, underwriting_math_1.principalFromPayment)(maxAnnualDebtService / 12, interestRate, loanTermMonths);
            const maxLoanAmount = Math.max(0, Math.min(maxLoanByLtv, maxLoanByDscr));
            const refinanceProceeds = Math.max(0, maxLoanAmount - prop.existing_debt);
            const impliedCapRate = prop.market_value > 0 ? annualNoi / prop.market_value : 0;
            const bindingConstraint = maxLoanByLtv <= maxLoanByDscr ? 'LTV' : 'DSCR';
            return {
                property_id: prop.property_id,
                property_name: prop.property_name,
                market_value: prop.market_value,
                annual_noi: annualNoi,
                existing_debt: prop.existing_debt,
                implied_cap_rate: impliedCapRate,
                max_loan_amount: maxLoanAmount,
                binding_constraint: bindingConstraint,
                refinance_proceeds: refinanceProceeds,
            };
        });
        const totalMarketValue = perProperty.reduce((s, p) => s + p.market_value, 0);
        const totalAnnualNoi = perProperty.reduce((s, p) => s + p.annual_noi, 0);
        const totalExistingDebt = perProperty.reduce((s, p) => s + p.existing_debt, 0);
        const totalMaxLoanAmount = perProperty.reduce((s, p) => s + p.max_loan_amount, 0);
        const availableEquityExtraction = perProperty.reduce((s, p) => s + p.refinance_proceeds, 0);
        const avgCapRate = totalMarketValue > 0 ? totalAnnualNoi / totalMarketValue : 0;
        const refinanceDebtServiceAddedAnnual = perProperty.reduce((s, p) => s + (0, underwriting_math_1.monthlyPayment)(p.refinance_proceeds, interestRate, loanTermMonths) * 12, 0);
        // --- Acquisition capacity ---
        const portfolioCashFlowMonthly = portfolio ? Number(portfolio.portfolio_cash_flow) || 0 : 0;
        const reserveAmount = cashFlowReserveMonths * monthlyOpex;
        const liquidityContribution = Math.max(0, portfolioCashFlowMonthly * 12 - reserveAmount);
        const acquisitionBudget = availableEquityExtraction + liquidityContribution;
        // Translate the portfolio's average cap rate into a DSCR-implied max LTV for new acquisitions,
        // then take the tighter of that and the configured max LTV.
        const annualPaymentFactor = (0, underwriting_math_1.paymentFactor)(interestRate, loanTermMonths) * 12;
        const ltvCapByDscr = annualPaymentFactor > 0 && minDscr > 0 ? avgCapRate / (minDscr * annualPaymentFactor) : maxLtv;
        const effectiveLtv = Math.max(0, Math.min(maxLtv, ltvCapByDscr));
        const avgPropertyValue = totalProperties > 0 ? totalMarketValue / totalProperties : 0;
        const downPaymentPerProperty = avgPropertyValue * (1 - effectiveLtv);
        const estimatedAcquirableProperties = downPaymentPerProperty > 0 ? Math.floor(acquisitionBudget / downPaymentPerProperty) : 0;
        const maxPurchasePrice = effectiveLtv < 1 ? acquisitionBudget / (1 - effectiveLtv) : null;
        // --- Impact on portfolio cash flow ---
        const acquisitionLoanAmount = avgPropertyValue * effectiveLtv;
        const acquisitionDebtServiceAnnual = estimatedAcquirableProperties * (0, underwriting_math_1.monthlyPayment)(acquisitionLoanAmount, interestRate, loanTermMonths) * 12;
        const acquisitionNoiAnnual = estimatedAcquirableProperties * avgPropertyValue * avgCapRate;
        const netAnnualCashFlowImpact = acquisitionNoiAnnual - acquisitionDebtServiceAnnual - refinanceDebtServiceAddedAnnual;
        const projectedMonthlyCashFlow = portfolioCashFlowMonthly + netAnnualCashFlowImpact / 12;
        return {
            assumptions: {
                max_ltv: maxLtv,
                min_dscr: minDscr,
                interest_rate: interestRate,
                loan_term_months: loanTermMonths,
                cash_flow_reserve_months: cashFlowReserveMonths,
            },
            portfolio: {
                as_of_period: portfolio?.period ?? null,
                total_properties: totalProperties,
                total_market_value: totalMarketValue,
                total_existing_debt: totalExistingDebt,
                total_annual_noi: totalAnnualNoi,
                avg_cap_rate: avgCapRate,
                current_monthly_cash_flow: portfolioCashFlowMonthly,
            },
            refinance: {
                max_total_refinance_amount: totalMaxLoanAmount,
                available_equity_extraction: availableEquityExtraction,
                added_annual_debt_service: refinanceDebtServiceAddedAnnual,
                per_property: perProperty,
            },
            acquisition: {
                liquidity_contribution: liquidityContribution,
                acquisition_budget: acquisitionBudget,
                effective_ltv: effectiveLtv,
                ltv_cap_by_dscr: ltvCapByDscr,
                avg_property_value: avgPropertyValue,
                down_payment_per_property: downPaymentPerProperty,
                max_purchase_price: maxPurchasePrice,
                estimated_acquirable_properties: estimatedAcquirableProperties,
            },
            portfolio_impact: {
                current_monthly_cash_flow: portfolioCashFlowMonthly,
                projected_monthly_cash_flow: projectedMonthlyCashFlow,
                net_annual_cash_flow_change: netAnnualCashFlowImpact,
                acquisition_debt_service_annual: acquisitionDebtServiceAnnual,
                acquisition_noi_annual: acquisitionNoiAnnual,
                refinance_debt_service_annual: refinanceDebtServiceAddedAnnual,
            },
        };
    }
};
exports.UnderwritingService = UnderwritingService;
exports.UnderwritingService = UnderwritingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], UnderwritingService);
//# sourceMappingURL=underwriting.service.js.map