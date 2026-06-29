"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = FinancingPage;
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
const hooks_1 = require("@/features/finance/hooks");
const api_1 = require("@/features/finance/api");
const hooks_2 = require("@/features/properties/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const ALL_PROPERTIES = 'ALL';
const financingSchema = zod_2.z.object({
    property_id: zod_2.z.string().min(1, 'Property is required'),
    type: zod_2.z.enum(api_1.FINANCING_TYPES),
    principal_amount: zod_2.z.coerce.number().positive('Principal must be greater than zero'),
    interest_rate_pct: zod_2.z.coerce.number().min(0, 'Rate must be zero or greater'),
    term_months: zod_2.z.coerce.number().int().positive('Term must be greater than zero'),
    start_date: zod_2.z.string().min(1, 'Start date is required'),
});
function CreateFinancingDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: properties } = (0, hooks_2.useProperties)();
    const createFinancing = (0, hooks_1.useCreateFinancing)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(financingSchema),
        defaultValues: {
            type: 'MORTGAGE',
            start_date: new Date().toISOString().slice(0, 10),
        },
    });
    const onSubmit = (values) => {
        createFinancing.mutate({
            property_id: values.property_id,
            type: values.type,
            principal_amount: values.principal_amount,
            interest_rate: values.interest_rate_pct / 100,
            term_months: values.term_months,
            start_date: values.start_date,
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
          New Financing
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Financing Arrangement</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Property</label_1.Label>
            <select_1.Select value={watch('property_id') ?? ''} onValueChange={(v) => setValue('property_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a property"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.property_id && <p className="text-sm text-destructive">{errors.property_id.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Type</label_1.Label>
            <select_1.Select value={watch('type')} onValueChange={(v) => setValue('type', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a type"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.FINANCING_TYPES.map((t) => (<select_1.SelectItem key={t} value={t}>
                    {t.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="principal_amount">Principal Amount</label_1.Label>
              <input_1.Input id="principal_amount" type="number" step="0.01" {...register('principal_amount')}/>
              {errors.principal_amount && <p className="text-sm text-destructive">{errors.principal_amount.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="interest_rate_pct">Interest Rate (%)</label_1.Label>
              <input_1.Input id="interest_rate_pct" type="number" step="0.01" {...register('interest_rate_pct')}/>
              {errors.interest_rate_pct && <p className="text-sm text-destructive">{errors.interest_rate_pct.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="term_months">Term (months)</label_1.Label>
              <input_1.Input id="term_months" type="number" step="1" {...register('term_months')}/>
              {errors.term_months && <p className="text-sm text-destructive">{errors.term_months.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="start_date">Start Date</label_1.Label>
              <input_1.Input id="start_date" type="date" {...register('start_date')}/>
              {errors.start_date && <p className="text-sm text-destructive">{errors.start_date.message}</p>}
            </div>
          </div>
          {createFinancing.isError && (<p className="text-sm text-destructive">
              {createFinancing.error instanceof api_client_1.ApiError ? createFinancing.error.message : 'Failed to create financing arrangement'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createFinancing.isPending}>
              {createFinancing.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function DebtServiceSchedule({ financingId }) {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useDebtService)(financingId);
    if (isLoading)
        return <query_states_1.ListSkeleton />;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    if (!data || data.length === 0) {
        return <query_states_1.EmptyState title="No schedule yet" description="A debt service schedule has not been generated for this financing arrangement."/>;
    }
    return (<div className="max-h-[60vh] space-y-1 overflow-y-auto">
      <div className="grid grid-cols-5 gap-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <span>Due</span>
        <span>Principal</span>
        <span>Interest</span>
        <span>Payment</span>
        <span>Balance</span>
      </div>
      {data.map((entry) => (<div key={entry.id} className="grid grid-cols-5 gap-2 rounded-md px-2 py-1.5 text-sm odd:bg-muted/50">
          <span>{(0, utils_1.formatDate)(entry.due_date)}</span>
          <span>{(0, utils_1.formatMoney)(entry.principal_portion)}</span>
          <span>{(0, utils_1.formatMoney)(entry.interest_portion)}</span>
          <span>{(0, utils_1.formatMoney)(entry.total_payment)}</span>
          <span>{(0, utils_1.formatMoney)(entry.balance_after)}</span>
        </div>))}
    </div>);
}
function DebtServiceDialog({ financing }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm" variant="outline">
          View Schedule
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent className="max-w-2xl">
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Debt Service Schedule</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        {open && <DebtServiceSchedule financingId={financing.id}/>}
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function FinancingCard({ financing }) {
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <lucide_react_1.Landmark className="h-4 w-4 text-muted-foreground"/>
            <p className="font-semibold">{financing.property_name ?? 'Property'}</p>
          </div>
          <status_badge_1.StatusBadge status={financing.status}/>
        </div>
        <status_badge_1.StatusBadge status={financing.type}/>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Principal</dt>
            <dd>{(0, utils_1.formatMoney)(financing.principal_amount)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Rate</dt>
            <dd>{(Number(financing.interest_rate) * 100).toFixed(2)}%</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Term</dt>
            <dd>{financing.term_months} months</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Monthly Payment</dt>
            <dd>{(0, utils_1.formatMoney)(financing.monthly_payment)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Start Date</dt>
            <dd>{(0, utils_1.formatDate)(financing.start_date)}</dd>
          </div>
        </dl>
        <DebtServiceDialog financing={financing}/>
      </card_1.CardContent>
    </card_1.Card>);
}
function FinancingPage() {
    const { data: properties } = (0, hooks_2.useProperties)();
    const [propertyFilter, setPropertyFilter] = (0, react_1.useState)(ALL_PROPERTIES);
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useFinancing)(propertyFilter === ALL_PROPERTIES ? undefined : propertyFilter);
    return (<div>
      <page_header_1.PageHeader title="Financing" description="Mortgages and other financing arrangements against properties" actions={<CreateFinancingDialog />}/>

      <div className="mb-4 max-w-xs">
        <select_1.Select value={propertyFilter} onValueChange={setPropertyFilter}>
          <select_1.SelectTrigger>
            <select_1.SelectValue placeholder="All properties"/>
          </select_1.SelectTrigger>
          <select_1.SelectContent>
            <select_1.SelectItem value={ALL_PROPERTIES}>All Properties</select_1.SelectItem>
            {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                {p.name}
              </select_1.SelectItem>))}
          </select_1.SelectContent>
        </select_1.Select>
      </div>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No financing arrangements" description="Recorded mortgages and other financing will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((financing) => (<FinancingCard key={financing.id} financing={financing}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map