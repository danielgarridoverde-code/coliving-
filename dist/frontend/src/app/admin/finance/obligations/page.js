"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ObligationsPage;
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
const select_1 = require("@/components/ui/select");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance-ops/hooks");
const api_1 = require("@/features/finance-ops/api");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const paymentSchema = zod_2.z.object({
    amount: zod_2.z.coerce.number().positive('Amount must be greater than zero'),
    payment_date: zod_2.z.string().min(1, 'Payment date is required'),
    method: zod_2.z.enum(api_1.PAYMENT_METHODS),
});
function RecordPaymentDialog({ obligation }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const recordPayment = (0, hooks_1.useRecordPayment)();
    const remaining = Number(obligation.amount_due) - Number(obligation.amount_paid ?? 0);
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(paymentSchema),
        defaultValues: {
            amount: remaining > 0 ? Number(remaining.toFixed(2)) : 0,
            payment_date: new Date().toISOString().slice(0, 10),
            method: 'TRANSFER',
        },
    });
    const onSubmit = (values) => {
        if (!obligation.resident_id)
            return;
        recordPayment.mutate({
            obligation_id: obligation.id,
            contract_id: obligation.contract_id,
            resident_id: obligation.resident_id,
            amount: values.amount,
            payment_date: values.payment_date,
            method: values.method,
        }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm">
          <lucide_react_1.Wallet className="mr-2 h-3.5 w-3.5"/>
          Record Payment
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Record Payment</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="amount">Amount</label_1.Label>
            <input_1.Input id="amount" type="number" step="0.01" {...register('amount')}/>
            {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="payment_date">Payment Date</label_1.Label>
            <input_1.Input id="payment_date" type="date" {...register('payment_date')}/>
            {errors.payment_date && <p className="text-sm text-destructive">{errors.payment_date.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Method</label_1.Label>
            <select_1.Select value={watch('method')} onValueChange={(v) => setValue('method', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a method"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.PAYMENT_METHODS.map((m) => (<select_1.SelectItem key={m} value={m}>
                    {m}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.method && <p className="text-sm text-destructive">{errors.method.message}</p>}
          </div>
          {recordPayment.isError && (<p className="text-sm text-destructive">
              {recordPayment.error instanceof api_client_1.ApiError ? recordPayment.error.message : 'Failed to record payment'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={recordPayment.isPending}>
              {recordPayment.isPending ? 'Recording…' : 'Record Payment'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function ObligationCard({ obligation }) {
    const residentName = [obligation.resident_first_name, obligation.resident_last_name].filter(Boolean).join(' ');
    const location = [obligation.property_name, obligation.room_name].filter(Boolean).join(' · ');
    const isPayable = obligation.status === 'PENDING' || obligation.status === 'PARTIAL' || obligation.status === 'OVERDUE';
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{residentName || obligation.contract_number || 'Obligation'}</p>
            <p className="truncate text-sm text-muted-foreground">{location || obligation.contract_number || '—'}</p>
          </div>
          <status_badge_1.StatusBadge status={obligation.status}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Due Date</dt>
            <dd>{(0, utils_1.formatDate)(obligation.due_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount Due</dt>
            <dd>{(0, utils_1.formatMoney)(obligation.amount_due)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount Paid</dt>
            <dd>{(0, utils_1.formatMoney)(obligation.amount_paid ?? 0)}</dd>
          </div>
        </dl>
        {isPayable && obligation.resident_id && (<div className="pt-1">
            <RecordPaymentDialog obligation={obligation}/>
          </div>)}
      </card_1.CardContent>
    </card_1.Card>);
}
function ObligationsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useObligations)(undefined, statusFilter === 'ALL' ? undefined : statusFilter);
    return (<div>
      <page_header_1.PageHeader title="Payment Obligations" description="Rent and other charges due from residents, by contract"/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {api_1.OBLIGATION_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No obligations" description="Payment obligations are generated automatically from active contracts."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((obligation) => (<ObligationCard key={obligation.id} obligation={obligation}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map