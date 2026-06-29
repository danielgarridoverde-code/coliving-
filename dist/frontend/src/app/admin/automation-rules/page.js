"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AutomationRulesPage;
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
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/automation/hooks");
const api_1 = require("@/features/automation/api");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
function isValidJson(value) {
    try {
        JSON.parse(value);
        return true;
    }
    catch {
        return false;
    }
}
const ruleSchema = zod_2.z.object({
    name: zod_2.z.string().min(1, 'Name is required'),
    trigger_type: zod_2.z.enum(api_1.TRIGGER_TYPES),
    trigger_definition: zod_2.z.string().refine(isValidJson, 'Must be valid JSON'),
    action_sequence: zod_2.z.string().refine(isValidJson, 'Must be valid JSON'),
});
function CreateRuleDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createRule = (0, hooks_1.useCreateAutomationRule)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(ruleSchema),
        defaultValues: {
            trigger_type: 'EVENT',
            trigger_definition: '{\n  "event": "ExampleEvent"\n}',
            action_sequence: '[\n  {"then": "send_notification", "channel": ["APP"]}\n]',
        },
    });
    const onSubmit = (values) => {
        createRule.mutate({
            name: values.name,
            trigger_type: values.trigger_type,
            trigger_definition: JSON.parse(values.trigger_definition),
            action_sequence: JSON.parse(values.action_sequence),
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
          New Rule
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent className="max-w-xl">
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Automation Rule</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="name">Name</label_1.Label>
              <input_1.Input id="name" {...register('name')}/>
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label>Trigger Type</label_1.Label>
              <select_1.Select value={watch('trigger_type')} onValueChange={(v) => setValue('trigger_type', v)}>
                <select_1.SelectTrigger>
                  <select_1.SelectValue />
                </select_1.SelectTrigger>
                <select_1.SelectContent>
                  {api_1.TRIGGER_TYPES.map((t) => (<select_1.SelectItem key={t} value={t}>
                      {t}
                    </select_1.SelectItem>))}
                </select_1.SelectContent>
              </select_1.Select>
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="trigger_definition">Trigger Definition (JSON)</label_1.Label>
            <textarea_1.Textarea id="trigger_definition" rows={3} className="font-mono text-sm" {...register('trigger_definition')}/>
            {errors.trigger_definition && <p className="text-sm text-destructive">{errors.trigger_definition.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="action_sequence">Action Sequence (JSON)</label_1.Label>
            <textarea_1.Textarea id="action_sequence" rows={5} className="font-mono text-sm" {...register('action_sequence')}/>
            {errors.action_sequence && <p className="text-sm text-destructive">{errors.action_sequence.message}</p>}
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
function RuleCard({ rule }) {
    const setActive = (0, hooks_1.useSetRuleActive)();
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold">{rule.name}</p>
          <div className="flex items-center gap-2">
            <status_badge_1.StatusBadge status={rule.trigger_type}/>
            <status_badge_1.StatusBadge status={rule.active ? 'ACTIVE' : 'INACTIVE'}/>
          </div>
        </div>
        <div className="grid gap-2 text-xs sm:grid-cols-2">
          <div>
            <p className="mb-1 text-muted-foreground">Trigger</p>
            <pre className="max-h-24 overflow-auto rounded-md bg-muted p-2">{JSON.stringify(rule.trigger_definition, null, 2)}</pre>
          </div>
          <div>
            <p className="mb-1 text-muted-foreground">Actions</p>
            <pre className="max-h-24 overflow-auto rounded-md bg-muted p-2">{JSON.stringify(rule.action_sequence, null, 2)}</pre>
          </div>
        </div>
        <button_1.Button size="sm" variant="outline" disabled={setActive.isPending} onClick={() => setActive.mutate({ id: rule.id, active: !rule.active })}>
          {rule.active ? 'Deactivate' : 'Activate'}
        </button_1.Button>
      </card_1.CardContent>
    </card_1.Card>);
}
function WorkflowInstancesList() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useWorkflowInstances)();
    if (isLoading)
        return <query_states_1.ListSkeleton />;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    if (!data || data.length === 0) {
        return <query_states_1.EmptyState title="No workflow runs yet" description="Automation rule executions will show up here."/>;
    }
    return (<div className="space-y-2">
      {data.map((instance) => (<card_1.Card key={instance.id}>
          <card_1.CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {instance.related_entity_type ?? 'Workflow'}
                {instance.related_entity_id ? ` · ${instance.related_entity_id}` : ''}
              </p>
              <p className="text-xs text-muted-foreground">
                Started {(0, utils_1.formatDate)(instance.started_at)}
                {instance.current_step ? ` · Step: ${instance.current_step}` : ''}
              </p>
            </div>
            <status_badge_1.StatusBadge status={instance.status}/>
          </card_1.CardContent>
        </card_1.Card>))}
    </div>);
}
function AutomationRulesPage() {
    const [tab, setTab] = (0, react_1.useState)('rules');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useAutomationRules)();
    return (<div>
      <page_header_1.PageHeader title="Automation Rules" description="Event- and schedule-driven workflow automation" actions={<CreateRuleDialog />}/>

      <tabs_1.Tabs value={tab} onValueChange={setTab} className="mb-4">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="rules">Rules</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="runs">Recent Runs</tabs_1.TabsTrigger>
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {tab === 'rules' && (<>
          {isLoading && <query_states_1.ListSkeleton />}
          {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
          {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No automation rules" description="Automation rules will show up here."/>)}
          {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2">
              {data.map((rule) => (<RuleCard key={rule.id} rule={rule}/>))}
            </div>)}
        </>)}

      {tab === 'runs' && <WorkflowInstancesList />}
    </div>);
}
//# sourceMappingURL=page.js.map