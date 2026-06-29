"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProspectDetailPage;
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const dialog_1 = require("@/components/ui/dialog");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/prospects/hooks");
const api_client_1 = require("@/lib/api-client");
const visitSchema = zod_2.z.object({
    scheduled_at: zod_2.z.string().min(1, 'Date and time are required'),
});
function ScheduleVisitDialog({ prospectId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const scheduleVisit = (0, hooks_1.useScheduleVisit)(prospectId);
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(visitSchema) });
    const onSubmit = (values) => {
        scheduleVisit.mutate({ scheduled_at: new Date(values.scheduled_at).toISOString() }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm">
          <lucide_react_1.Calendar className="mr-2 h-4 w-4"/>
          Schedule Visit
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Schedule Visit</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="scheduled_at">Date &amp; Time</label_1.Label>
            <input_1.Input id="scheduled_at" type="datetime-local" {...register('scheduled_at')}/>
            {errors.scheduled_at && <p className="text-sm text-destructive">{errors.scheduled_at.message}</p>}
          </div>
          {scheduleVisit.isError && (<p className="text-sm text-destructive">
              {scheduleVisit.error instanceof api_client_1.ApiError ? scheduleVisit.error.message : 'Failed to schedule visit'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={scheduleVisit.isPending}>
              {scheduleVisit.isPending ? 'Scheduling…' : 'Schedule'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
const STATUS_TRANSITIONS = {
    NEW: [
        { label: 'Approve for Visit', status: 'APPROVED_FOR_VISIT' },
        { label: 'Reject', status: 'REJECTED', variant: 'destructive' },
    ],
    APPROVED_FOR_VISIT: [
        { label: 'Mark as Visited', status: 'VISITED' },
        { label: 'Reject', status: 'REJECTED', variant: 'destructive' },
    ],
    VISITED: [
        { label: 'Approve', status: 'APPROVED' },
        { label: 'Reject', status: 'REJECTED', variant: 'destructive' },
    ],
    APPROVED: [],
    REJECTED: [{ label: 'Move back to New', status: 'NEW', variant: 'outline' }],
};
function ProspectDetailPage() {
    const params = (0, navigation_1.useParams)();
    const { data: prospect, isLoading, isError, error, refetch } = (0, hooks_1.useProspect)(params.id);
    const setStatus = (0, hooks_1.useSetProspectStatus)(params.id);
    if (isLoading) {
        return <query_states_1.DetailSkeleton />;
    }
    if (isError || !prospect) {
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    }
    const name = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Unnamed Prospect';
    const transitions = STATUS_TRANSITIONS[prospect.status] ?? [];
    return (<div>
      <link_1.default href="/admin/prospects" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <lucide_react_1.ArrowLeft className="h-3.5 w-3.5"/>
        Back to prospects
      </link_1.default>

      <page_header_1.PageHeader title={name} description={`Score ${prospect.score}`} actions={<div className="flex flex-wrap gap-2">
            <ScheduleVisitDialog prospectId={prospect.id}/>
            {transitions.map((t) => (<button_1.Button key={t.status} size="sm" variant={t.variant ?? 'default'} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: t.status })}>
                {t.label}
              </button_1.Button>))}
          </div>}/>

      {setStatus.isError && (<p className="mb-4 text-sm text-destructive">
          {setStatus.error instanceof api_client_1.ApiError ? setStatus.error.message : 'Failed to update status'}
        </p>)}

      <card_1.Card className="mb-6">
        <card_1.CardContent className="flex flex-wrap items-center gap-4 p-4">
          <status_badge_1.StatusBadge status={prospect.status}/>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <lucide_react_1.Star className="h-3.5 w-3.5"/>
            Score: {prospect.score}
          </div>
          {prospect.email && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Mail className="h-3.5 w-3.5"/>
              {prospect.email}
            </div>)}
          {prospect.phone && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Phone className="h-3.5 w-3.5"/>
              {prospect.phone}
            </div>)}
        </card_1.CardContent>
      </card_1.Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <card_1.Card>
          <card_1.CardContent className="space-y-3 p-4">
            <h2 className="font-semibold">Application Details</h2>
            {prospect.address && (<div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <lucide_react_1.MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0"/>
                {prospect.address}
              </div>)}
            {prospect.employer && (<div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <lucide_react_1.Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0"/>
                <span>
                  {prospect.job_title ? `${prospect.job_title} at ` : ''}
                  {prospect.employer}
                  {prospect.tenure_months != null ? ` · ${prospect.tenure_months} months` : ''}
                </span>
              </div>)}
            {prospect.monthly_income != null && (<p className="text-sm text-muted-foreground">Monthly income: {(0, utils_1.formatMoney)(prospect.monthly_income)}</p>)}
            {prospect.desired_move_in && (<p className="text-sm text-muted-foreground">
                Desired move-in: {(0, utils_1.formatDate)(prospect.desired_move_in)}
                {prospect.stay_duration_months != null ? ` · ${prospect.stay_duration_months} months` : ''}
              </p>)}
            {prospect.move_reason && <p className="text-sm text-muted-foreground">Reason: {prospect.move_reason}</p>}
            {prospect.source && <p className="text-sm text-muted-foreground">Source: {prospect.source}</p>}
          </card_1.CardContent>
        </card_1.Card>

        <card_1.Card>
          <card_1.CardContent className="space-y-3 p-4">
            <h2 className="font-semibold">Other</h2>
            {prospect.vehicle && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <lucide_react_1.Car className="h-3.5 w-3.5 shrink-0"/>
                {prospect.vehicle}
                {prospect.plate ? ` · ${prospect.plate}` : ''}
              </div>)}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Cat className="h-3.5 w-3.5 shrink-0"/>
              Pets: {prospect.pets ? 'Yes' : 'No'} · Smoker: {prospect.smoker ? 'Yes' : 'No'}
            </div>
            {prospect.dob && <p className="text-sm text-muted-foreground">Date of birth: {(0, utils_1.formatDate)(prospect.dob)}</p>}
            <p className="text-sm text-muted-foreground">Applied: {(0, utils_1.formatDate)(prospect.created_at)}</p>
          </card_1.CardContent>
        </card_1.Card>
      </div>
    </div>);
}
//# sourceMappingURL=page.js.map