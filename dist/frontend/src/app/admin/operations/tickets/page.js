"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = TicketsPage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const textarea_1 = require("@/components/ui/textarea");
const card_1 = require("@/components/ui/card");
const select_1 = require("@/components/ui/select");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/properties/hooks");
const hooks_2 = require("@/features/operations/hooks");
const api_1 = require("@/features/operations/api");
const api_client_1 = require("@/lib/api-client");
const ticketSchema = zod_2.z.object({
    property_id: zod_2.z.string().min(1, 'Property is required'),
    category: zod_2.z.string().min(1, 'Category is required'),
    location_id: zod_2.z.string().optional(),
    description: zod_2.z.string().optional(),
});
function CreateTicketDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: properties } = (0, hooks_1.useProperties)();
    const createTicket = (0, hooks_2.useCreateTicket)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(ticketSchema), defaultValues: { location_id: 'NONE' } });
    const propertyId = watch('property_id');
    const locationId = watch('location_id');
    const { data: rooms } = (0, hooks_1.useRooms)(propertyId);
    const { data: places } = (0, hooks_1.usePlaces)(propertyId);
    const onSubmit = (values) => {
        const isRoom = rooms?.some((r) => r.id === values.location_id);
        const isPlace = places?.some((p) => p.id === values.location_id);
        createTicket.mutate({
            property_id: values.property_id,
            category: values.category,
            description: values.description || undefined,
            room_id: isRoom ? values.location_id : undefined,
            place_id: isPlace ? values.location_id : undefined,
        }, {
            onSuccess: () => {
                reset({ location_id: 'NONE' });
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm">
          <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
          New Ticket
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Ticket</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Property</label_1.Label>
            <select_1.Select value={propertyId ?? ''} onValueChange={(v) => {
            setValue('property_id', v);
            setValue('location_id', 'NONE');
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
            <label_1.Label>Category</label_1.Label>
            <select_1.Select value={watch('category') ?? ''} onValueChange={(v) => setValue('category', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a category"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.TICKET_CATEGORIES.map((c) => (<select_1.SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Location (optional)</label_1.Label>
            <select_1.Select value={locationId ?? 'NONE'} onValueChange={(v) => setValue('location_id', v)} disabled={!propertyId}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a room or place"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value="NONE">None</select_1.SelectItem>
                {rooms?.map((r) => (<select_1.SelectItem key={r.id} value={r.id}>
                    Room: {r.name}
                  </select_1.SelectItem>))}
                {places?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                    Place: {p.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <textarea_1.Textarea id="description" {...register('description')}/>
          </div>
          {createTicket.isError && (<p className="text-sm text-destructive">
              {createTicket.error instanceof api_client_1.ApiError ? createTicket.error.message : 'Failed to create ticket'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createTicket.isPending}>
              {createTicket.isPending ? 'Creating…' : 'Create Ticket'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
const maintenanceOrderSchema = zod_2.z.object({
    responsible: zod_2.z.string().optional(),
    cost: zod_2.z.string().optional(),
    scheduled_date: zod_2.z.string().optional(),
});
function CreateMaintenanceOrderDialog({ ticketId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createOrder = (0, hooks_2.useCreateMaintenanceOrder)();
    const { register, handleSubmit, reset, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(maintenanceOrderSchema) });
    const onSubmit = (values) => {
        createOrder.mutate({
            ticketId,
            input: {
                responsible: values.responsible || undefined,
                cost: values.cost ? Number(values.cost) : undefined,
                scheduled_date: values.scheduled_date || undefined,
            },
        }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button variant="outline" size="sm">
          <lucide_react_1.Wrench className="mr-2 h-3.5 w-3.5"/>
          Maintenance Order
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Maintenance Order</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="responsible">Responsible</label_1.Label>
            <input_1.Input id="responsible" placeholder="Vendor or staff name" {...register('responsible')}/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="cost">Cost</label_1.Label>
              <input_1.Input id="cost" type="number" step="0.01" min="0" {...register('cost')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="scheduled_date">Scheduled Date</label_1.Label>
              <input_1.Input id="scheduled_date" type="date" {...register('scheduled_date')}/>
            </div>
          </div>
          {createOrder.isError && (<p className="text-sm text-destructive">
              {createOrder.error instanceof api_client_1.ApiError ? createOrder.error.message : 'Failed to create maintenance order'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createOrder.isPending}>
              {createOrder.isPending ? 'Creating…' : 'Create Order'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function TicketCard({ ticket, propertyName }) {
    const setStatus = (0, hooks_2.useSetTicketStatus)();
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{ticket.category.replace(/_/g, ' ')}</p>
            <p className="truncate text-sm text-muted-foreground">
              {[propertyName, ticket.place_name].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <status_badge_1.StatusBadge status={ticket.priority}/>
            <status_badge_1.StatusBadge status={ticket.status}/>
          </div>
        </div>
        {ticket.description && <p className="text-sm">{ticket.description}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select_1.Select value={ticket.status} onValueChange={(v) => setStatus.mutate({ id: ticket.id, status: v })}>
            <select_1.SelectTrigger className="h-8 w-[150px]">
              <select_1.SelectValue />
            </select_1.SelectTrigger>
            <select_1.SelectContent>
              {api_1.TICKET_STATUSES.map((s) => (<select_1.SelectItem key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </select_1.SelectItem>))}
            </select_1.SelectContent>
          </select_1.Select>
          <CreateMaintenanceOrderDialog ticketId={ticket.id}/>
        </div>
      </card_1.CardContent>
    </card_1.Card>);
}
function TicketsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_2.useTickets)(statusFilter === 'ALL' ? undefined : statusFilter);
    const { data: properties } = (0, hooks_1.useProperties)();
    const propertyNames = new Map((properties ?? []).map((p) => [p.id, p.name]));
    return (<div>
      <page_header_1.PageHeader title="Tickets" description="Track maintenance and housekeeping issues across your properties" actions={<CreateTicketDialog />}/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {api_1.TICKET_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No tickets" description="Tickets created by residents or staff will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((ticket) => (<TicketCard key={ticket.id} ticket={ticket} propertyName={propertyNames.get(ticket.property_id)}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map