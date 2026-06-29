"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalDashboardPage;
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/residents/hooks");
const OPEN_TICKET_STATUSES = ['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS'];
const PENDING_OBLIGATION_STATUSES = ['PENDING', 'PARTIAL', 'OVERDUE'];
function PortalDashboardPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useOwnProfile)();
    if (isLoading)
        return <query_states_1.DetailSkeleton />;
    if (isError || !data)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    const { resident, contracts, payment_obligations, tickets, penalties } = data;
    const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Resident';
    const activeContract = contracts.find((c) => c.status === 'ACTIVE') ?? contracts[0];
    const nextObligation = [...payment_obligations]
        .filter((o) => PENDING_OBLIGATION_STATUSES.includes(o.status))
        .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];
    const openTickets = tickets.filter((t) => OPEN_TICKET_STATUSES.includes(t.status));
    const recentPenalties = penalties.slice(0, 3);
    return (<div>
      <page_header_1.PageHeader title={`Welcome, ${name}`} description={resident.property_name
            ? `${resident.property_name}${resident.room_name ? ` · ${resident.room_name}` : ''}`
            : undefined}/>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <card_1.Card>
          <card_1.CardHeader>
            <card_1.CardTitle className="flex items-center gap-2">
              <lucide_react_1.Home className="h-4 w-4 text-muted-foreground"/>
              Your contract
            </card_1.CardTitle>
          </card_1.CardHeader>
          <card_1.CardContent>
            {activeContract ? (<div className="space-y-1">
                <p className="text-lg font-semibold">{(0, utils_1.formatMoney)(activeContract.monthly_rent)}/mo</p>
                <p className="text-sm text-muted-foreground">
                  {(0, utils_1.formatDate)(activeContract.start_date)} – {(0, utils_1.formatDate)(activeContract.end_date)}
                </p>
                <status_badge_1.StatusBadge status={activeContract.status}/>
              </div>) : (<p className="text-sm text-muted-foreground">No contract on file.</p>)}
          </card_1.CardContent>
        </card_1.Card>

        <card_1.Card>
          <card_1.CardHeader>
            <card_1.CardTitle className="flex items-center gap-2">
              <lucide_react_1.CreditCard className="h-4 w-4 text-muted-foreground"/>
              Next payment
            </card_1.CardTitle>
          </card_1.CardHeader>
          <card_1.CardContent>
            {nextObligation ? (<div className="space-y-1">
                <p className="text-lg font-semibold">{(0, utils_1.formatMoney)(nextObligation.amount_due)}</p>
                <p className="text-sm text-muted-foreground">Due {(0, utils_1.formatDate)(nextObligation.due_date)}</p>
                <status_badge_1.StatusBadge status={nextObligation.status}/>
              </div>) : (<p className="text-sm text-muted-foreground">Nothing due — you&apos;re all caught up.</p>)}
            <link_1.default href="/portal/payments" className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline">
              View payments <lucide_react_1.ArrowRight className="h-3.5 w-3.5"/>
            </link_1.default>
          </card_1.CardContent>
        </card_1.Card>

        <card_1.Card>
          <card_1.CardHeader>
            <card_1.CardTitle className="flex items-center gap-2">
              <lucide_react_1.Wrench className="h-4 w-4 text-muted-foreground"/>
              Open tickets
            </card_1.CardTitle>
          </card_1.CardHeader>
          <card_1.CardContent>
            <p className="text-lg font-semibold">{openTickets.length}</p>
            <p className="text-sm text-muted-foreground">
              {openTickets.length === 0 ? 'No open requests' : 'currently in progress'}
            </p>
            <link_1.default href="/portal/tickets" className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline">
              View tickets <lucide_react_1.ArrowRight className="h-3.5 w-3.5"/>
            </link_1.default>
          </card_1.CardContent>
        </card_1.Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">Recent penalties &amp; warnings</h2>
        {recentPenalties.length === 0 ? (<query_states_1.EmptyState title="Nothing to show" description="Penalties and warnings will appear here."/>) : (<div className="space-y-3">
            {recentPenalties.map((p) => (<card_1.Card key={p.id}>
                <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <lucide_react_1.AlertTriangle className="h-4 w-4 shrink-0 text-muted-foreground"/>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p.reason}</p>
                      <p className="text-sm text-muted-foreground">
                        {p.type} · {(0, utils_1.formatMoney)(p.amount)} · {(0, utils_1.formatDate)(p.created_at)}
                      </p>
                    </div>
                  </div>
                  <status_badge_1.StatusBadge status={p.status}/>
                </card_1.CardContent>
              </card_1.Card>))}
          </div>)}
      </div>
    </div>);
}
//# sourceMappingURL=page.js.map