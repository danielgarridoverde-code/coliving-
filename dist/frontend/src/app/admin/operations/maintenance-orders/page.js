"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MaintenanceOrdersPage;
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const hooks_1 = require("@/features/properties/hooks");
const hooks_2 = require("@/features/operations/hooks");
const STATUS_FILTERS = ['ALL', 'PENDING', 'COMPLETED'];
function formatCurrency(value) {
    if (value === null || value === undefined)
        return null;
    const num = typeof value === 'string' ? Number(value) : value;
    if (Number.isNaN(num))
        return null;
    return num.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}
function MaintenanceOrderCard({ order, propertyName }) {
    const completeOrder = (0, hooks_2.useCompleteMaintenanceOrder)();
    const cost = formatCurrency(order.cost);
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{(order.category ?? '').replace(/_/g, ' ') || 'Maintenance Order'}</p>
            <p className="truncate text-sm text-muted-foreground">
              {[propertyName, order.place_name].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          <status_badge_1.StatusBadge status={order.status}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Responsible</dt>
            <dd>{order.responsible ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Cost</dt>
            <dd>{cost ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Scheduled</dt>
            <dd>{order.scheduled_date ?? '—'}</dd>
          </div>
        </dl>
        {order.status === 'PENDING' && (<div className="pt-1">
            <button_1.Button size="sm" variant="outline" disabled={completeOrder.isPending} onClick={() => completeOrder.mutate(order.id)}>
              <lucide_react_1.Check className="mr-2 h-3.5 w-3.5"/>
              {completeOrder.isPending ? 'Completing…' : 'Mark Complete'}
            </button_1.Button>
          </div>)}
      </card_1.CardContent>
    </card_1.Card>);
}
function MaintenanceOrdersPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.useMaintenanceOrders)(statusFilter === 'ALL' ? undefined : statusFilter);
    const { data: properties } = (0, hooks_1.useProperties)();
    const propertyNames = new Map((properties ?? []).map((p) => [p.id, p.name]));
    return (<div>
      <page_header_1.PageHeader title="Maintenance Orders" description="Track work and costs scheduled against open tickets"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          {STATUS_FILTERS.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No maintenance orders" description="Create a maintenance order from a ticket to schedule work and track its cost."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((order) => (<MaintenanceOrderCard key={order.id} order={order} propertyName={propertyNames.get(order.property_id ?? '')}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map