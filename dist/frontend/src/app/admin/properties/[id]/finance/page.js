"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PropertyFinancePage;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const query_states_1 = require("@/components/data/query-states");
const metric_card_1 = require("@/components/finance/metric-card");
const insight_card_1 = require("@/components/finance/insight-card");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/properties/hooks");
const hooks_2 = require("@/features/finance/hooks");
const room_profitability_1 = require("./room-profitability");
const create_valuation_dialog_1 = require("./create-valuation-dialog");
const create_sale_scenario_dialog_1 = require("./create-sale-scenario-dialog");
function num(value) {
    if (value == null)
        return null;
    return typeof value === 'string' ? Number(value) : value;
}
function series(items, key) {
    return (items ?? []).map((s) => num(s[key]) ?? 0);
}
function ProfitabilitySection({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.usePropertyReport)(propertyId);
    const { data: forecasts } = (0, hooks_2.useForecasts)(propertyId);
    if (isLoading)
        return <query_states_1.ListSkeleton rows={3}/>;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    if (!data || data.length === 0) {
        return <query_states_1.EmptyState title="No financial snapshots yet" description="Profitability metrics are computed monthly once this property has income and expense activity."/>;
    }
    const sorted = [...data].sort((a, b) => a.period.localeCompare(b.period));
    const latest = sorted[sorted.length - 1];
    const forecastFor = (metric) => {
        const f = forecasts?.find((f) => f.metric === metric);
        return f ? `${(0, utils_1.formatMoney)(num(f.projected_value) ?? 0)} projected for ${f.period}` : null;
    };
    return (<div>
      <p className="mb-3 text-sm text-muted-foreground">Period: {latest.period} · Computed {(0, utils_1.formatDate)(latest.computed_at)}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <metric_card_1.MetricCard title="Gross Income" value={num(latest.gross_income)} history={series(sorted, 'gross_income')}/>
        <metric_card_1.MetricCard title="Operating Expenses" value={num(latest.operating_expenses)} history={series(sorted, 'operating_expenses')}/>
        <metric_card_1.MetricCard title="NOI" value={num(latest.noi)} history={series(sorted, 'noi')} forecast={forecastFor('noi')}/>
        <metric_card_1.MetricCard title="EBITDA" value={num(latest.ebitda)} history={series(sorted, 'ebitda')} forecast={forecastFor('ebitda')}/>
        <metric_card_1.MetricCard title="Cash Flow" value={num(latest.cash_flow)} history={series(sorted, 'cash_flow')} forecast={forecastFor('cash_flow')}/>
        <metric_card_1.MetricCard title="Cumulative Cash Flow" value={num(latest.cumulative_cash_flow)} history={series(sorted, 'cumulative_cash_flow')}/>
        <metric_card_1.MetricCard title="ROI" value={num(latest.roi)} format="percent" history={series(sorted, 'roi')} forecast={forecastFor('roi')}/>
        <metric_card_1.MetricCard title="Cash-on-Cash Return" value={num(latest.cash_on_cash_return)} format="percent" history={series(sorted, 'cash_on_cash_return')}/>
        <metric_card_1.MetricCard title="Cap Rate" value={num(latest.cap_rate)} format="percent" history={series(sorted, 'cap_rate')}/>
        <metric_card_1.MetricCard title="Equity Value (Equity Growth)" value={num(latest.equity_value)} history={series(sorted, 'equity_value')} forecast={forecastFor('equity_value')}/>
        <metric_card_1.MetricCard title="Market Value (Wealth Growth)" value={num(latest.market_value)} history={series(sorted, 'market_value')} forecast={forecastFor('market_value')}/>
        <metric_card_1.MetricCard title="Unrealized Gain / Loss" value={num(latest.unrealized_gain_loss)} history={series(sorted, 'unrealized_gain_loss')}/>
        <metric_card_1.MetricCard title="Debt Service" value={num(latest.debt_service)} history={series(sorted, 'debt_service')}/>
      </div>
    </div>);
}
function RoomProfitabilitySection({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useRooms)(propertyId);
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Room Profitability</h2>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No rooms" description="Add rooms to this property to see room-level profitability."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((room) => (<room_profitability_1.RoomProfitabilityRow key={room.id} room={room}/>))}
        </div>)}
    </div>);
}
function AcquisitionAndFinancingSection({ propertyId }) {
    const { data: acquisitions, isLoading: acqLoading } = (0, hooks_2.useAcquisitions)();
    const { data: financing, isLoading: finLoading, isError, error, refetch } = (0, hooks_2.useFinancing)(propertyId);
    const acquisition = acquisitions?.find((a) => a.property_id === propertyId);
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Acquisition &amp; Refinance Capacity</h2>
      {(acqLoading || finLoading) && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!acqLoading && !finLoading && !isError && (<div className="grid gap-4 sm:grid-cols-2">
          <card_1.Card>
            <card_1.CardContent className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <lucide_react_1.Landmark className="h-4 w-4"/>
                <span className="text-xs font-medium uppercase tracking-wide">Acquisition</span>
              </div>
              {acquisition ? (<>
                  <p className="text-sm">Acquired {(0, utils_1.formatDate)(acquisition.acquisition_date)}</p>
                  <p className="text-sm text-muted-foreground">Purchase price: {(0, utils_1.formatMoney)(num(acquisition.acquisition_price) ?? 0)}</p>
                  <p className="text-sm text-muted-foreground">Closing costs: {(0, utils_1.formatMoney)(num(acquisition.closing_costs) ?? 0)}</p>
                  <p className="text-sm text-muted-foreground">Renovation: {(0, utils_1.formatMoney)(num(acquisition.initial_renovation_cost) ?? 0)}</p>
                  <p className="font-semibold">Total invested: {(0, utils_1.formatMoney)(num(acquisition.total_initial_investment) ?? 0)}</p>
                </>) : (<p className="text-sm text-muted-foreground">No acquisition record on file for this property.</p>)}
            </card_1.CardContent>
          </card_1.Card>
          <card_1.Card>
            <card_1.CardContent className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <lucide_react_1.TrendingUp className="h-4 w-4"/>
                <span className="text-xs font-medium uppercase tracking-wide">Financing</span>
              </div>
              {financing && financing.length > 0 ? (financing.map((f) => (<div key={f.id} className="text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">
                      {f.type.replace(/_/g, ' ')} · {(0, utils_1.formatMoney)(num(f.principal_amount) ?? 0)}
                    </p>
                    <p>
                      {(num(f.interest_rate) ?? 0) * 100}% · {f.term_months} months · {(0, utils_1.formatMoney)(num(f.monthly_payment) ?? 0)}/mo
                    </p>
                    <p>Status: {f.status} · Started {(0, utils_1.formatDate)(f.start_date)}</p>
                  </div>))) : (<p className="text-sm text-muted-foreground">No active financing. Refinance capacity depends on current equity vs. market value above.</p>)}
            </card_1.CardContent>
          </card_1.Card>
        </div>)}
    </div>);
}
function ValuationSection({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.useValuations)(propertyId);
    return (<div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Property Valuation</h2>
        <create_valuation_dialog_1.CreateValuationDialog propertyId={propertyId}/>
      </div>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No valuations on file" description="Record an appraisal, AVM, or broker estimate to track value over time."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {[...data]
                .sort((a, b) => b.valuation_date.localeCompare(a.valuation_date))
                .map((v) => (<div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
                <span className="font-semibold">{(0, utils_1.formatMoney)(num(v.value) ?? 0)}</span>
                <span className="text-muted-foreground">
                  {v.source} · {(0, utils_1.formatDate)(v.valuation_date)}
                  {v.notes ? ` · ${v.notes}` : ''}
                </span>
              </div>))}
        </div>)}
    </div>);
}
function SaleScenariosSection({ propertyId, defaultPrice }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.useSaleScenarios)(propertyId);
    return (<div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Sale Scenarios</h2>
        <create_sale_scenario_dialog_1.CreateSaleScenarioDialog propertyId={propertyId} defaultPrice={defaultPrice}/>
      </div>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No sale scenarios yet" description="Run a what-if sale scenario to see estimated net proceeds and realized gain or loss."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...data]
                .sort((a, b) => b.scenario_date.localeCompare(a.scenario_date))
                .map((s) => {
                const gain = num(s.realized_gain_loss) ?? 0;
                return (<card_1.Card key={s.id}>
                  <card_1.CardContent className="space-y-1 p-4">
                    <p className="text-xs text-muted-foreground">{(0, utils_1.formatDate)(s.scenario_date)}</p>
                    <p className="font-semibold">Sale price: {(0, utils_1.formatMoney)(num(s.hypothetical_sale_price) ?? 0)}</p>
                    <p className="text-sm text-muted-foreground">Net proceeds: {(0, utils_1.formatMoney)(num(s.net_proceeds) ?? 0)}</p>
                    <p className={`text-sm font-medium ${gain >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {gain >= 0 ? 'Gain' : 'Loss'}: {(0, utils_1.formatMoney)(Math.abs(gain))}
                    </p>
                  </card_1.CardContent>
                </card_1.Card>);
            })}
        </div>)}
    </div>);
}
function PropertyInsightsSection({ propertyId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.useInsights)('OPEN');
    const setStatus = (0, hooks_2.useSetInsightStatus)();
    const propertyInsights = data?.filter((i) => i.scope_id === propertyId);
    if (isLoading)
        return <query_states_1.ListSkeleton rows={2}/>;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    if (!propertyInsights || propertyInsights.length === 0)
        return null;
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Insights for this Property</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {propertyInsights.map((insight) => (<insight_card_1.InsightCard key={insight.id} insight={insight} isMutating={setStatus.isPending} onAcknowledge={() => setStatus.mutate({ id: insight.id, status: 'ACKNOWLEDGED' })} onAct={() => setStatus.mutate({ id: insight.id, status: 'ACTED' })} onDismiss={() => setStatus.mutate({ id: insight.id, status: 'DISMISSED' })}/>))}
      </div>
    </div>);
}
function PropertyFinancePage() {
    const params = (0, navigation_1.useParams)();
    const { data: property, isLoading, isError, error, refetch } = (0, hooks_1.useProperty)(params.id);
    const { data: report } = (0, hooks_2.usePropertyReport)(params.id);
    if (isLoading)
        return <query_states_1.DetailSkeleton />;
    if (isError || !property)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    const latest = report && report.length > 0 ? [...report].sort((a, b) => a.period.localeCompare(b.period)).at(-1) : undefined;
    const latestMarketValue = latest ? num(latest.market_value) ?? undefined : undefined;
    return (<div className="space-y-8">
      <link_1.default href={`/admin/properties/${params.id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <lucide_react_1.ArrowLeft className="h-3.5 w-3.5"/>
        Back to property
      </link_1.default>

      <page_header_1.PageHeader title={`${property.name} — Financials`} description="Profitability, returns, valuation, and decision-ready insights for this property."/>

      <ProfitabilitySection propertyId={params.id}/>
      <RoomProfitabilitySection propertyId={params.id}/>
      <PropertyInsightsSection propertyId={params.id}/>
      <AcquisitionAndFinancingSection propertyId={params.id}/>
      <ValuationSection propertyId={params.id}/>
      <SaleScenariosSection propertyId={params.id} defaultPrice={latestMarketValue}/>
    </div>);
}
//# sourceMappingURL=page.js.map