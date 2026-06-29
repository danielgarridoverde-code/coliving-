"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = WarningsPage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const label_1 = require("@/components/ui/label");
const card_1 = require("@/components/ui/card");
const badge_1 = require("@/components/ui/badge");
const textarea_1 = require("@/components/ui/textarea");
const select_1 = require("@/components/ui/select");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/compliance/hooks");
const hooks_2 = require("@/features/residents/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const NO_RULE = 'NONE';
const LEVEL_VARIANTS = {
    1: 'secondary',
    2: 'warning',
    3: 'destructive',
};
const warningSchema = zod_2.z.object({
    resident_id: zod_2.z.string().min(1, 'Resident is required'),
    rule_id: zod_2.z.string(),
    description: zod_2.z.string().min(1, 'Description is required'),
});
function CreateWarningDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createWarning = (0, hooks_1.useCreateWarning)();
    const { data: residents } = (0, hooks_2.useResidents)();
    const { data: rules } = (0, hooks_1.useRules)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(warningSchema),
        defaultValues: { resident_id: '', rule_id: NO_RULE, description: '' },
    });
    const residentOptions = residents?.map((r) => ({ id: r.id, label: `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || r.id })) ?? [];
    const onSubmit = (values) => {
        createWarning.mutate({
            resident_id: values.resident_id,
            rule_id: values.rule_id === NO_RULE ? undefined : values.rule_id,
            description: values.description,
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
          New Warning
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Warning</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Resident</label_1.Label>
            <select_1.Select value={watch('resident_id')} onValueChange={(v) => setValue('resident_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a resident"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {residentOptions.map((r) => (<select_1.SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.resident_id && <p className="text-sm text-destructive">{errors.resident_id.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Rule (optional)</label_1.Label>
            <select_1.Select value={watch('rule_id')} onValueChange={(v) => setValue('rule_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="No specific rule"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value={NO_RULE}>No specific rule</select_1.SelectItem>
                {rules?.map((rule) => (<select_1.SelectItem key={rule.id} value={rule.id}>
                    {rule.type}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <textarea_1.Textarea id="description" rows={3} {...register('description')}/>
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          {createWarning.isError && (<p className="text-sm text-destructive">
              {createWarning.error instanceof api_client_1.ApiError ? createWarning.error.message : 'Failed to create warning'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createWarning.isPending}>
              {createWarning.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function WarningsPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useWarnings)();
    return (<div>
      <page_header_1.PageHeader title="Warnings" description="Escalating rule-violation warnings issued to residents" actions={<CreateWarningDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No warnings issued" description="Warnings issued to residents will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((w) => (<card_1.Card key={w.id}>
              <card_1.CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <lucide_react_1.AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"/>
                  <div className="min-w-0">
                    <p className="font-medium">{`${w.resident_first_name ?? ''} ${w.resident_last_name ?? ''}`.trim() || w.resident_id}</p>
                    {w.rule_type && (<p className="text-sm text-muted-foreground">
                        {w.rule_type}
                        {w.rule_description ? ` — ${w.rule_description}` : ''}
                      </p>)}
                    {w.description && <p className="text-sm text-muted-foreground">{w.description}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{(0, utils_1.formatDate)(w.created_at)}</p>
                  </div>
                </div>
                <badge_1.Badge variant={LEVEL_VARIANTS[w.level] ?? 'outline'} className="shrink-0">
                  Level {w.level}
                </badge_1.Badge>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map