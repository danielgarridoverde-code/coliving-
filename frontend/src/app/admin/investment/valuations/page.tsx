'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useValuations, useCreateValuation } from '@/features/finance/hooks';
import { VALUATION_SOURCES } from '@/features/finance/api';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

function CreateValuationDialog({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const createValuation = useCreateValuation(propertyId);

  const valuationSchema = z.object({
    valuation_date: z.string().min(1, t('admin.investment.valuations.dateRequired')),
    value: z.coerce.number().positive(t('admin.investment.valuations.valueMustBePositive')),
    source: z.enum(VALUATION_SOURCES),
    notes: z.string().optional(),
  });

  type ValuationForm = z.infer<typeof valuationSchema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ValuationForm>({
    resolver: zodResolver(valuationSchema),
    defaultValues: {
      valuation_date: new Date().toISOString().slice(0, 10),
      source: 'MANUAL',
    },
  });

  const onSubmit = (values: ValuationForm) => {
    createValuation.mutate(
      {
        valuation_date: values.valuation_date,
        value: values.value,
        source: values.source,
        notes: values.notes || undefined,
      },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          {t('admin.investment.valuations.newValuation')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.investment.valuations.newValuation')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="value">{t('admin.investment.valuations.value')}</Label>
              <Input id="value" type="number" step="0.01" {...register('value')} />
              {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="valuation_date">Fecha</Label>
              <Input id="valuation_date" type="date" {...register('valuation_date')} />
              {errors.valuation_date && <p className="text-sm text-destructive">{errors.valuation_date.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t('admin.investment.valuations.source')}</Label>
            <Select value={watch('source')} onValueChange={(v) => setValue('source', v as ValuationForm['source'])}>
              <SelectTrigger>
                <SelectValue placeholder={t('admin.investment.valuations.selectSource')} />
              </SelectTrigger>
              <SelectContent>
                {VALUATION_SOURCES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" {...register('notes')} />
          </div>
          {createValuation.isError && (
            <p className="text-sm text-destructive">
              {createValuation.error instanceof ApiError ? createValuation.error.message : t('admin.investment.valuations.saveError')}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createValuation.isPending}>
              {createValuation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ValuationsPage() {
  const { t } = useI18n();
  const { data: properties } = useProperties();
  const [propertyId, setPropertyId] = useState('');
  const { data, isLoading, isError, error, refetch } = useValuations(propertyId);

  return (
    <div>
      <PageHeader
        title={t('admin.investment.valuations.title')}
        description={t('admin.investment.valuations.description')}
        actions={propertyId ? <CreateValuationDialog propertyId={propertyId} /> : undefined}
      />

      <div className="mb-4 max-w-xs">
        <Select value={propertyId} onValueChange={setPropertyId}>
          <SelectTrigger>
            <SelectValue placeholder="Selecciona una propiedad" />
          </SelectTrigger>
          <SelectContent>
            {properties?.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!propertyId && <EmptyState title="Selecciona una propiedad" description="Elige una propiedad arriba para ver su historial de valuaciones." />}

      {propertyId && isLoading && <ListSkeleton />}
      {propertyId && isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {propertyId && !isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.valuations.empty')} description="Las valuaciones registradas para esta propiedad aparecerán aquí." />
      )}

      {propertyId && !isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((v) => (
            <Card key={v.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xl font-semibold">{formatMoney(v.value)}</p>
                  <StatusBadge status={v.source} />
                </div>
                <p className="text-sm text-muted-foreground">{formatDate(v.valuation_date)}</p>
                {v.notes && <p className="text-sm text-muted-foreground">{v.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
