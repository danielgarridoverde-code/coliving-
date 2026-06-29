"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RecommendationsPage;
const react_1 = require("react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const hooks_1 = require("@/features/finance/hooks");
const RECOMMENDATION_STATUSES = ['PENDING', 'APPLIED'];
function RecommendationsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useRecommendations)(statusFilter === 'ALL' ? undefined : statusFilter);
    const apply = (0, hooks_1.useApplyRecommendation)();
    return (<div>
      <page_header_1.PageHeader title="Recommendations" description="Actionable recommendations from the decision-intelligence engine"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {RECOMMENDATION_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No recommendations" description="Actionable recommendations from the decision-intelligence engine will appear here."/>)}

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
                {rec.status === 'PENDING' ? (<button_1.Button size="sm" disabled={apply.isPending} onClick={() => apply.mutate(rec.id)}>
                    Apply
                  </button_1.Button>) : (<status_badge_1.StatusBadge status={rec.status}/>)}
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map