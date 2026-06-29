"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ContractDetailPage;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/contracts/hooks");
const api_client_1 = require("@/lib/api-client");
function ContractActions({ contractId, status }) {
    const sendContract = (0, hooks_1.useSendContract)(contractId);
    const activateContract = (0, hooks_1.useActivateContract)(contractId);
    const signContract = (0, hooks_1.useSignContract)(contractId);
    const mutation = sendContract.isError
        ? sendContract
        : activateContract.isError
            ? activateContract
            : signContract.isError
                ? signContract
                : undefined;
    return (<div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {status === 'DRAFT' && (<button_1.Button size="sm" disabled={sendContract.isPending} onClick={() => sendContract.mutate()}>
            {sendContract.isPending ? 'Sending…' : 'Send to Resident'}
          </button_1.Button>)}
        {status === 'SENT' && (<button_1.Button size="sm" disabled={signContract.isPending} onClick={() => signContract.mutate('RESIDENT')}>
            {signContract.isPending ? 'Signing…' : 'Mark as Signed'}
          </button_1.Button>)}
        {status === 'SIGNED' && (<button_1.Button size="sm" disabled={activateContract.isPending} onClick={() => activateContract.mutate()}>
            {activateContract.isPending ? 'Activating…' : 'Activate Contract'}
          </button_1.Button>)}
      </div>
      {mutation?.isError && (<p className="text-sm text-destructive">
          {mutation.error instanceof api_client_1.ApiError ? mutation.error.message : 'Action failed'}
        </p>)}
    </div>);
}
function RenewalSection({ contractId }) {
    const { data, isLoading } = (0, hooks_1.useRenewalProcess)(contractId);
    const respond = (0, hooks_1.useRespondToRenewal)(contractId);
    if (isLoading)
        return null;
    if (!data)
        return null;
    return (<card_1.Card className="mb-6">
      <card_1.CardContent className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <lucide_react_1.RefreshCw className="h-4 w-4 text-muted-foreground"/>
          <h2 className="font-semibold">Renewal Process</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Stage: {data.stage.replace(/_/g, ' ')}
          {data.resident_response ? ` · Resident response: ${data.resident_response}` : ''}
          {data.admin_decision ? ` · Admin decision: ${data.admin_decision}` : ''}
        </p>
        {!data.admin_decision && (<div className="mt-3 flex gap-2">
            <button_1.Button size="sm" disabled={respond.isPending} onClick={() => respond.mutate('RENEW')}>
              Approve Renewal
            </button_1.Button>
            <button_1.Button size="sm" variant="destructive" disabled={respond.isPending} onClick={() => respond.mutate('NOT_RENEW')}>
              Decline Renewal
            </button_1.Button>
          </div>)}
        {respond.isError && (<p className="mt-2 text-sm text-destructive">
            {respond.error instanceof api_client_1.ApiError ? respond.error.message : 'Failed to update renewal'}
          </p>)}
      </card_1.CardContent>
    </card_1.Card>);
}
function ContractDetailPage() {
    const params = (0, navigation_1.useParams)();
    const { data: contract, isLoading, isError, error, refetch } = (0, hooks_1.useContract)(params.id);
    if (isLoading) {
        return <query_states_1.DetailSkeleton />;
    }
    if (isError || !contract) {
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    }
    const name = [contract.first_name, contract.last_name].filter(Boolean).join(' ') || 'Unknown Resident';
    return (<div>
      <link_1.default href="/admin/contracts" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <lucide_react_1.ArrowLeft className="h-3.5 w-3.5"/>
        Back to contracts
      </link_1.default>

      <page_header_1.PageHeader title={contract.contract_number} description={name} actions={<ContractActions contractId={contract.id} status={contract.status}/>}/>

      <card_1.Card className="mb-6">
        <card_1.CardContent className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-4">
            <status_badge_1.StatusBadge status={contract.status}/>
            {contract.email && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <lucide_react_1.Mail className="h-3.5 w-3.5"/>
                {contract.email}
              </div>)}
            {contract.phone && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <lucide_react_1.Phone className="h-3.5 w-3.5"/>
                {contract.phone}
              </div>)}
          </div>
          {(contract.property_name || contract.room_name) && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground sm:justify-end">
              <lucide_react_1.Home className="h-3.5 w-3.5"/>
              {contract.property_name}
              {contract.room_name ? ` · ${contract.room_name}` : ''}
            </div>)}
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Term</p>
            <p className="font-semibold">
              {(0, utils_1.formatDate)(contract.start_date)} – {(0, utils_1.formatDate)(contract.end_date)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Monthly Rent</p>
            <p className="font-semibold">{(0, utils_1.formatMoney)(contract.monthly_rent)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Deposit</p>
            <p className="font-semibold">{(0, utils_1.formatMoney)(contract.deposit_amount)}</p>
          </div>
          {contract.signed_at && (<div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Signed</p>
              <p className="font-semibold">{(0, utils_1.formatDate)(contract.signed_at)}</p>
            </div>)}
        </card_1.CardContent>
      </card_1.Card>

      <RenewalSection contractId={contract.id}/>
    </div>);
}
//# sourceMappingURL=page.js.map