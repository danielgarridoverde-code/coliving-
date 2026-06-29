"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ContractsPage;
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const select_1 = require("@/components/ui/select");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/contracts/hooks");
const STATUS_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SENT', label: 'Sent' },
    { value: 'SIGNED', label: 'Signed' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'FINISHED', label: 'Finished' },
];
function ContractsPage() {
    const [status, setStatus] = (0, react_1.useState)('all');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useContracts)(status === 'all' ? {} : { status });
    return (<div>
      <page_header_1.PageHeader title="Contracts" description="Lease agreements across all properties and residents."/>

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
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No contracts found" description="Contracts will appear here once created for a resident."/>)}
      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-3">
          {data.map((contract) => {
                const name = [contract.first_name, contract.last_name].filter(Boolean).join(' ') || 'Unknown Resident';
                return (<link_1.default key={contract.id} href={`/admin/contracts/${contract.id}`}>
                <card_1.Card className="transition-colors hover:bg-accent/50">
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <lucide_react_1.FileText className="h-5 w-5 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-semibold">{contract.contract_number}</p>
                          <status_badge_1.StatusBadge status={contract.status}/>
                        </div>
                        <p className="mt-1 truncate text-sm text-muted-foreground">{name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          {contract.property_name && (<span className="flex items-center gap-1">
                              <lucide_react_1.Home className="h-3.5 w-3.5"/>
                              {contract.property_name}
                              {contract.room_name ? ` · ${contract.room_name}` : ''}
                            </span>)}
                          <span>
                            {(0, utils_1.formatDate)(contract.start_date)} – {(0, utils_1.formatDate)(contract.end_date)}
                          </span>
                          <span>{(0, utils_1.formatMoney)(contract.monthly_rent)}/mo</span>
                        </div>
                      </div>
                    </div>
                    <lucide_react_1.ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground"/>
                  </card_1.CardContent>
                </card_1.Card>
              </link_1.default>);
            })}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map