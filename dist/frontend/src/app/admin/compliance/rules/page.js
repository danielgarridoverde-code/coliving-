"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RulesPage;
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
const textarea_1 = require("@/components/ui/textarea");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/compliance/hooks");
const api_client_1 = require("@/lib/api-client");
const ruleSchema = zod_2.z.object({
    type: zod_2.z.string().min(1, 'Type is required'),
    description: zod_2.z.string().min(1, 'Description is required'),
});
function CreateRuleDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createRule = (0, hooks_1.useCreateRule)();
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(ruleSchema) });
    const onSubmit = (values) => {
        createRule.mutate(values, {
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
          New Rule
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Compliance Rule</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="type">Type</label_1.Label>
            <input_1.Input id="type" placeholder="e.g. QUIET_HOURS" {...register('type')}/>
            {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <textarea_1.Textarea id="description" rows={3} {...register('description')}/>
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          {createRule.isError && (<p className="text-sm text-destructive">
              {createRule.error instanceof api_client_1.ApiError ? createRule.error.message : 'Failed to create rule'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createRule.isPending}>
              {createRule.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function RulesPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useRules)();
    return (<div>
      <page_header_1.PageHeader title="Rules" description="House rules referenced by warnings and penalties" actions={<CreateRuleDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No rules defined" description="House rules will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2">
          {data.map((rule) => (<card_1.Card key={rule.id}>
              <card_1.CardContent className="flex items-start gap-3 p-4">
                <lucide_react_1.ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"/>
                <div className="min-w-0">
                  <p className="font-semibold">{rule.type}</p>
                  <p className="text-sm text-muted-foreground">{rule.description}</p>
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map