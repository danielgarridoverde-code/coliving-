"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AcquisitionsPage;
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
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance/hooks");
const hooks_2 = require("@/features/properties/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const acquisitionSchema = zod_2.z.object({
    property_id: zod_2.z.string().min(1, 'Property is required'),
    acquisition_date: zod_2.z.string().min(1, 'Acquisition date is required'),
    acquisition_price: zod_2.z.coerce.number().positive('Price must be greater than zero'),
    closing_costs: zod_2.z.coerce.number().min(0).optional(),
    initial_renovation_cost: zod_2.z.coerce.number().min(0).optional(),
});
function CreateAcquisitionDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: properties } = (0, hooks_2.useProperties)();
    const createAcquisition = (0, hooks_1.useCreateAcquisition)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(acquisitionSchema),
        defaultValues: {
            acquisition_date: new Date().toISOString().slice(0, 10),
        },
    });
    const onSubmit = (values) => {
        createAcquisition.mutate({
            property_id: values.property_id,
            acquisition_date: values.acquisition_date,
            acquisition_price: values.acquisition_price,
            closing_costs: values.closing_costs,
            initial_renovation_cost: values.initial_renovation_cost,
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
          Record Acquisition
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Record Acquisition</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Property</label_1.Label>
            <select_1.Select value={watch('property_id') ?? ''} onValueChange={(v) => setValue('property_id', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a property"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.property_id && <p className="text-sm text-destructive">{errors.property_id.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="acquisition_date">Acquisition Date</label_1.Label>
            <input_1.Input id="acquisition_date" type="date" {...register('acquisition_date')}/>
            {errors.acquisition_date && <p className="text-sm text-destructive">{errors.acquisition_date.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="acquisition_price">Acquisition Price</label_1.Label>
            <input_1.Input id="acquisition_price" type="number" step="0.01" {...register('acquisition_price')}/>
            {errors.acquisition_price && <p className="text-sm text-destructive">{errors.acquisition_price.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="closing_costs">Closing Costs (optional)</label_1.Label>
              <input_1.Input id="closing_costs" type="number" step="0.01" {...register('closing_costs')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="initial_renovation_cost">Initial Renovation (optional)</label_1.Label>
              <input_1.Input id="initial_renovation_cost" type="number" step="0.01" {...register('initial_renovation_cost')}/>
            </div>
          </div>
          {createAcquisition.isError && (<p className="text-sm text-destructive">
              {createAcquisition.error instanceof api_client_1.ApiError ? createAcquisition.error.message : 'Failed to record acquisition'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createAcquisition.isPending}>
              {createAcquisition.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function AcquisitionCard({ acquisition }) {
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <lucide_react_1.Building2 className="h-4 w-4 text-muted-foreground"/>
          <p className="font-semibold">{acquisition.property_name ?? 'Property'}</p>
        </div>
        <p className="text-sm text-muted-foreground">Acquired {(0, utils_1.formatDate)(acquisition.acquisition_date)}</p>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Purchase Price</dt>
            <dd>{(0, utils_1.formatMoney)(acquisition.acquisition_price)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Closing Costs</dt>
            <dd>{(0, utils_1.formatMoney)(acquisition.closing_costs)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Initial Renovation</dt>
            <dd>{(0, utils_1.formatMoney)(acquisition.initial_renovation_cost)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Total Initial Investment</dt>
            <dd className="font-semibold">{(0, utils_1.formatMoney)(acquisition.total_initial_investment)}</dd>
          </div>
        </dl>
      </card_1.CardContent>
    </card_1.Card>);
}
function AcquisitionsPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useAcquisitions)();
    return (<div>
      <page_header_1.PageHeader title="Acquisitions" description="Properties acquired and their initial investment basis" actions={<CreateAcquisitionDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No acquisitions recorded" description="Recorded property acquisitions will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((acquisition) => (<AcquisitionCard key={acquisition.id} acquisition={acquisition}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map