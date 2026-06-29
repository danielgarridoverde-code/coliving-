"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PenaltiesPage;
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
const badge_1 = require("@/components/ui/badge");
const textarea_1 = require("@/components/ui/textarea");
const select_1 = require("@/components/ui/select");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/compliance/hooks");
const hooks_2 = require("@/features/contracts/hooks");
const hooks_3 = require("@/features/files/hooks");
const compliance_1 = require("@/types/compliance");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const STATUSES = ['ALL', ...compliance_1.PENALTY_STATUSES];
const penaltySchema = zod_2.z.object({
    contract_id: zod_2.z.string().min(1, 'Contract is required'),
    type: zod_2.z.enum(compliance_1.PENALTY_TYPES),
    amount: zod_2.z.coerce.number().positive('Amount must be greater than zero'),
    reason: zod_2.z.string().min(1, 'Reason is required'),
    evidence_file_id: zod_2.z.string().min(1, 'Evidence file is required'),
});
function CreatePenaltyDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createPenalty = (0, hooks_1.useCreatePenalty)();
    const { data: contracts } = (0, hooks_2.useContracts)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(penaltySchema),
        defaultValues: { contract_id: '', type: 'OTHER', amount: 0, reason: '', evidence_file_id: '' },
    });
    const selectedContractId = watch('contract_id');
    const selectedContract = contracts?.find((c) => c.id === selectedContractId);
    const residentId = selectedContract?.resident_id ?? '';
    const { data: files } = (0, hooks_3.useFiles)('RESIDENT', residentId);
    const onSubmit = (values) => {
        const contract = contracts?.find((c) => c.id === values.contract_id);
        if (!contract)
            return;
        createPenalty.mutate({
            contract_id: values.contract_id,
            resident_id: contract.resident_id,
            type: values.type,
            amount: values.amount,
            reason: values.reason,
            evidence_file_id: values.evidence_file_id,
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
          New Penalty
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent className="max-w-xl">
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Penalty</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Contract</label_1.Label>
            <select_1.Select value={watch('contract_id')} onValueChange={(v) => {
            setValue('contract_id', v);
            setValue('evidence_file_id', '');
        }}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a contract"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {contracts?.map((c) => (<select_1.SelectItem key={c.id} value={c.id}>
                    {c.contract_number} ({c.status})
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.contract_id && <p className="text-sm text-destructive">{errors.contract_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label>Type</label_1.Label>
              <select_1.Select value={watch('type')} onValueChange={(v) => setValue('type', v)}>
                <select_1.SelectTrigger>
                  <select_1.SelectValue />
                </select_1.SelectTrigger>
                <select_1.SelectContent>
                  {compliance_1.PENALTY_TYPES.map((t) => (<select_1.SelectItem key={t} value={t}>
                      {t}
                    </select_1.SelectItem>))}
                </select_1.SelectContent>
              </select_1.Select>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="amount">Amount</label_1.Label>
              <input_1.Input id="amount" type="number" step="0.01" {...register('amount')}/>
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label>Evidence File</label_1.Label>
            <select_1.Select value={watch('evidence_file_id')} onValueChange={(v) => setValue('evidence_file_id', v)} disabled={!residentId}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder={residentId ? 'Select a file' : 'Select a contract first'}/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {files?.map((f) => (<select_1.SelectItem key={f.id} value={f.id}>
                    {f.file_name ?? f.file_url}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.evidence_file_id && <p className="text-sm text-destructive">{errors.evidence_file_id.message}</p>}
            {residentId && files?.length === 0 && (<p className="text-xs text-muted-foreground">No files for this resident yet — upload one on the Files page first.</p>)}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="reason">Reason</label_1.Label>
            <textarea_1.Textarea id="reason" rows={3} {...register('reason')}/>
            {errors.reason && <p className="text-sm text-destructive">{errors.reason.message}</p>}
          </div>
          {createPenalty.isError && (<p className="text-sm text-destructive">
              {createPenalty.error instanceof api_client_1.ApiError ? createPenalty.error.message : 'Failed to create penalty'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createPenalty.isPending}>
              {createPenalty.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function PenaltiesPage() {
    const [statusFilter, setStatusFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.usePenalties)(statusFilter === 'ALL' ? undefined : statusFilter);
    const setStatus = (0, hooks_1.useSetPenaltyStatus)();
    return (<div>
      <page_header_1.PageHeader title="Penalties" description="Financial penalties charged to residents for rule violations" actions={<CreatePenaltyDialog />}/>

      <tabs_1.Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v)} className="mb-4">
        <tabs_1.TabsList>
          {STATUSES.map((s) => (<tabs_1.TabsTrigger key={s} value={s}>
              {s}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No penalties" description="Penalties charged to residents will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((p) => (<card_1.Card key={p.id}>
              <card_1.CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <lucide_react_1.ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"/>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{(0, utils_1.formatMoney)(p.amount)}</p>
                      <badge_1.Badge variant="outline">{p.type.replace(/_/g, ' ')}</badge_1.Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{p.reason}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {`${p.resident_first_name ?? ''} ${p.resident_last_name ?? ''}`.trim() || p.resident_id}
                      {p.contract_number ? ` · ${p.contract_number}` : ''}
                      {p.property_name ? ` · ${p.property_name}` : ''}
                      {p.room_name ? ` · ${p.room_name}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">{(0, utils_1.formatDate)(p.created_at)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <status_badge_1.StatusBadge status={p.status}/>
                  <select_1.Select value={p.status} onValueChange={(v) => setStatus.mutate({ id: p.id, status: v })} disabled={setStatus.isPending}>
                    <select_1.SelectTrigger className="h-8 w-36 text-xs">
                      <select_1.SelectValue />
                    </select_1.SelectTrigger>
                    <select_1.SelectContent>
                      {compliance_1.PENALTY_STATUSES.map((s) => (<select_1.SelectItem key={s} value={s}>
                          {s}
                        </select_1.SelectItem>))}
                    </select_1.SelectContent>
                  </select_1.Select>
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map