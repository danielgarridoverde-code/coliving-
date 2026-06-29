"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateSaleScenarioDialog = CreateSaleScenarioDialog;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance/hooks");
const api_client_1 = require("@/lib/api-client");
const schema = zod_2.z.object({
    scenario_date: zod_2.z.string().min(1, 'Date is required'),
    hypothetical_sale_price: zod_2.z.coerce.number().positive('Must be greater than 0'),
    selling_costs: zod_2.z.coerce.number().min(0).optional(),
    mortgage_payoff: zod_2.z.coerce.number().min(0).optional(),
    capital_gains_tax_estimate: zod_2.z.coerce.number().min(0).optional(),
});
function CreateSaleScenarioDialog({ propertyId, defaultPrice }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createScenario = (0, hooks_1.useCreateSaleScenario)(propertyId);
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(schema),
        defaultValues: {
            scenario_date: new Date().toISOString().slice(0, 10),
            hypothetical_sale_price: defaultPrice,
        },
    });
    const onSubmit = (values) => {
        createScenario.mutate(values, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm" variant="outline">
          <lucide_react_1.Calculator className="mr-2 h-4 w-4"/>
          New Sale Scenario
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Sale Scenario</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="scenario_date">Scenario Date</label_1.Label>
            <input_1.Input id="scenario_date" type="date" {...register('scenario_date')}/>
            {errors.scenario_date && <p className="text-sm text-destructive">{errors.scenario_date.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="hypothetical_sale_price">Hypothetical Sale Price</label_1.Label>
            <input_1.Input id="hypothetical_sale_price" type="number" step="0.01" {...register('hypothetical_sale_price')}/>
            {errors.hypothetical_sale_price && <p className="text-sm text-destructive">{errors.hypothetical_sale_price.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="selling_costs">Selling Costs</label_1.Label>
              <input_1.Input id="selling_costs" type="number" step="0.01" {...register('selling_costs')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="mortgage_payoff">Mortgage Payoff</label_1.Label>
              <input_1.Input id="mortgage_payoff" type="number" step="0.01" {...register('mortgage_payoff')}/>
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="capital_gains_tax_estimate">Capital Gains Tax Estimate</label_1.Label>
            <input_1.Input id="capital_gains_tax_estimate" type="number" step="0.01" {...register('capital_gains_tax_estimate')}/>
          </div>
          {createScenario.isError && (<p className="text-sm text-destructive">
              {createScenario.error instanceof api_client_1.ApiError ? createScenario.error.message : 'Failed to create scenario'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createScenario.isPending}>
              {createScenario.isPending ? 'Calculating…' : 'Calculate'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
//# sourceMappingURL=create-sale-scenario-dialog.js.map