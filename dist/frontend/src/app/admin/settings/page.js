"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SettingsPage;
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
const hooks_1 = require("@/features/settings/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const COMPANY_SCOPE = 'COMPANY';
function isValidJson(value) {
    try {
        JSON.parse(value);
        return true;
    }
    catch {
        return false;
    }
}
const settingSchema = zod_2.z.object({
    key: zod_2.z.string().min(1, 'Key is required'),
    value: zod_2.z.string().refine(isValidJson, 'Must be valid JSON'),
});
function SettingDialog({ setting, trigger }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const upsertSetting = (0, hooks_1.useUpsertSetting)();
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(settingSchema),
        defaultValues: {
            key: setting?.key ?? '',
            value: JSON.stringify(setting?.value ?? {}, null, 2),
        },
    });
    const onSubmit = (values) => {
        upsertSetting.mutate({
            scope_type: COMPANY_SCOPE,
            key: values.key,
            value: JSON.parse(values.value),
        }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>{trigger}</dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>{setting ? 'Edit Setting' : 'New Setting'}</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="key">Key</label_1.Label>
            <input_1.Input id="key" className="font-mono" disabled={!!setting} {...register('key')}/>
            {errors.key && <p className="text-sm text-destructive">{errors.key.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="value">Value (JSON)</label_1.Label>
            <textarea_1.Textarea id="value" rows={8} className="font-mono text-sm" {...register('value')}/>
            {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
          </div>
          {upsertSetting.isError && (<p className="text-sm text-destructive">
              {upsertSetting.error instanceof api_client_1.ApiError ? upsertSetting.error.message : 'Failed to save setting'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={upsertSetting.isPending}>
              {upsertSetting.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function SettingsPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useSettings)(COMPANY_SCOPE);
    return (<div>
      <page_header_1.PageHeader title="Settings" description="Company-wide configuration values" actions={<SettingDialog trigger={<button_1.Button size="sm">
                <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
                New Setting
              </button_1.Button>}/>}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No settings configured" description="Company-wide configuration values will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-3">
          {data.map((setting) => (<card_1.Card key={setting.id}>
              <card_1.CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-sm font-semibold">{setting.key}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Updated {(0, utils_1.formatDate)(setting.updated_at)}</span>
                    <SettingDialog setting={setting} trigger={<button_1.Button size="sm" variant="outline">
                          <lucide_react_1.Pencil className="mr-2 h-3.5 w-3.5"/>
                          Edit
                        </button_1.Button>}/>
                  </div>
                </div>
                <pre className="max-h-40 overflow-auto rounded-md bg-muted p-2 text-xs">{JSON.stringify(setting.value, null, 2)}</pre>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map