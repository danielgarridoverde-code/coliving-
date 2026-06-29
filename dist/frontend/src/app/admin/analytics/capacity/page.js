"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CapacityPage;
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const query_states_1 = require("@/components/data/query-states");
const metric_card_1 = require("@/components/finance/metric-card");
const hooks_1 = require("@/features/finance/hooks");
const assumptions_form_1 = require("./assumptions-form");
function formatMoney(value) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}
function formatPercent(value) {
    return `${(value * 100).toFixed(1)}%`;
}
function CapacityPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useCapacity)();
    return (<div className="space-y-8">
      <page_header_1.PageHeader title="Acquisition & Refinance Capacity" description="A configurable underwriting model that turns your portfolio's equity, cash flow, and debt into a concrete growth plan."/>

      <assumptions_form_1.AssumptionsForm />

      {isLoading && <query_states_1.ListSkeleton rows={3}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}

      {!isLoading && !isError && data && data.portfolio.total_properties === 0 && (<query_states_1.EmptyState title="No properties with financial data yet" description="Capacity is computed from each property's latest financial snapshot, market value, and active financing."/>)}

      {!isLoading && !isError && data && data.portfolio.total_properties > 0 && (<>
          <div>
            <h2 className="mb-3 text-lg font-semibold">Refinance Capacity</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <metric_card_1.MetricCard title="Available Equity Extraction" value={data.refinance.available_equity_extraction} cause={`Computed across ${data.portfolio.total_properties} properties at max LTV ${formatPercent(data.assumptions.max_ltv)} and min DSCR ${data.assumptions.min_dscr.toFixed(2)}x, net of existing debt of ${formatMoney(data.portfolio.total_existing_debt)}.`}/>
              <metric_card_1.MetricCard title="Max Total Refinance Amount" value={data.refinance.max_total_refinance_amount} cause="The maximum combined loan balance the portfolio could support under current LTV and DSCR limits."/>
              <metric_card_1.MetricCard title="Added Annual Debt Service (Refi)" value={data.refinance.added_annual_debt_service} recommendation={data.refinance.available_equity_extraction > 0
                ? `Extracting ${formatMoney(data.refinance.available_equity_extraction)} would add roughly ${formatMoney(data.refinance.added_annual_debt_service)}/yr in debt service at ${formatPercent(data.assumptions.interest_rate)} over ${data.assumptions.loan_term_months} months.`
                : 'No refinance proceeds available under current assumptions — properties are already near their LTV/DSCR limits.'}/>
            </div>

            {data.refinance.per_property.length > 0 && (<div className="mt-4 space-y-2">
                {data.refinance.per_property.map((p) => (<card_1.Card key={p.property_id}>
                    <card_1.CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                      <div className="flex items-center gap-2">
                        <lucide_react_1.Building2 className="h-4 w-4 text-muted-foreground"/>
                        <link_1.default href={`/admin/properties/${p.property_id}/finance`} className="font-medium hover:underline">
                          {p.property_name}
                        </link_1.default>
                      </div>
                      <div className="flex flex-wrap gap-4 text-muted-foreground">
                        <span>Market value: {formatMoney(p.market_value)}</span>
                        <span>Existing debt: {formatMoney(p.existing_debt)}</span>
                        <span>Max loan ({p.binding_constraint}-bound): {formatMoney(p.max_loan_amount)}</span>
                        <span className={p.refinance_proceeds > 0 ? 'font-medium text-success' : ''}>
                          Refi proceeds: {formatMoney(p.refinance_proceeds)}
                        </span>
                      </div>
                    </card_1.CardContent>
                  </card_1.Card>))}
              </div>)}
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold">Acquisition Capacity</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <metric_card_1.MetricCard title="Acquisition Budget" value={data.acquisition.acquisition_budget} cause={`${formatMoney(data.refinance.available_equity_extraction)} from refinance proceeds + ${formatMoney(data.acquisition.liquidity_contribution)} from retained portfolio cash flow (after a ${data.assumptions.cash_flow_reserve_months}-month operating reserve).`}/>
              <metric_card_1.MetricCard title="Max Purchase Price" value={data.acquisition.max_purchase_price} cause={`Assumes the full acquisition budget is used as a down payment at an effective LTV of ${formatPercent(data.acquisition.effective_ltv)} (the tighter of your max LTV and the DSCR-implied LTV of ${formatPercent(data.acquisition.ltv_cap_by_dscr)}, given a portfolio average cap rate of ${formatPercent(data.portfolio.avg_cap_rate)}).`}/>
              <metric_card_1.MetricCard title="Properties Acquirable" value={data.acquisition.estimated_acquirable_properties} format="number" cause={`Based on an average property value of ${formatMoney(data.acquisition.avg_property_value)} and a down payment of ${formatMoney(data.acquisition.down_payment_per_property)} per acquisition at ${formatPercent(data.acquisition.effective_ltv)} LTV.`} recommendation={data.acquisition.estimated_acquirable_properties > 0
                ? `At current assumptions, the portfolio could support ${data.acquisition.estimated_acquirable_properties} additional acquisition${data.acquisition.estimated_acquirable_properties === 1 ? '' : 's'} of average size without exceeding LTV or DSCR limits.`
                : 'Increase available equity (refinance), reduce the down-payment requirement, or grow portfolio cash flow before pursuing new acquisitions.'}/>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold">Impact on Portfolio Cash Flow</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <metric_card_1.MetricCard title="Current Monthly Cash Flow" value={data.portfolio_impact.current_monthly_cash_flow}/>
              <metric_card_1.MetricCard title="Projected Monthly Cash Flow" value={data.portfolio_impact.projected_monthly_cash_flow} recommendation={data.portfolio_impact.net_annual_cash_flow_change >= 0
                ? `Executing this plan is projected to add ${formatMoney(data.portfolio_impact.net_annual_cash_flow_change)}/yr in net cash flow (new NOI of ${formatMoney(data.portfolio_impact.acquisition_noi_annual)}/yr minus added debt service of ${formatMoney(data.portfolio_impact.acquisition_debt_service_annual + data.portfolio_impact.refinance_debt_service_annual)}/yr).`
                : `This plan would reduce annual cash flow by ${formatMoney(Math.abs(data.portfolio_impact.net_annual_cash_flow_change))} — added debt service exceeds the NOI generated by new acquisitions at the current average cap rate.`}/>
              <card_1.Card>
                <card_1.CardContent className="space-y-2 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    {data.portfolio_impact.net_annual_cash_flow_change >= 0 ? (<lucide_react_1.TrendingUp className="h-4 w-4 text-success"/>) : (<lucide_react_1.TrendingDown className="h-4 w-4 text-destructive"/>)}
                    <span className="text-xs font-medium uppercase tracking-wide">Net Annual Change</span>
                  </div>
                  <p className={`text-2xl font-semibold ${data.portfolio_impact.net_annual_cash_flow_change >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatMoney(data.portfolio_impact.net_annual_cash_flow_change)}
                  </p>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <lucide_react_1.Landmark className="h-3.5 w-3.5"/>
                      Acquisition NOI: {formatMoney(data.portfolio_impact.acquisition_noi_annual)}/yr
                    </p>
                    <p>Acquisition debt service: {formatMoney(data.portfolio_impact.acquisition_debt_service_annual)}/yr</p>
                    <p>Refinance debt service: {formatMoney(data.portfolio_impact.refinance_debt_service_annual)}/yr</p>
                  </div>
                </card_1.CardContent>
              </card_1.Card>
            </div>
          </div>
        </>)}
    </div>);
}
//# sourceMappingURL=page.js.map