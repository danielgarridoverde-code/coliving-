"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ResidentProfilePage;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/residents/hooks");
function ResidentProfilePage() {
    const params = (0, navigation_1.useParams)();
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useResidentProfile)(params.id);
    if (isLoading) {
        return <query_states_1.DetailSkeleton />;
    }
    if (isError || !data) {
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    }
    const { resident, contracts, payment_obligations, penalties, tickets, renewal_processes } = data;
    const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Unnamed Resident';
    return (<div>
      <link_1.default href="/admin/residents" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <lucide_react_1.ArrowLeft className="h-3.5 w-3.5"/>
        Back to residents
      </link_1.default>

      <page_header_1.PageHeader title={name} description={resident.property_name ? `${resident.property_name}${resident.room_name ? ` · ${resident.room_name}` : ''}` : undefined}/>

      <card_1.Card className="mb-6">
        <card_1.CardContent className="flex flex-wrap items-center gap-4 p-4">
          <status_badge_1.StatusBadge status={resident.status}/>
          {resident.email && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Mail className="h-3.5 w-3.5"/>
              {resident.email}
            </div>)}
          {resident.phone && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Phone className="h-3.5 w-3.5"/>
              {resident.phone}
            </div>)}
          {resident.room_name && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Home className="h-3.5 w-3.5"/>
              {resident.room_name}
            </div>)}
          {resident.move_in_date && (<div className="text-sm text-muted-foreground">Move-in: {(0, utils_1.formatDate)(resident.move_in_date)}</div>)}
          {resident.move_out_date && (<div className="text-sm text-muted-foreground">Move-out: {(0, utils_1.formatDate)(resident.move_out_date)}</div>)}
        </card_1.CardContent>
      </card_1.Card>

      <tabs_1.Tabs defaultValue="contracts">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="contracts">Contracts</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="payments">Payments</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="penalties">Penalties</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="tickets">Tickets</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="renewals">Renewals</tabs_1.TabsTrigger>
        </tabs_1.TabsList>

        <tabs_1.TabsContent value="contracts">
          {contracts.length === 0 ? (<query_states_1.EmptyState title="No contracts" description="This resident has no contracts yet."/>) : (<div className="space-y-3">
              {contracts.map((c) => (<link_1.default key={c.id} href={`/admin/contracts/${c.id}`}>
                  <card_1.Card className="transition-colors hover:bg-accent/50">
                    <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <lucide_react_1.FileText className="h-4 w-4 shrink-0 text-muted-foreground"/>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{c.contract_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {(0, utils_1.formatDate)(c.start_date)} – {(0, utils_1.formatDate)(c.end_date)} · {(0, utils_1.formatMoney)(c.monthly_rent)}/mo
                          </p>
                        </div>
                      </div>
                      <status_badge_1.StatusBadge status={c.status}/>
                    </card_1.CardContent>
                  </card_1.Card>
                </link_1.default>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="payments">
          {payment_obligations.length === 0 ? (<query_states_1.EmptyState title="No payment obligations" description="Upcoming and past charges will appear here."/>) : (<div className="space-y-3">
              {payment_obligations.map((p) => (<card_1.Card key={p.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <lucide_react_1.Wallet className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div>
                        <p className="font-semibold">{(0, utils_1.formatMoney)(p.amount_due)}</p>
                        <p className="text-sm text-muted-foreground">Due {(0, utils_1.formatDate)(p.due_date)}</p>
                      </div>
                    </div>
                    <status_badge_1.StatusBadge status={p.status}/>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="penalties">
          {penalties.length === 0 ? (<query_states_1.EmptyState title="No penalties" description="Penalties applied to this resident will appear here."/>) : (<div className="space-y-3">
              {penalties.map((p) => (<card_1.Card key={p.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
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
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="tickets">
          {tickets.length === 0 ? (<query_states_1.EmptyState title="No tickets" description="Maintenance and support tickets will appear here."/>) : (<div className="space-y-3">
              {tickets.map((t) => (<card_1.Card key={t.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <lucide_react_1.Wrench className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{t.title ?? 'Untitled ticket'}</p>
                        <p className="text-sm text-muted-foreground">{(0, utils_1.formatDate)(t.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <status_badge_1.StatusBadge status={t.priority}/>
                      <status_badge_1.StatusBadge status={t.status}/>
                    </div>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="renewals">
          {renewal_processes.length === 0 ? (<query_states_1.EmptyState title="No renewal processes" description="Lease renewal activity will appear here."/>) : (<div className="space-y-3">
              {renewal_processes.map((r) => (<card_1.Card key={r.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <lucide_react_1.RefreshCw className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">Stage: {r.stage.replace(/_/g, ' ')}</p>
                        <p className="text-sm text-muted-foreground">
                          Updated {(0, utils_1.formatDate)(r.updated_at ?? r.created_at)}
                          {r.resident_response ? ` · Resident: ${r.resident_response}` : ''}
                          {r.admin_decision ? ` · Admin: ${r.admin_decision}` : ''}
                        </p>
                      </div>
                    </div>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>
      </tabs_1.Tabs>
    </div>);
}
//# sourceMappingURL=page.js.map