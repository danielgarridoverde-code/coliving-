"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PropertiesPage;
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const card_1 = require("@/components/ui/card");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/properties/hooks");
const api_client_1 = require("@/lib/api-client");
const propertySchema = zod_2.z.object({
    name: zod_2.z.string().min(1, 'Name is required'),
    address: zod_2.z.string().optional(),
    city: zod_2.z.string().optional(),
    state: zod_2.z.string().optional(),
    zip_code: zod_2.z.string().optional(),
    country: zod_2.z.string().optional(),
});
function CreatePropertyDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createProperty = (0, hooks_1.useCreateProperty)();
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(propertySchema) });
    const onSubmit = (values) => {
        createProperty.mutate(values, {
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
          New Property
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Property</dialog_1.DialogTitle>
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
          {createProperty.isError && (<p className="text-sm text-destructive">
              {createProperty.error instanceof api_client_1.ApiError ? createProperty.error.message : 'Failed to create property'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createProperty.isPending}>
              {createProperty.isPending ? 'Creating…' : 'Create Property'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function PropertiesPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useProperties)();
    return (<div>
      <page_header_1.PageHeader title="Properties" description="Manage your portfolio of coliving properties" actions={<CreatePropertyDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No properties yet" description="Create your first property to start managing rooms and residents."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((property) => (<link_1.default key={property.id} href={`/admin/properties/${property.id}`}>
              <card_1.Card className="transition-colors hover:bg-accent/50">
                <card_1.CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">{property.name}</p>
                      <status_badge_1.StatusBadge status={property.status}/>
                    </div>
                    {(property.city || property.address) && (<p className="mt-1 flex items-center gap-1 truncate text-sm text-muted-foreground">
                        <lucide_react_1.MapPin className="h-3.5 w-3.5 shrink-0"/>
                        {[property.address, property.city, property.state].filter(Boolean).join(', ')}
                      </p>)}
                  </div>
                  <lucide_react_1.ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground"/>
                </card_1.CardContent>
              </card_1.Card>
            </link_1.default>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map