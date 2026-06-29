"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NotificationsPage;
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const card_1 = require("@/components/ui/card");
const badge_1 = require("@/components/ui/badge");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const hooks_1 = require("@/features/notifications/hooks");
const utils_1 = require("@/lib/utils");
const STATUSES = ['ALL', 'PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED'];
function NotificationsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useNotifications)(statusFilter === 'ALL' ? undefined : statusFilter);
    const markRead = (0, hooks_1.useMarkNotificationRead)();
    return (<div>
      <page_header_1.PageHeader title="Notifications" description="In-app notifications for your account"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v)} className="mb-4">
        <tabs_1.TabsList>
          {STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No notifications" description="Notifications for your account will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((n) => (<card_1.Card key={n.id}>
              <card_1.CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <lucide_react_1.Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"/>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{n.title ?? 'Notification'}</p>
                      {n.priority && <status_badge_1.StatusBadge status={n.priority}/>}
                    </div>
                    {n.message && <p className="text-sm text-muted-foreground">{n.message}</p>}
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{(0, utils_1.formatDate)(n.created_at)}</span>
                      <badge_1.Badge variant="outline">{n.channel}</badge_1.Badge>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <status_badge_1.StatusBadge status={n.status}/>
                  {n.status !== 'READ' && (<button_1.Button size="sm" variant="outline" disabled={markRead.isPending} onClick={() => markRead.mutate(n.id)}>
                      Mark Read
                    </button_1.Button>)}
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map