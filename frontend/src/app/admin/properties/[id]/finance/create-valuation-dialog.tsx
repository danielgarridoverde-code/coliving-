'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useCreateValuation } from '@/features/finance/hooks';
import { ApiError } from '@/lib/api-client';

const schema = z.object({
  valuation_date: z.string().min(1, 'Date is required'),
  value: z.coerce.number().positive('Must be greater than 0'),
  source: z.string().min(1, 'Source is required'),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function CreateValuationDialog({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const createValuation = useCreateValuation(propertyId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = (values: FormValues) => {
    createValuation.mutate(values, {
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
          <Plus className="mr-2 h-4 w-4" />
          Add Valuation
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Valuation</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="valuation_date">Valuation Date</Label>
            <Input id="valuation_date" type="date" {...register('valuation_date')} />
            {errors.valuation_date && <p className="text-sm text-destructive">{errors.valuation_date.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="value">Value</Label>
            <Input id="value" type="number" step="0.01" {...register('value')} />
            {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <Input id="source" placeholder="ej. Avalúo, AVM, Estimado de corredor" {...register('source')} />
            {errors.source && <p className="text-sm text-destructive">{errors.source.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" {...register('notes')} />
          </div>
          {createValuation.isError && (
            <p className="text-sm text-destructive">
              {createValuation.error instanceof ApiError ? createValuation.error.message : 'Failed to add valuation'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createValuation.isPending}>
              {createValuation.isPending ? 'Saving…' : 'Add Valuation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
