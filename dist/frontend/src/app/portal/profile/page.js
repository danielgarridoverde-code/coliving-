"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalProfilePage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const card_1 = require("@/components/ui/card");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const select_1 = require("@/components/ui/select");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const api_1 = require("@/features/residents/api");
const hooks_1 = require("@/features/residents/hooks");
const contactSchema = zod_2.z.object({
    name: zod_2.z.string().min(1, 'Name is required'),
    phone: zod_2.z.string().min(1, 'Phone is required'),
    relationship: zod_2.z.string().optional(),
    is_primary: zod_2.z.boolean().optional(),
});
function EmergencyContactDialog({ residentId, contact, trigger, }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const create = (0, hooks_1.useCreateEmergencyContact)(residentId);
    const update = (0, hooks_1.useUpdateEmergencyContact)(residentId);
    const mutation = contact ? update : create;
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(contactSchema),
        defaultValues: contact
            ? { name: contact.name, phone: contact.phone, relationship: contact.relationship ?? '', is_primary: contact.is_primary }
            : { name: '', phone: '', relationship: '', is_primary: false },
    });
    const onSubmit = (values) => {
        const onSuccess = () => {
            setOpen(false);
            reset();
        };
        if (contact) {
            update.mutate({ contactId: contact.id, dto: values }, { onSuccess });
        }
        else {
            create.mutate(values, { onSuccess });
        }
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>{trigger}</dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>{contact ? 'Edit emergency contact' : 'Add emergency contact'}</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="name">Name</label_1.Label>
            <input_1.Input id="name" {...register('name')}/>
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="phone">Phone</label_1.Label>
            <input_1.Input id="phone" {...register('phone')}/>
            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="relationship">Relationship</label_1.Label>
            <input_1.Input id="relationship" placeholder="e.g. Parent, Sibling, Friend" {...register('relationship')}/>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-input" {...register('is_primary')}/>
            Primary contact
          </label>
          {mutation.isError && (<p className="text-sm text-destructive">
              {mutation.error instanceof api_client_1.ApiError ? mutation.error.message : 'Something went wrong'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
const vehicleSchema = zod_2.z.object({
    make: zod_2.z.string().optional(),
    model: zod_2.z.string().optional(),
    color: zod_2.z.string().optional(),
    license_plate: zod_2.z.string().min(1, 'License plate is required'),
});
function VehicleDialog({ residentId, vehicle, trigger, }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const create = (0, hooks_1.useCreateVehicle)(residentId);
    const update = (0, hooks_1.useUpdateVehicle)(residentId);
    const mutation = vehicle ? update : create;
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(vehicleSchema),
        defaultValues: vehicle
            ? { make: vehicle.make ?? '', model: vehicle.model ?? '', color: vehicle.color ?? '', license_plate: vehicle.license_plate }
            : { make: '', model: '', color: '', license_plate: '' },
    });
    const onSubmit = (values) => {
        const onSuccess = () => {
            setOpen(false);
            reset();
        };
        if (vehicle) {
            update.mutate({ vehicleId: vehicle.id, dto: values }, { onSuccess });
        }
        else {
            create.mutate(values, { onSuccess });
        }
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>{trigger}</dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>{vehicle ? 'Edit vehicle' : 'Add vehicle'}</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="make">Make</label_1.Label>
              <input_1.Input id="make" {...register('make')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="model">Model</label_1.Label>
              <input_1.Input id="model" {...register('model')}/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="color">Color</label_1.Label>
              <input_1.Input id="color" {...register('color')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="license_plate">License plate</label_1.Label>
              <input_1.Input id="license_plate" {...register('license_plate')}/>
              {errors.license_plate && <p className="text-sm text-destructive">{errors.license_plate.message}</p>}
            </div>
          </div>
          {mutation.isError && (<p className="text-sm text-destructive">
              {mutation.error instanceof api_client_1.ApiError ? mutation.error.message : 'Something went wrong'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
const documentSchema = zod_2.z.object({
    file_name: zod_2.z.string().optional(),
    file_url: zod_2.z.string().min(1, 'File URL is required'),
    file_type: zod_2.z.string().optional(),
    category: zod_2.z.string().optional(),
});
function UploadDocumentDialog({ residentId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const upload = (0, hooks_1.useUploadDocument)(residentId);
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(documentSchema),
        defaultValues: { file_name: '', file_url: '', file_type: '', category: 'UNCATEGORIZED' },
    });
    const onSubmit = (values) => {
        upload.mutate({
            ...values,
            file_name: values.file_name || undefined,
            file_type: values.file_type || undefined,
            category: values.category || undefined,
        }, {
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm">
          <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
          Upload document
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Upload document</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="file_url">File URL</label_1.Label>
            <input_1.Input id="file_url" placeholder="https://..." {...register('file_url')}/>
            {errors.file_url && <p className="text-sm text-destructive">{errors.file_url.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="file_name">File name</label_1.Label>
            <input_1.Input id="file_name" {...register('file_name')}/>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="file_type">File type</label_1.Label>
            <input_1.Input id="file_type" placeholder="e.g. application/pdf" {...register('file_type')}/>
          </div>
          <div className="space-y-2">
            <label_1.Label>Category</label_1.Label>
            <select_1.Select value={watch('category') ?? ''} onValueChange={(v) => setValue('category', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a category"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.RESIDENT_DOCUMENT_CATEGORIES.map((c) => (<select_1.SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          {upload.isError && (<p className="text-sm text-destructive">
              {upload.error instanceof api_client_1.ApiError ? upload.error.message : 'Failed to upload document'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={upload.isPending}>
              {upload.isPending ? 'Uploading…' : 'Upload'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function PortalProfilePage() {
    const profile = (0, hooks_1.useOwnProfile)();
    const residentId = profile.data?.resident.id ?? '';
    const contacts = (0, hooks_1.useEmergencyContacts)(residentId);
    const vehicles = (0, hooks_1.useVehicles)(residentId);
    const documents = (0, hooks_1.useDocuments)(residentId);
    const deleteContact = (0, hooks_1.useDeleteEmergencyContact)(residentId);
    const deleteVehicle = (0, hooks_1.useDeleteVehicle)(residentId);
    if (profile.isLoading)
        return <query_states_1.DetailSkeleton />;
    if (profile.isError || !profile.data)
        return <query_states_1.ErrorState error={profile.error} onRetry={() => profile.refetch()}/>;
    const { resident } = profile.data;
    const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Resident';
    return (<div>
      <page_header_1.PageHeader title="My Profile" description="Contact info, emergency contacts, vehicles, and documents"/>

      <card_1.Card className="mb-6">
        <card_1.CardContent className="flex flex-wrap items-center gap-4 p-4">
          <div className="font-semibold">{name}</div>
          <status_badge_1.StatusBadge status={resident.status}/>
          {resident.email && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Mail className="h-3.5 w-3.5"/>
              {resident.email}
            </div>)}
          {resident.phone && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Phone className="h-3.5 w-3.5"/>
              {resident.phone}
            </div>)}
          {resident.room_name && (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <lucide_react_1.Home className="h-3.5 w-3.5"/>
              {resident.property_name ? `${resident.property_name} · ` : ''}
              {resident.room_name}
            </div>)}
        </card_1.CardContent>
      </card_1.Card>

      <tabs_1.Tabs defaultValue="contacts">
        <tabs_1.TabsList>
          <tabs_1.TabsTrigger value="contacts">Emergency Contacts</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="vehicles">Vehicles</tabs_1.TabsTrigger>
          <tabs_1.TabsTrigger value="documents">Documents</tabs_1.TabsTrigger>
        </tabs_1.TabsList>

        <tabs_1.TabsContent value="contacts">
          <div className="mb-3 flex justify-end">
            <EmergencyContactDialog residentId={resident.id} trigger={<button_1.Button size="sm">
                  <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
                  Add contact
                </button_1.Button>}/>
          </div>
          {contacts.isLoading && <query_states_1.ListSkeleton rows={2}/>}
          {contacts.isError && <query_states_1.ErrorState error={contacts.error} onRetry={() => contacts.refetch()}/>}
          {!contacts.isLoading && !contacts.isError && (contacts.data?.length ?? 0) === 0 && (<query_states_1.EmptyState title="No emergency contacts" description="Add someone we can reach in case of an emergency."/>)}
          {!contacts.isLoading && contacts.data && contacts.data.length > 0 && (<div className="space-y-3">
              {contacts.data.map((c) => (<card_1.Card key={c.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <lucide_react_1.ShieldAlert className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {c.name}
                          {c.is_primary && <status_badge_1.StatusBadge status="PRIMARY" className="ml-2"/>}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {c.phone}
                          {c.relationship ? ` · ${c.relationship}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <EmergencyContactDialog residentId={resident.id} contact={c} trigger={<button_1.Button size="icon" variant="outline">
                            <lucide_react_1.Pencil className="h-4 w-4"/>
                          </button_1.Button>}/>
                      <button_1.Button size="icon" variant="outline" disabled={deleteContact.isPending} onClick={() => deleteContact.mutate(c.id)}>
                        <lucide_react_1.Trash2 className="h-4 w-4"/>
                      </button_1.Button>
                    </div>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="vehicles">
          <div className="mb-3 flex justify-end">
            <VehicleDialog residentId={resident.id} trigger={<button_1.Button size="sm">
                  <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
                  Add vehicle
                </button_1.Button>}/>
          </div>
          {vehicles.isLoading && <query_states_1.ListSkeleton rows={2}/>}
          {vehicles.isError && <query_states_1.ErrorState error={vehicles.error} onRetry={() => vehicles.refetch()}/>}
          {!vehicles.isLoading && !vehicles.isError && (vehicles.data?.length ?? 0) === 0 && (<query_states_1.EmptyState title="No vehicles" description="Add a vehicle so the front desk can recognize it on-site."/>)}
          {!vehicles.isLoading && vehicles.data && vehicles.data.length > 0 && (<div className="space-y-3">
              {vehicles.data.map((v) => (<card_1.Card key={v.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <lucide_react_1.Car className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{[v.make, v.model].filter(Boolean).join(' ') || 'Vehicle'}</p>
                        <p className="text-sm text-muted-foreground">
                          {v.license_plate}
                          {v.color ? ` · ${v.color}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <VehicleDialog residentId={resident.id} vehicle={v} trigger={<button_1.Button size="icon" variant="outline">
                            <lucide_react_1.Pencil className="h-4 w-4"/>
                          </button_1.Button>}/>
                      <button_1.Button size="icon" variant="outline" disabled={deleteVehicle.isPending} onClick={() => deleteVehicle.mutate(v.id)}>
                        <lucide_react_1.Trash2 className="h-4 w-4"/>
                      </button_1.Button>
                    </div>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>

        <tabs_1.TabsContent value="documents">
          <div className="mb-3 flex justify-end">
            <UploadDocumentDialog residentId={resident.id}/>
          </div>
          {documents.isLoading && <query_states_1.ListSkeleton rows={2}/>}
          {documents.isError && <query_states_1.ErrorState error={documents.error} onRetry={() => documents.refetch()}/>}
          {!documents.isLoading && !documents.isError && (documents.data?.length ?? 0) === 0 && (<query_states_1.EmptyState title="No documents" description="Upload identification, proof of income, or insurance documents."/>)}
          {!documents.isLoading && documents.data && documents.data.length > 0 && (<div className="space-y-3">
              {documents.data.map((d) => (<card_1.Card key={d.id}>
                  <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <lucide_react_1.FileText className="h-4 w-4 shrink-0 text-muted-foreground"/>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{d.file_name ?? 'Document'}</p>
                        <p className="text-sm text-muted-foreground">
                          {d.category?.replace(/_/g, ' ') ?? 'Uncategorized'} · {(0, utils_1.formatDate)(d.uploaded_at)}
                        </p>
                      </div>
                    </div>
                    <a href={d.file_url} target="_blank" rel="noreferrer">
                      <button_1.Button size="icon" variant="outline">
                        <lucide_react_1.Download className="h-4 w-4"/>
                      </button_1.Button>
                    </a>
                  </card_1.CardContent>
                </card_1.Card>))}
            </div>)}
        </tabs_1.TabsContent>
      </tabs_1.Tabs>
    </div>);
}
//# sourceMappingURL=page.js.map