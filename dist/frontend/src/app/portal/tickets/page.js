"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalTicketsPage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const textarea_1 = require("@/components/ui/textarea");
const card_1 = require("@/components/ui/card");
const select_1 = require("@/components/ui/select");
const label_1 = require("@/components/ui/label");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/operations/hooks");
const api_1 = require("@/features/operations/api");
const api_client_1 = require("@/lib/api-client");
const utils_1 = require("@/lib/utils");
const ticketSchema = zod_2.z.object({
    category: zod_2.z.string().min(1, 'Category is required'),
    description: zod_2.z.string().optional(),
});
function CreateTicketDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createTicket = (0, hooks_1.useCreateTicket)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(ticketSchema) });
    const onSubmit = (values) => {
        createTicket.mutate({ category: values.category, description: values.description || undefined }, {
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
          New Ticket
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Ticket</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Category</label_1.Label>
            <select_1.Select value={watch('category') ?? ''} onValueChange={(v) => setValue('category', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="What's the issue?"/>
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
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <textarea_1.Textarea id="description" placeholder="Add any details that might help us resolve this faster" {...register('description')}/>
          </div>
          {createTicket.isError && (<p className="text-sm text-destructive">
              {createTicket.error instanceof api_client_1.ApiError ? createTicket.error.message : 'Failed to create ticket'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createTicket.isPending}>
              {createTicket.isPending ? 'Submitting…' : 'Submit Ticket'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function TicketCard({ ticket }) {
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{ticket.category.replace(/_/g, ' ')}</p>
            <p className="truncate text-sm text-muted-foreground">{ticket.place_name ?? 'General'}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <status_badge_1.StatusBadge status={ticket.priority}/>
            <status_badge_1.StatusBadge status={ticket.status}/>
          </div>
        </div>
        {ticket.description && <p className="text-sm">{ticket.description}</p>}
        <p className="text-xs text-muted-foreground">Submitted {(0, utils_1.formatDate)(ticket.created_at)}</p>
      </card_1.CardContent>
    </card_1.Card>);
}
function PortalTicketsPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useTickets)(statusFilter === 'ALL' ? undefined : statusFilter);
    return (<div>
      <page_header_1.PageHeader title="My Tickets" description="Report maintenance issues and track their status" actions={<CreateTicketDialog />}/>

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
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No tickets" description="Tickets you submit will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((ticket) => (<TicketCard key={ticket.id} ticket={ticket}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map