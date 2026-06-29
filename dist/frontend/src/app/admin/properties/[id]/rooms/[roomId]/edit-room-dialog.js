"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.EditRoomDialog = EditRoomDialog;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const textarea_1 = require("@/components/ui/textarea");
const select_1 = require("@/components/ui/select");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/properties/hooks");
const api_client_1 = require("@/lib/api-client");
const schema = zod_2.z.object({
    name: zod_2.z.string().min(1, 'Name is required'),
    monthly_rent: zod_2.z.coerce.number().positive('Must be greater than 0'),
    deposit_amount: zod_2.z.coerce.number().min(0, 'Cannot be negative'),
    description: zod_2.z.string().optional(),
    sqm: zod_2.z.coerce.number().optional(),
    capacity: zod_2.z.coerce.number().int().optional(),
    status: zod_2.z.string(),
});
function EditRoomDialog({ room, propertyId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const updateRoom = (0, hooks_1.useUpdateRoom)(room.id, propertyId);
    const { register, handleSubmit, reset, setValue, watch, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(schema),
        defaultValues: {
            name: room.name,
            monthly_rent: Number(room.monthly_rent),
            deposit_amount: Number(room.deposit_amount),
            description: room.description ?? '',
            sqm: room.sqm ?? undefined,
            capacity: room.capacity ?? undefined,
            status: room.status,
        },
    });
    (0, react_1.useEffect)(() => {
        reset({
            name: room.name,
            monthly_rent: Number(room.monthly_rent),
            deposit_amount: Number(room.deposit_amount),
            description: room.description ?? '',
            sqm: room.sqm ?? undefined,
            capacity: room.capacity ?? undefined,
            status: room.status,
        });
    }, [room, reset]);
    const onSubmit = (values) => {
        updateRoom.mutate(values, { onSuccess: () => setOpen(false) });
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
          <dialog_1.DialogTitle>Edit Room</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="name">Name</label_1.Label>
            <input_1.Input id="name" {...register('name')}/>
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="monthly_rent">Monthly Rent</label_1.Label>
              <input_1.Input id="monthly_rent" type="number" step="0.01" {...register('monthly_rent')}/>
              {errors.monthly_rent && <p className="text-sm text-destructive">{errors.monthly_rent.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="deposit_amount">Deposit</label_1.Label>
              <input_1.Input id="deposit_amount" type="number" step="0.01" {...register('deposit_amount')}/>
              {errors.deposit_amount && <p className="text-sm text-destructive">{errors.deposit_amount.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="sqm">Size (m²)</label_1.Label>
              <input_1.Input id="sqm" type="number" step="0.1" {...register('sqm')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="capacity">Capacity</label_1.Label>
              <input_1.Input id="capacity" type="number" {...register('capacity')}/>
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="description">Description</label_1.Label>
            <textarea_1.Textarea id="description" {...register('description')}/>
          </div>
          <div className="space-y-2">
            <label_1.Label>Status</label_1.Label>
            <select_1.Select value={watch('status')} onValueChange={(v) => setValue('status', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue />
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value="AVAILABLE">Available</select_1.SelectItem>
                <select_1.SelectItem value="OCCUPIED">Occupied</select_1.SelectItem>
                <select_1.SelectItem value="MAINTENANCE">Maintenance</select_1.SelectItem>
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          {updateRoom.isError && (<p className="text-sm text-destructive">
              {updateRoom.error instanceof api_client_1.ApiError ? updateRoom.error.message : 'Failed to update room'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={updateRoom.isPending}>
              {updateRoom.isPending ? 'Saving…' : 'Save Changes'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
//# sourceMappingURL=edit-room-dialog.js.map