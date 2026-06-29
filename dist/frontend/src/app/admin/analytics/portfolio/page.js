"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortfolioAnalyticsPage;
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const query_states_1 = require("@/components/data/query-states");
const metric_card_1 = require("@/components/finance/metric-card");
const insight_card_1 = require("@/components/finance/insight-card");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/finance/hooks");
function num(value) {
    if (value == null)
        return null;
    return typeof value === 'string' ? Number(value) : value;
}
function series(snapshots, key) {
    return (snapshots ?? []).map((s) => num(s[key]) ?? 0);
}
function PortfolioMetrics() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.usePortfolioSnapshots)();
    if (isLoading)
        return <query_states_1.ListSkeleton rows={3}/>;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    if (!data || data.length === 0) {
        return <query_states_1.EmptyState title="No portfolio snapshots yet" description="Portfolio metrics are computed monthly once properties have financial activity."/>;
    }
    const sorted = [...data].sort((a, b) => a.period.localeCompare(b.period));
    const latest = sorted[sorted.length - 1];
    return (<div>
      <p className="mb-3 text-sm text-muted-foreground">
        As of {(0, utils_1.formatDate)(latest.computed_at)} · {latest.total_properties} properties
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <metric_card_1.MetricCard title="Portfolio NOI" value={num(latest.portfolio_noi)} history={series(sorted, 'portfolio_noi')}/>
        <metric_card_1.MetricCard title="Portfolio Cash Flow" value={num(latest.portfolio_cash_flow)} history={series(sorted, 'portfolio_cash_flow')}/>
        <metric_card_1.MetricCard title="Portfolio ROI" value={num(latest.portfolio_roi)} format="percent" history={series(sorted, 'portfolio_roi')}/>
        <metric_card_1.MetricCard title="Total Equity (Equity Growth)" value={num(latest.total_equity)} history={series(sorted, 'total_equity')}/>
        <metric_card_1.MetricCard title="Total Market Value (Wealth Growth)" value={num(latest.total_market_value)} history={series(sorted, 'total_market_value')}/>
        <metric_card_1.MetricCard title="Total Debt" value={num(latest.total_debt)} history={series(sorted, 'total_debt')}/>
        <metric_card_1.MetricCard title="Total Invested Capital" value={num(latest.total_invested_capital)} history={series(sorted, 'total_invested_capital')}/>
      </div>
    </div>);
}
function InsightsSection() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useInsights)('OPEN');
    const setStatus = (0, hooks_1.useSetInsightStatus)();
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Insights — Root Causes & Forecasts</h2>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No open insights" description="Decision-intelligence insights about your portfolio will appear here as they're generated."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2">
          {data.map((insight) => (<insight_card_1.InsightCard key={insight.id} insight={insight} isMutating={setStatus.isPending} onAcknowledge={() => setStatus.mutate({ id: insight.id, status: 'ACKNOWLEDGED' })} onAct={() => setStatus.mutate({ id: insight.id, status: 'ACTED' })} onDismiss={() => setStatus.mutate({ id: insight.id, status: 'DISMISSED' })}/>))}
        </div>)}
    </div>);
}
function RecommendationsSection() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useRecommendations)('PENDING');
    const apply = (0, hooks_1.useApplyRecommendation)();
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Recommended Actions</h2>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No pending recommendations" description="Actionable recommendations from the decision-intelligence engine will appear here."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-3">
          {data.map((rec) => (<card_1.Card key={rec.id}>
              <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{rec.description}</p>
                  {rec.expected_impact && (<p className="text-sm text-muted-foreground">
                      Expected impact:{' '}
                      {typeof rec.expected_impact === 'string' ? rec.expected_impact : JSON.stringify(rec.expected_impact)}
                    </p>)}
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{rec.action_type.replace(/_/g, ' ')}</p>
                </div>
                <button_1.Button size="sm" disabled={apply.isPending} onClick={() => apply.mutate(rec.id)}>
                  Apply
                </button_1.Button>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
function ForecastsSection() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useForecasts)();
    return (<div>
      <h2 className="mb-3 text-lg font-semibold">Forecasts</h2>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No forecasts yet" description="Projected metric values will appear here once enough history is available."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((f) => (<card_1.Card key={f.id}>
              <card_1.CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <lucide_react_1.TrendingUp className="h-4 w-4"/>
                  <span className="text-xs font-medium uppercase tracking-wide">{f.metric.replace(/_/g, ' ')}</span>
                </div>
                <p className="mt-1 text-xl font-semibold">{num(f.projected_value)?.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">
                  Projected for {f.period} · via {f.projection_method.replace(/_/g, ' ')}
                </p>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
function PortfolioAnalyticsPage() {
    return (<div className="space-y-8">
      <page_header_1.PageHeader title="Portfolio Performance" description="A decision-making view of your portfolio: where the money is, where it's going, and what to do next." actions={<div className="flex gap-2">
            <button_1.Button variant="outline" size="sm" asChild>
              <link_1.default href="/admin/analytics/capacity">Acquisition &amp; Refi Capacity</link_1.default>
            </button_1.Button>
            <button_1.Button variant="outline" size="sm" asChild>
              <link_1.default href="/admin/properties">View Properties</link_1.default>
            </button_1.Button>
          </div>}/>

      <PortfolioMetrics />
      <InsightsSection />
      <RecommendationsSection />
      <ForecastsSection />
    </div>);
}
//# sourceMappingURL=page.js.map