"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SaleScenariosPage;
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
const saleScenarioSchema = zod_2.z.object({
    hypothetical_sale_price: zod_2.z.coerce.number().positive('Sale price must be greater than zero'),
    selling_costs: zod_2.z.coerce.number().min(0).optional(),
    mortgage_payoff: zod_2.z.coerce.number().min(0).optional(),
    capital_gains_tax_estimate: zod_2.z.coerce.number().min(0).optional(),
    scenario_date: zod_2.z.string().optional(),
});
function CreateSaleScenarioDialog({ propertyId }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createSaleScenario = (0, hooks_1.useCreateSaleScenario)(propertyId);
    const { register, handleSubmit, reset, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(saleScenarioSchema),
        defaultValues: {
            scenario_date: new Date().toISOString().slice(0, 10),
        },
    });
    const onSubmit = (values) => {
        createSaleScenario.mutate({
            hypothetical_sale_price: values.hypothetical_sale_price,
            selling_costs: values.selling_costs,
            mortgage_payoff: values.mortgage_payoff,
            capital_gains_tax_estimate: values.capital_gains_tax_estimate,
            scenario_date: values.scenario_date || undefined,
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
          New Sale Scenario
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Sale Scenario</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="hypothetical_sale_price">Hypothetical Sale Price</label_1.Label>
              <input_1.Input id="hypothetical_sale_price" type="number" step="0.01" {...register('hypothetical_sale_price')}/>
              {errors.hypothetical_sale_price && <p className="text-sm text-destructive">{errors.hypothetical_sale_price.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="scenario_date">Scenario Date</label_1.Label>
              <input_1.Input id="scenario_date" type="date" {...register('scenario_date')}/>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="selling_costs">Selling Costs</label_1.Label>
              <input_1.Input id="selling_costs" type="number" step="0.01" {...register('selling_costs')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="mortgage_payoff">Mortgage Payoff</label_1.Label>
              <input_1.Input id="mortgage_payoff" type="number" step="0.01" {...register('mortgage_payoff')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="capital_gains_tax_estimate">Capital Gains Tax</label_1.Label>
              <input_1.Input id="capital_gains_tax_estimate" type="number" step="0.01" {...register('capital_gains_tax_estimate')}/>
            </div>
          </div>
          {createSaleScenario.isError && (<p className="text-sm text-destructive">
              {createSaleScenario.error instanceof api_client_1.ApiError ? createSaleScenario.error.message : 'Failed to create sale scenario'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createSaleScenario.isPending}>
              {createSaleScenario.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function SaleScenariosPage() {
    const { data: properties } = (0, hooks_2.useProperties)();
    const [propertyId, setPropertyId] = (0, react_1.useState)('');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useSaleScenarios)(propertyId);
    return (<div>
      <page_header_1.PageHeader title="Sale Scenarios" description="What-if analysis for hypothetical property sales" actions={propertyId ? <CreateSaleScenarioDialog propertyId={propertyId}/> : undefined}/>

      <div className="mb-4 max-w-xs">
        <select_1.Select value={propertyId} onValueChange={setPropertyId}>
          <select_1.SelectTrigger>
            <select_1.SelectValue placeholder="Select a property"/>
          </select_1.SelectTrigger>
          <select_1.SelectContent>
            {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                {p.name}
              </select_1.SelectItem>))}
          </select_1.SelectContent>
        </select_1.Select>
      </div>

      {!propertyId && <query_states_1.EmptyState title="Select a property" description="Choose a property above to model hypothetical sale scenarios."/>}

      {propertyId && isLoading && <query_states_1.ListSkeleton />}
      {propertyId && isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {propertyId && !isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No sale scenarios" description="Hypothetical sale scenarios for this property will show up here."/>)}

      {propertyId && !isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((s) => {
                const gain = Number(s.realized_gain_loss);
                return (<card_1.Card key={s.id}>
                <card_1.CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-lg font-semibold">{(0, utils_1.formatMoney)(s.hypothetical_sale_price)}</p>
                    <span className="text-sm text-muted-foreground">{(0, utils_1.formatDate)(s.scenario_date)}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Selling Costs</dt>
                      <dd>{(0, utils_1.formatMoney)(s.selling_costs)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Mortgage Payoff</dt>
                      <dd>{(0, utils_1.formatMoney)(s.mortgage_payoff)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Capital Gains Tax</dt>
                      <dd>{(0, utils_1.formatMoney)(s.capital_gains_tax_estimate)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Net Proceeds</dt>
                      <dd className="font-semibold">{(0, utils_1.formatMoney)(s.net_proceeds)}</dd>
                    </div>
                  </dl>
                  <div className="flex items-center gap-2 pt-1">
                    {gain >= 0 ? <lucide_react_1.TrendingUp className="h-4 w-4 text-success"/> : <lucide_react_1.TrendingDown className="h-4 w-4 text-destructive"/>}
                    <span className={`font-semibold ${gain >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {(0, utils_1.formatMoney)(s.realized_gain_loss)} {gain >= 0 ? 'gain' : 'loss'}
                    </span>
                  </div>
                </card_1.CardContent>
              </card_1.Card>);
            })}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map