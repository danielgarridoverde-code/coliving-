"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssumptionsForm = AssumptionsForm;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const card_1 = require("@/components/ui/card");
const api_client_1 = require("@/lib/api-client");
const hooks_1 = require("@/features/finance/hooks");
const query_states_1 = require("@/components/data/query-states");
const schema = zod_2.z.object({
    max_ltv: zod_2.z.coerce.number().min(0).max(1),
    min_dscr: zod_2.z.coerce.number().min(0),
    interest_rate: zod_2.z.coerce.number().min(0).max(1),
    loan_term_months: zod_2.z.coerce.number().int().min(1),
    cash_flow_reserve_months: zod_2.z.coerce.number().min(0),
});
function AssumptionsForm() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useUnderwritingAssumptions)();
    const update = (0, hooks_1.useUpdateUnderwritingAssumptions)();
    const { register, handleSubmit, reset, formState: { errors, isDirty }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(schema) });
    (0, react_1.useEffect)(() => {
        if (data) {
            reset({
                max_ltv: Number(data.max_ltv),
                min_dscr: Number(data.min_dscr),
                interest_rate: Number(data.interest_rate),
                loan_term_months: Number(data.loan_term_months),
                cash_flow_reserve_months: Number(data.cash_flow_reserve_months),
            });
        }
    }, [data, reset]);
    if (isLoading)
        return <query_states_1.ListSkeleton rows={2}/>;
    if (isError)
        return <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>;
    const onSubmit = (values) => {
        update.mutate(values, { onSuccess: (saved) => reset({ ...values, ...saved, loan_term_months: Number(saved.loan_term_months) }) });
    };
    return (<card_1.Card>
      <card_1.CardContent className="p-4">
        <div className="mb-3 flex items-center gap-2 text-muted-foreground">
          <lucide_react_1.Settings2 className="h-4 w-4"/>
          <h2 className="text-sm font-semibold uppercase tracking-wide">Underwriting Assumptions</h2>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-2">
            <label_1.Label htmlFor="max_ltv">Max LTV</label_1.Label>
            <input_1.Input id="max_ltv" type="number" step="0.01" {...register('max_ltv')}/>
            {errors.max_ltv && <p className="text-sm text-destructive">{errors.max_ltv.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="min_dscr">Min DSCR</label_1.Label>
            <input_1.Input id="min_dscr" type="number" step="0.01" {...register('min_dscr')}/>
            {errors.min_dscr && <p className="text-sm text-destructive">{errors.min_dscr.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="interest_rate">Interest Rate</label_1.Label>
            <input_1.Input id="interest_rate" type="number" step="0.001" {...register('interest_rate')}/>
            {errors.interest_rate && <p className="text-sm text-destructive">{errors.interest_rate.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="loan_term_months">Loan Term (months)</label_1.Label>
            <input_1.Input id="loan_term_months" type="number" step="1" {...register('loan_term_months')}/>
            {errors.loan_term_months && <p className="text-sm text-destructive">{errors.loan_term_months.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="cash_flow_reserve_months">Cash Flow Reserve (months of opex)</label_1.Label>
            <input_1.Input id="cash_flow_reserve_months" type="number" step="0.5" {...register('cash_flow_reserve_months')}/>
            {errors.cash_flow_reserve_months && <p className="text-sm text-destructive">{errors.cash_flow_reserve_months.message}</p>}
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
            <button_1.Button type="submit" size="sm" disabled={update.isPending || !isDirty}>
              {update.isPending ? 'Recalculating…' : 'Apply Assumptions'}
            </button_1.Button>
            {update.isError && (<p className="text-sm text-destructive">
                {update.error instanceof api_client_1.ApiError ? update.error.message : 'Failed to update assumptions'}
              </p>)}
          </div>
        </form>
      </card_1.CardContent>
    </card_1.Card>);
}
//# sourceMappingURL=assumptions-form.js.map