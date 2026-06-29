"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.EditPropertyDialog = EditPropertyDialog;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const select_1 = require("@/components/ui/select");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/properties/hooks");
const api_client_1 = require("@/lib/api-client");
const schema = zod_2.z.object({
    name: zod_2.z.string().min(1, 'Name is required'),
    address: zod_2.z.string().optional(),
    city: zod_2.z.string().optional(),
    state: zod_2.z.string().optional(),
    zip_code: zod_2.z.string().optional(),
    country: zod_2.z.string().optional(),
    status: zod_2.z.string(),
});
function EditPropertyDialog({ property }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const updateProperty = (0, hooks_1.useUpdateProperty)(property.id);
    const { register, handleSubmit, reset, setValue, watch, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(schema),
        defaultValues: {
            name: property.name,
            address: property.address ?? '',
            city: property.city ?? '',
            state: property.state ?? '',
            zip_code: property.zip_code ?? '',
            country: property.country ?? '',
            status: property.status,
        },
    });
    (0, react_1.useEffect)(() => {
        reset({
            name: property.name,
            address: property.address ?? '',
            city: property.city ?? '',
            state: property.state ?? '',
            zip_code: property.zip_code ?? '',
            country: property.country ?? '',
            status: property.status,
        });
    }, [property, reset]);
    const onSubmit = (values) => {
        updateProperty.mutate(values, { onSuccess: () => setOpen(false) });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button variant="outline" size="sm">
          <lucide_react_1.Pencil className="mr-2 h-4 w-4"/>
          Edit
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Edit Property</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="name">Name</label_1.Label>
            <input_1.Input id="name" {...register('name')}/>
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="address">Address</label_1.Label>
            <input_1.Input id="address" {...register('address')}/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="city">City</label_1.Label>
              <input_1.Input id="city" {...register('city')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="state">State</label_1.Label>
              <input_1.Input id="state" {...register('state')}/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="zip_code">ZIP Code</label_1.Label>
              <input_1.Input id="zip_code" {...register('zip_code')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="country">Country</label_1.Label>
              <input_1.Input id="country" {...register('country')}/>
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label>Status</label_1.Label>
            <select_1.Select value={watch('status')} onValueChange={(v) => setValue('status', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue />
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value="ACTIVE">Active</select_1.SelectItem>
                <select_1.SelectItem value="INACTIVE">Inactive</select_1.SelectItem>
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          {updateProperty.isError && (<p className="text-sm text-destructive">
              {updateProperty.error instanceof api_client_1.ApiError ? updateProperty.error.message : 'Failed to update property'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={updateProperty.isPending}>
              {updateProperty.isPending ? 'Saving…' : 'Save Changes'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
//# sourceMappingURL=edit-property-dialog.js.map