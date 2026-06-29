"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalResourcesPage;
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
const hooks_1 = require("@/features/properties/hooks");
const hooks_2 = require("@/features/residents/hooks");
const api_1 = require("@/features/shared-resources/api");
const hooks_3 = require("@/features/shared-resources/hooks");
const api_client_1 = require("@/lib/api-client");
const reservationSchema = zod_2.z.object({
    resource_id: zod_2.z.string().min(1, 'Resource is required'),
    start_time: zod_2.z.string().min(1, 'Start time is required'),
    end_time: zod_2.z.string().min(1, 'End time is required'),
    is_premium: zod_2.z.boolean().optional(),
});
function CreateReservationDialog({ propertyId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: resources } = (0, hooks_1.useSharedResources)(propertyId);
    const createReservation = (0, hooks_3.useCreateReservation)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(reservationSchema) });
    const onSubmit = (values) => {
        createReservation.mutate({
            resource_id: values.resource_id,
            start_time: values.start_time,
            end_time: values.end_time,
            is_premium: values.is_premium,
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
          New Booking
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Booking</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Resource</label_1.Label>
            <select_1.Select value={watch('resource_id') ?? ''} onValueChange={(v) => setValue('resource_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a resource"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {resources?.map((r) => (<select_1.SelectItem key={r.id} value={r.id}>
                    {r.name} ({r.type})
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.resource_id && <p className="text-sm text-destructive">{errors.resource_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="start_time">Start</label_1.Label>
              <input_1.Input id="start_time" type="datetime-local" {...register('start_time')}/>
              {errors.start_time && <p className="text-sm text-destructive">{errors.start_time.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="end_time">End</label_1.Label>
              <input_1.Input id="end_time" type="datetime-local" {...register('end_time')}/>
              {errors.end_time && <p className="text-sm text-destructive">{errors.end_time.message}</p>}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-input" {...register('is_premium')}/>
            Premium slot
          </label>
          {createReservation.isError && (<p className="text-sm text-destructive">
              {createReservation.error instanceof api_client_1.ApiError ? createReservation.error.message : 'Failed to create booking'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createReservation.isPending}>
              {createReservation.isPending ? 'Booking…' : 'Book'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function formatDateTime(value) {
    return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
function ReservationCard({ reservation }) {
    const cancelReservation = (0, hooks_3.useCancelReservation)();
    const isCancellable = reservation.status === 'RESERVED' || reservation.status === 'ACTIVE';
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{reservation.resource_name ?? 'Resource'}</p>
            <p className="truncate text-sm text-muted-foreground">{reservation.resource_type}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            {reservation.is_premium && <status_badge_1.StatusBadge status="PREMIUM"/>}
            <status_badge_1.StatusBadge status={reservation.status}/>
          </div>
        </div>
        <p className="text-sm">
          {formatDateTime(reservation.start_time)} – {formatDateTime(reservation.end_time)}
        </p>
        {isCancellable && (<button_1.Button size="sm" variant="outline" disabled={cancelReservation.isPending} onClick={() => cancelReservation.mutate({ id: reservation.id, reason: 'CANCELLED' })}>
            Cancel
          </button_1.Button>)}
      </card_1.CardContent>
    </card_1.Card>);
}
function PortalResourcesPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const profile = (0, hooks_2.useOwnProfile)();
    const reservations = (0, hooks_3.useReservations)();
    if (profile.isLoading)
        return <query_states_1.DetailSkeleton />;
    if (profile.isError || !profile.data)
        return <query_states_1.ErrorState error={profile.error} onRetry={() => profile.refetch()}/>;
    const { resident } = profile.data;
    const filtered = statusFilter === 'ALL' ? reservations.data : reservations.data?.filter((r) => r.status === statusFilter);
    return (<div>
      <page_header_1.PageHeader title="Shared Resources" description="Book laundry, kitchen, gym, and other shared spaces" actions={<CreateReservationDialog propertyId={resident.property_id ?? undefined}/>}/>

      <tabs_1.Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="ALL">All</tabs_1.TabsTrigger>
          {api_1.RESERVATION_STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {reservations.isLoading && <query_states_1.ListSkeleton />}
      {reservations.isError && <query_states_1.ErrorState error={reservations.error} onRetry={() => reservations.refetch()}/>}
      {!reservations.isLoading && !reservations.isError && filtered?.length === 0 && (<query_states_1.EmptyState title="No bookings" description="Your resource bookings will show up here."/>)}

      {!reservations.isLoading && !reservations.isError && filtered && filtered.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (<ReservationCard key={r.id} reservation={r}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map