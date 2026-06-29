'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { ApiError } from '@/lib/api-client';
import { useUnderwritingAssumptions, useUpdateUnderwritingAssumptions } from '@/features/finance/hooks';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';

const schema = z.object({
  max_ltv: z.coerce.number().min(0).max(1),
  min_dscr: z.coerce.number().min(0),
  interest_rate: z.coerce.number().min(0).max(1),
  loan_term_months: z.coerce.number().int().min(1),
  cash_flow_reserve_months: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof schema>;

export function AssumptionsForm() {
  const { data, isLoading, isError, error, refetch } = useUnderwritingAssumptions();
  const update = useUpdateUnderwritingAssumptions();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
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

  if (isLoading) return <ListSkeleton rows={2} />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  const onSubmit = (values: FormValues) => {
    update.mutate(values, {
      onSuccess: (saved) =>
        reset({
          max_ltv: Number(saved.max_ltv),
          min_dscr: Number(saved.min_dscr),
          interest_rate: Number(saved.interest_rate),
          loan_term_months: Number(saved.loan_term_months),
          cash_flow_reserve_months: Number(saved.cash_flow_reserve_months),
        }),
    });
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-3 flex items-center gap-2 text-muted-foreground">
          <Settings2 className="h-4 w-4" />
          <h2 className="text-sm font-semibold uppercase tracking-wide">Underwriting Assumptions</h2>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-2">
            <Label htmlFor="max_ltv">Max LTV</Label>
            <Input id="max_ltv" type="number" step="0.01" {...register('max_ltv')} />
            {errors.max_ltv && <p className="text-sm text-destructive">{errors.max_ltv.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="min_dscr">Min DSCR</Label>
            <Input id="min_dscr" type="number" step="0.01" {...register('min_dscr')} />
            {errors.min_dscr && <p className="text-sm text-destructive">{errors.min_dscr.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="interest_rate">Interest Rate</Label>
            <Input id="interest_rate" type="number" step="0.001" {...register('interest_rate')} />
            {errors.interest_rate && <p className="text-sm text-destructive">{errors.interest_rate.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="loan_term_months">Loan Term (months)</Label>
            <Input id="loan_term_months" type="number" step="1" {...register('loan_term_months')} />
            {errors.loan_term_months && <p className="text-sm text-destructive">{errors.loan_term_months.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cash_flow_reserve_months">Cash Flow Reserve (months of opex)</Label>
            <Input id="cash_flow_reserve_months" type="number" step="0.5" {...register('cash_flow_reserve_months')} />
            {errors.cash_flow_reserve_months && <p className="text-sm text-destructive">{errors.cash_flow_reserve_months.message}</p>}
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
            <Button type="submit" size="sm" disabled={update.isPending || !isDirty}>
              {update.isPending ? 'Recalculating…' : 'Apply Assumptions'}
            </Button>
            {update.isError && (
              <p className="text-sm text-destructive">
                {update.error instanceof ApiError ? update.error.message : 'Failed to update assumptions'}
              </p>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
