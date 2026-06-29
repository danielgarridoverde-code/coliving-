"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PaymentsPage;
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
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance-ops/hooks");
const api_1 = require("@/features/finance-ops/api");
const hooks_2 = require("@/features/contracts/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const paymentSchema = zod_2.z.object({
    contract_id: zod_2.z.string().min(1, 'Contract is required'),
    amount: zod_2.z.coerce.number().positive('Amount must be greater than zero'),
    payment_date: zod_2.z.string().min(1, 'Payment date is required'),
    method: zod_2.z.enum(api_1.PAYMENT_METHODS),
});
function RecordPaymentDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: contracts } = (0, hooks_2.useContracts)({ status: 'ACTIVE' });
    const recordPayment = (0, hooks_1.useRecordPayment)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(paymentSchema),
        defaultValues: {
            payment_date: new Date().toISOString().slice(0, 10),
            method: 'TRANSFER',
        },
    });
    const onSubmit = (values) => {
        const contract = contracts?.find((c) => c.id === values.contract_id);
        if (!contract)
            return;
        recordPayment.mutate({
            contract_id: contract.id,
            resident_id: contract.resident_id,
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
          <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
          Record Payment
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Record Payment</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Contract</label_1.Label>
            <select_1.Select value={watch('contract_id') ?? ''} onValueChange={(v) => setValue('contract_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a contract"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {contracts?.map((c) => (<select_1.SelectItem key={c.id} value={c.id}>
                    {c.contract_number} — {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.resident_id}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.contract_id && <p className="text-sm text-destructive">{errors.contract_id.message}</p>}
          </div>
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
function PaymentCard({ payment }) {
    const residentName = [payment.resident_first_name, payment.resident_last_name].filter(Boolean).join(' ');
    const location = [payment.property_name, payment.room_name].filter(Boolean).join(' · ');
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{residentName || payment.contract_number || 'Payment'}</p>
            <p className="truncate text-sm text-muted-foreground">{location || payment.contract_number || '—'}</p>
          </div>
          <status_badge_1.StatusBadge status={payment.status}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Date</dt>
            <dd>{(0, utils_1.formatDate)(payment.payment_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{(0, utils_1.formatMoney)(payment.amount)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Method</dt>
            <dd>{payment.method.replace(/_/g, ' ')}</dd>
          </div>
        </dl>
      </card_1.CardContent>
    </card_1.Card>);
}
function PaymentsPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.usePayments)();
    return (<div>
      <page_header_1.PageHeader title="Payments" description="Payments recorded against resident contracts" actions={<RecordPaymentDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No payments" description="Payments recorded from obligations or manually will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((payment) => (<PaymentCard key={payment.id} payment={payment}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map