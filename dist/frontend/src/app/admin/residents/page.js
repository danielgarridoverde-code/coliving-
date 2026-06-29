"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ResidentsPage;
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const select_1 = require("@/components/ui/select");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const hooks_1 = require("@/features/residents/hooks");
const STATUS_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'PAST', label: 'Past' },
];
function ResidentsPage() {
    const [status, setStatus] = (0, react_1.useState)('all');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useResidents)(status === 'all' ? undefined : status);
    return (<div>
      <page_header_1.PageHeader title="Residents" description="Everyone currently or previously housed across your properties."/>

      <div className="mb-4 flex justify-end">
        <select_1.Select value={status} onValueChange={setStatus}>
          <select_1.SelectTrigger className="w-48">
            <select_1.SelectValue />
          </select_1.SelectTrigger>
          <select_1.SelectContent>
            {STATUS_OPTIONS.map((opt) => (<select_1.SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </select_1.SelectItem>))}
          </select_1.SelectContent>
        </select_1.Select>
      </div>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No residents found" description="Residents will appear here once they are assigned to a room."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((resident) => {
                const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Unnamed Resident';
                return (<link_1.default key={resident.id} href={`/admin/residents/${resident.id}`}>
                <card_1.Card className="h-full transition-colors hover:bg-accent/50">
                  <card_1.CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold">{name}</p>
                      <status_badge_1.StatusBadge status={resident.status}/>
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                      {resident.property_name && (<div className="flex items-center gap-1.5">
                          <lucide_react_1.Home className="h-3.5 w-3.5 shrink-0"/>
                          <span className="truncate">
                            {resident.property_name}
                            {resident.room_name ? ` · ${resident.room_name}` : ''}
                          </span>
                        </div>)}
                      {resident.email && (<div className="flex items-center gap-1.5">
                          <lucide_react_1.Mail className="h-3.5 w-3.5 shrink-0"/>
                          <span className="truncate">{resident.email}</span>
                        </div>)}
                      {resident.phone && (<div className="flex items-center gap-1.5">
                          <lucide_react_1.Phone className="h-3.5 w-3.5 shrink-0"/>
                          <span className="truncate">{resident.phone}</span>
                        </div>)}
                    </div>
                  </card_1.CardContent>
                </card_1.Card>
              </link_1.default>);
            })}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map