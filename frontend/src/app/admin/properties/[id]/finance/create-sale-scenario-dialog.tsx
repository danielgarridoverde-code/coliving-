'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useCreateSaleScenario } from '@/features/finance/hooks';
import { ApiError } from '@/lib/api-client';

const schema = z.object({
  scenario_date: z.string().min(1, 'Date is required'),
  hypothetical_sale_price: z.coerce.number().positive('Must be greater than 0'),
  selling_costs: z.coerce.number().min(0).optional(),
  mortgage_payoff: z.coerce.number().min(0).optional(),
  capital_gains_tax_estimate: z.coerce.number().min(0).optional(),
});

type FormValues = z.infer<typeof schema>;

export function CreateSaleScenarioDialog({ propertyId, defaultPrice }: { propertyId: string; defaultPrice?: number }) {
  const [open, setOpen] = useState(false);
  const createScenario = useCreateSaleScenario(propertyId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      scenario_date: new Date().toISOString().slice(0, 10),
      hypothetical_sale_price: defaultPrice,
    },
  });

  const onSubmit = (values: FormValues) => {
    createScenario.mutate(values, {
      onSuccess: () => {
        reset();
        setOpen(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Calculator className="mr-2 h-4 w-4" />
          New Sale Scenario
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Sale Scenario</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scenario_date">Scenario Date</Label>
            <Input id="scenario_date" type="date" {...register('scenario_date')} />
            {errors.scenario_date && <p className="text-sm text-destructive">{errors.scenario_date.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="hypothetical_sale_price">Hypothetical Sale Price</Label>
            <Input id="hypothetical_sale_price" type="number" step="0.01" {...register('hypothetical_sale_price')} />
            {errors.hypothetical_sale_price && <p className="text-sm text-destructive">{errors.hypothetical_sale_price.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="selling_costs">Selling Costs</Label>
              <Input id="selling_costs" type="number" step="0.01" {...register('selling_costs')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mortgage_payoff">Mortgage Payoff</Label>
              <Input id="mortgage_payoff" type="number" step="0.01" {...register('mortgage_payoff')} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="capital_gains_tax_estimate">Capital Gains Tax Estimate</Label>
            <Input id="capital_gains_tax_estimate" type="number" step="0.01" {...register('capital_gains_tax_estimate')} />
          </div>
          {createScenario.isError && (
            <p className="text-sm text-destructive">
              {createScenario.error instanceof ApiError ? createScenario.error.message : 'Failed to create scenario'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createScenario.isPending}>
              {createScenario.isPending ? 'Calculating…' : 'Calculate'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
