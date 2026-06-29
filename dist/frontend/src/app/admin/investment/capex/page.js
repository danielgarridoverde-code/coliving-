"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CapexPage;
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
const NO_ROOM = 'NONE';
const ALL_PROPERTIES = 'ALL';
const capexSchema = zod_2.z.object({
    property_id: zod_2.z.string().min(1, 'Property is required'),
    room_id: zod_2.z.string().optional(),
    description: zod_2.z.string().min(1, 'Description is required'),
    category: zod_2.z.enum(api_1.CAPEX_CATEGORIES),
    amount: zod_2.z.coerce.number().positive('Amount must be greater than zero'),
    entry_date: zod_2.z.string().min(1, 'Date is required'),
});
function CreateCapexDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: properties } = (0, hooks_2.useProperties)();
    const createCapex = (0, hooks_1.useCreateCapex)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(capexSchema),
        defaultValues: {
            room_id: NO_ROOM,
            category: 'OTHER',
            entry_date: new Date().toISOString().slice(0, 10),
        },
    });
    const propertyId = watch('property_id');
    const { data: rooms } = (0, hooks_2.useRooms)(propertyId);
    const onSubmit = (values) => {
        createCapex.mutate({
            property_id: values.property_id,
            room_id: values.room_id && values.room_id !== NO_ROOM ? values.room_id : undefined,
            description: values.description,
            category: values.category,
            amount: values.amount,
            entry_date: values.entry_date,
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
          New CAPEX Entry
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New CAPEX Entry</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Property</label_1.Label>
            <select_1.Select value={propertyId ?? ''} onValueChange={(v) => {
            setValue('property_id', v);
            setValue('room_id', NO_ROOM);
        }}>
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
            <label_1.Label>Room (optional)</label_1.Label>
            <select_1.Select value={watch('room_id') ?? NO_ROOM} onValueChange={(v) => setValue('room_id', v)} disabled={!propertyId}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Whole property"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value={NO_ROOM}>Whole property</select_1.SelectItem>
                {rooms?.map((r) => (<select_1.SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <input_1.Input id="description" {...register('description')}/>
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Category</label_1.Label>
            <select_1.Select value={watch('category')} onValueChange={(v) => setValue('category', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a category"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.CAPEX_CATEGORIES.map((c) => (<select_1.SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="amount">Amount</label_1.Label>
              <input_1.Input id="amount" type="number" step="0.01" {...register('amount')}/>
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="entry_date">Date</label_1.Label>
              <input_1.Input id="entry_date" type="date" {...register('entry_date')}/>
              {errors.entry_date && <p className="text-sm text-destructive">{errors.entry_date.message}</p>}
            </div>
          </div>
          {createCapex.isError && (<p className="text-sm text-destructive">
              {createCapex.error instanceof api_client_1.ApiError ? createCapex.error.message : 'Failed to create CAPEX entry'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createCapex.isPending}>
              {createCapex.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function CapexCard({ entry }) {
    const location = [entry.property_name, entry.room_name].filter(Boolean).join(' · ');
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{entry.description}</p>
            <p className="truncate text-sm text-muted-foreground">{location || '—'}</p>
          </div>
          <status_badge_1.StatusBadge status={entry.category}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Date</dt>
            <dd>{(0, utils_1.formatDate)(entry.entry_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{(0, utils_1.formatMoney)(entry.amount)}</dd>
          </div>
        </dl>
      </card_1.CardContent>
    </card_1.Card>);
}
function CapexPage() {
    const { data: properties } = (0, hooks_2.useProperties)();
    const [propertyFilter, setPropertyFilter] = (0, react_1.useState)(ALL_PROPERTIES);
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useCapex)(propertyFilter === ALL_PROPERTIES ? undefined : propertyFilter);
    return (<div>
      <page_header_1.PageHeader title="CAPEX" description="Capital expenditures recorded against properties" actions={<CreateCapexDialog />}/>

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
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No CAPEX entries" description="Recorded capital expenditures will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((entry) => (<CapexCard key={entry.id} entry={entry}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map