"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ValuationsPage;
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
const textarea_1 = require("@/components/ui/textarea");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance/hooks");
const api_1 = require("@/features/finance/api");
const hooks_2 = require("@/features/properties/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const valuationSchema = zod_2.z.object({
    valuation_date: zod_2.z.string().min(1, 'Date is required'),
    value: zod_2.z.coerce.number().positive('Value must be greater than zero'),
    source: zod_2.z.enum(api_1.VALUATION_SOURCES),
    notes: zod_2.z.string().optional(),
});
function CreateValuationDialog({ propertyId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createValuation = (0, hooks_1.useCreateValuation)(propertyId);
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(valuationSchema),
        defaultValues: {
            valuation_date: new Date().toISOString().slice(0, 10),
            source: 'MANUAL',
        },
    });
    const onSubmit = (values) => {
        createValuation.mutate({
            valuation_date: values.valuation_date,
            value: values.value,
            source: values.source,
            notes: values.notes || undefined,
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
          New Valuation
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Valuation</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="value">Value</label_1.Label>
              <input_1.Input id="value" type="number" step="0.01" {...register('value')}/>
              {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="valuation_date">Date</label_1.Label>
              <input_1.Input id="valuation_date" type="date" {...register('valuation_date')}/>
              {errors.valuation_date && <p className="text-sm text-destructive">{errors.valuation_date.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label>Source</label_1.Label>
            <select_1.Select value={watch('source')} onValueChange={(v) => setValue('source', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a source"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.VALUATION_SOURCES.map((s) => (<select_1.SelectItem key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="notes">Notes (optional)</label_1.Label>
            <textarea_1.Textarea id="notes" {...register('notes')}/>
          </div>
          {createValuation.isError && (<p className="text-sm text-destructive">
              {createValuation.error instanceof api_client_1.ApiError ? createValuation.error.message : 'Failed to record valuation'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createValuation.isPending}>
              {createValuation.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function ValuationsPage() {
    const { data: properties } = (0, hooks_2.useProperties)();
    const [propertyId, setPropertyId] = (0, react_1.useState)('');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useValuations)(propertyId);
    return (<div>
      <page_header_1.PageHeader title="Valuations" description="Property valuation history" actions={propertyId ? <CreateValuationDialog propertyId={propertyId}/> : undefined}/>

      <div className="mb-4 max-w-xs">
        <select_1.Select value={propertyId} onValueChange={setPropertyId}>
          <select_1.SelectTrigger>
            <select_1.SelectValue placeholder="Select a property"/>
          </select_1.SelectTrigger>
          <select_1.SelectContent>
            {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                {p.name}
              </select_1.SelectItem>))}
          </select_1.SelectContent>
        </select_1.Select>
      </div>

      {!propertyId && <query_states_1.EmptyState title="Select a property" description="Choose a property above to view its valuation history."/>}

      {propertyId && isLoading && <query_states_1.ListSkeleton />}
      {propertyId && isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {propertyId && !isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No valuations recorded" description="Recorded valuations for this property will show up here."/>)}

      {propertyId && !isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((v) => (<card_1.Card key={v.id}>
              <card_1.CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xl font-semibold">{(0, utils_1.formatMoney)(v.value)}</p>
                  <status_badge_1.StatusBadge status={v.source}/>
                </div>
                <p className="text-sm text-muted-foreground">{(0, utils_1.formatDate)(v.valuation_date)}</p>
                {v.notes && <p className="text-sm text-muted-foreground">{v.notes}</p>}
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map