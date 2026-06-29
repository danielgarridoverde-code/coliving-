"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = DepositsPage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const card_1 = require("@/components/ui/card");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance-ops/hooks");
const api_1 = require("@/features/finance-ops/api");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const SETTLED_STATUSES = new Set(['RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN']);
const settleSchema = zod_2.z.object({
    returned_amount: zod_2.z.coerce.number().min(0, 'Returned amount cannot be negative'),
});
function SettleDepositDialog({ deposit }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const settleDeposit = (0, hooks_1.useSettleDeposit)();
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(settleSchema),
        defaultValues: { returned_amount: Number(deposit.amount) },
    });
    const onSubmit = (values) => {
        settleDeposit.mutate({ contractId: deposit.contract_id, returnedAmount: values.returned_amount }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm" variant="outline">
          <lucide_react_1.HandCoins className="mr-2 h-3.5 w-3.5"/>
          Settle Deposit
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Settle Deposit</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Deposit amount: <span className="font-medium text-foreground">{(0, utils_1.formatMoney)(deposit.amount)}</span>
          </p>
          <div className="space-y-2">
            <label_1.Label htmlFor="returned_amount">Amount Returned to Resident</label_1.Label>
            <input_1.Input id="returned_amount" type="number" step="0.01" {...register('returned_amount')}/>
            {errors.returned_amount && <p className="text-sm text-destructive">{errors.returned_amount.message}</p>}
            <p className="text-xs text-muted-foreground">
              Full return → FULL_RETURN, partial → PARTIAL_RETURN, zero → RETAINED.
            </p>
          </div>
          {settleDeposit.isError && (<p className="text-sm text-destructive">
              {settleDeposit.error instanceof api_client_1.ApiError ? settleDeposit.error.message : 'Failed to settle deposit'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={settleDeposit.isPending}>
              {settleDeposit.isPending ? 'Settling…' : 'Settle Deposit'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function DepositCard({ deposit }) {
    const residentName = [deposit.resident_first_name, deposit.resident_last_name].filter(Boolean).join(' ');
    const location = [deposit.property_name, deposit.room_name].filter(Boolean).join(' · ');
    const isSettleable = !SETTLED_STATUSES.has(deposit.status);
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{residentName || deposit.contract_number || 'Deposit'}</p>
            <p className="truncate text-sm text-muted-foreground">{location || deposit.contract_number || '—'}</p>
          </div>
          <status_badge_1.StatusBadge status={deposit.status}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{(0, utils_1.formatMoney)(deposit.amount)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Returned</dt>
            <dd>{(0, utils_1.formatMoney)(deposit.returned_amount ?? 0)}</dd>
          </div>
        </dl>
        {isSettleable && (<div className="pt-1">
            <SettleDepositDialog deposit={deposit}/>
          </div>)}
      </card_1.CardContent>
    </card_1.Card>);
}
function DepositsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useDeposits)(statusFilter === 'ALL' ? undefined : statusFilter);
    return (<div>
      <page_header_1.PageHeader title="Deposits" description="Security deposits held against resident contracts"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {api_1.DEPOSIT_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No deposits" description="Security deposits are created automatically when a contract is signed."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((deposit) => (<DepositCard key={deposit.id} deposit={deposit}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map