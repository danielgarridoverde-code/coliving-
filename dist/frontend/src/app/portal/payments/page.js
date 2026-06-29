"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalPaymentsPage;
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/residents/hooks");
function PortalPaymentsPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useOwnProfile)();
    if (isLoading)
        return <query_states_1.DetailSkeleton />;
    if (isError || !data)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    const { contracts, payment_obligations, payments } = data;
    const contractNumbers = new Map(contracts.map((c) => [c.id, c.contract_number]));
    const obligations = [...payment_obligations].sort((a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime());
    const history = [...payments].sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime());
    return (<div>
      <page_header_1.PageHeader title="Payments" description="Your rent charges and payment history"/>

      <tabs_1.Tabs defaultValue="obligations">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="obligations">Charges</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="history">Payment History</tabs_1.TabsTrigger>
        </tabs_1.TabsList>

        <tabs_1.TabsContent value="obligations">
          {obligations.length === 0 ? (<query_states_1.EmptyState title="No charges" description="Rent and fee charges will appear here."/>) : (<div className="space-y-3">
              {obligations.map((o) => (<card_1.Card key={o.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <lucide_react_1.CreditCard className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="font-semibold">{(0, utils_1.formatMoney)(o.amount_due)}</p>
                        <p className="text-sm text-muted-foreground">
                          Due {(0, utils_1.formatDate)(o.due_date)}
                          {contractNumbers.get(o.contract_id) ? ` · ${contractNumbers.get(o.contract_id)}` : ''}
                        </p>
                      </div>
                    </div>
                    <status_badge_1.StatusBadge status={o.status}/>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="history">
          {history.length === 0 ? (<query_states_1.EmptyState title="No payments yet" description="Payments you've made will appear here."/>) : (<div className="space-y-3">
              {history.map((p) => (<card_1.Card key={p.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <lucide_react_1.Receipt className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="font-semibold">{(0, utils_1.formatMoney)(p.amount)}</p>
                        <p className="text-sm text-muted-foreground">
                          {(0, utils_1.formatDate)(p.payment_date)} · {p.method}
                          {contractNumbers.get(p.contract_id) ? ` · ${contractNumbers.get(p.contract_id)}` : ''}
                        </p>
                      </div>
                    </div>
                    <status_badge_1.StatusBadge status={p.status}/>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>
      </tabs_1.Tabs>
    </div>);
}
//# sourceMappingURL=page.js.map