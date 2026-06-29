"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = InsightsPage;
const react_1 = require("react");
const page_header_1 = require("@/components/layout/page-header");
const tabs_1 = require("@/components/ui/tabs");
const query_states_1 = require("@/components/data/query-states");
const insight_card_1 = require("@/components/finance/insight-card");
const hooks_1 = require("@/features/finance/hooks");
const INSIGHT_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'ACTED', 'DISMISSED'];
function InsightsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useInsights)(statusFilter === 'ALL' ? undefined : statusFilter);
    const setStatus = (0, hooks_1.useSetInsightStatus)();
    return (<div>
      <page_header_1.PageHeader title="Insights" description="Decision-intelligence findings about your portfolio — root causes, forecasts, and recommended actions"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {INSIGHT_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No insights" description="Decision-intelligence insights about your portfolio will appear here as they're generated."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2">
          {data.map((insight) => (<insight_card_1.InsightCard key={insight.id} insight={insight} isMutating={setStatus.isPending} onAcknowledge={() => setStatus.mutate({ id: insight.id, status: 'ACKNOWLEDGED' })} onAct={() => setStatus.mutate({ id: insight.id, status: 'ACTED' })} onDismiss={() => setStatus.mutate({ id: insight.id, status: 'DISMISSED' })}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map