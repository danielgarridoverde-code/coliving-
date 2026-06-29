"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProspectsPage;
const link_1 = __importDefault(require("next/link"));
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const query_states_1 = require("@/components/data/query-states");
const hooks_1 = require("@/features/prospects/hooks");
const COLUMNS = [
    { status: 'NEW', label: 'New' },
    { status: 'APPROVED_FOR_VISIT', label: 'Approved for Visit' },
    { status: 'VISITED', label: 'Visited' },
    { status: 'APPROVED', label: 'Approved' },
    { status: 'REJECTED', label: 'Rejected' },
];
function ProspectCard({ prospect }) {
    const name = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Unnamed Prospect';
    return (<link_1.default href={`/admin/prospects/${prospect.id}`}>
      <card_1.Card className="transition-colors hover:bg-accent/50">
        <card_1.CardContent className="p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-semibold">{name}</p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <lucide_react_1.Star className="h-3.5 w-3.5"/>
              {prospect.score}
            </div>
          </div>
          <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
            {prospect.email && (<div className="flex items-center gap-1.5">
                <lucide_react_1.Mail className="h-3.5 w-3.5 shrink-0"/>
                <span className="truncate">{prospect.email}</span>
              </div>)}
            {prospect.phone && (<div className="flex items-center gap-1.5">
                <lucide_react_1.Phone className="h-3.5 w-3.5 shrink-0"/>
                <span className="truncate">{prospect.phone}</span>
              </div>)}
          </div>
        </card_1.CardContent>
      </card_1.Card>
    </link_1.default>);
}
function PipelineColumn({ status, label }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useProspects)(status);
    return (<div className="flex min-w-[280px] flex-1 flex-col gap-3 sm:min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{label}</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{data?.length ?? 0}</span>
      </div>
      {isLoading && <query_states_1.ListSkeleton rows={2}/>}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">No prospects</p>)}
      {!isLoading && !isError && data?.map((p) => <ProspectCard key={p.id} prospect={p}/>)}
    </div>);
}
function ProspectsPage() {
    return (<div>
      <page_header_1.PageHeader title="Prospects" description="Pipeline of incoming applicants, from first contact to approval."/>
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-4 sm:overflow-x-auto">
        {COLUMNS.map((col) => (<PipelineColumn key={col.status} status={col.status} label={col.label}/>))}
      </div>
    </div>);
}
//# sourceMappingURL=page.js.map