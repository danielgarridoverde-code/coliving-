"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = FilesPage;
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
const select_1 = require("@/components/ui/select");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/files/hooks");
const api_1 = require("@/features/files/api");
const hooks_2 = require("@/features/properties/hooks");
const hooks_3 = require("@/features/residents/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const fileSchema = zod_2.z.object({
    file_name: zod_2.z.string().optional(),
    file_url: zod_2.z.string().min(1, 'URL is required'),
    file_type: zod_2.z.string().optional(),
});
function UploadFileDialog({ entityType, entityId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const uploadFile = (0, hooks_1.useUploadFile)();
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(fileSchema),
    });
    const onSubmit = (values) => {
        uploadFile.mutate({
            entity_type: entityType,
            entity_id: entityId,
            file_name: values.file_name || undefined,
            file_url: values.file_url,
            file_type: values.file_type || undefined,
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
          Add File
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Add File</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="file_name">Name (optional)</label_1.Label>
            <input_1.Input id="file_name" {...register('file_name')}/>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="file_url">URL</label_1.Label>
            <input_1.Input id="file_url" placeholder="https://…" {...register('file_url')}/>
            {errors.file_url && <p className="text-sm text-destructive">{errors.file_url.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="file_type">Type (optional)</label_1.Label>
            <input_1.Input id="file_type" placeholder="application/pdf" {...register('file_type')}/>
          </div>
          {uploadFile.isError && (<p className="text-sm text-destructive">
              {uploadFile.error instanceof api_client_1.ApiError ? uploadFile.error.message : 'Failed to add file'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={uploadFile.isPending}>
              {uploadFile.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function FilesPage() {
    const [entityType, setEntityType] = (0, react_1.useState)('');
    const [entityId, setEntityId] = (0, react_1.useState)('');
    const { data: properties } = (0, hooks_2.useProperties)();
    const { data: residents } = (0, hooks_3.useResidents)();
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useFiles)(entityType, entityId);
    const propertyOptions = properties?.map((p) => ({ id: p.id, label: p.name })) ?? [];
    const residentOptions = residents?.map((r) => ({ id: r.id, label: `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || r.id })) ?? [];
    const entityOptions = entityType === 'PROPERTY' ? propertyOptions : entityType === 'RESIDENT' ? residentOptions : [];
    return (<div>
      <page_header_1.PageHeader title="Files" description="Documents and files attached to properties and residents" actions={entityType && entityId ? <UploadFileDialog entityType={entityType} entityId={entityId}/> : undefined}/>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="w-48">
          <select_1.Select value={entityType} onValueChange={(v) => {
            setEntityType(v);
            setEntityId('');
        }}>
            <select_1.SelectTrigger>
              <select_1.SelectValue placeholder="Entity type"/>
            </select_1.SelectTrigger>
            <select_1.SelectContent>
              {api_1.FILE_ENTITY_TYPES.map((t) => (<select_1.SelectItem key={t} value={t}>
                  {t}
                </select_1.SelectItem>))}
            </select_1.SelectContent>
          </select_1.Select>
        </div>
        <div className="w-64">
          <select_1.Select value={entityId} onValueChange={setEntityId} disabled={!entityType}>
            <select_1.SelectTrigger>
              <select_1.SelectValue placeholder={entityType ? `Select a ${entityType.toLowerCase()}` : 'Select entity type first'}/>
            </select_1.SelectTrigger>
            <select_1.SelectContent>
              {entityOptions.map((e) => (<select_1.SelectItem key={e.id} value={e.id}>
                  {e.label}
                </select_1.SelectItem>))}
            </select_1.SelectContent>
          </select_1.Select>
        </div>
      </div>

      {(!entityType || !entityId) && (<query_states_1.EmptyState title="Select an entity" description="Choose an entity type and entity above to view its files."/>)}

      {entityType && entityId && isLoading && <query_states_1.ListSkeleton />}
      {entityType && entityId && isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {entityType && entityId && !isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No files" description="Files attached to this entity will show up here."/>)}

      {entityType && entityId && !isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((f) => (<card_1.Card key={f.id}>
              <card_1.CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <lucide_react_1.FileText className="h-4 w-4 shrink-0 text-muted-foreground"/>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{f.file_name ?? f.file_url}</p>
                    <p className="text-xs text-muted-foreground">{(0, utils_1.formatDate)(f.uploaded_at)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {f.file_type && <badge_1.Badge variant="outline">{f.file_type}</badge_1.Badge>}
                  <a href={f.file_url} target="_blank" rel="noopener noreferrer">
                    <button_1.Button size="sm" variant="outline">
                      <lucide_react_1.ExternalLink className="h-3.5 w-3.5"/>
                    </button_1.Button>
                  </a>
                </div>
              </card_1.CardContent>
            </card_1.Card>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map