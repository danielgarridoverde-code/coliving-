'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Building2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useAcquisitions, useCreateAcquisition } from '@/features/finance/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';
import type { PropertyAcquisition } from '@/types/finance';

function CreateAcquisitionDialog() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const createAcquisition = useCreateAcquisition();

  const acquisitionSchema = z.object({
    property_id: z.string().min(1, t('admin.investment.acquisitions.propertyRequired')),
    acquisition_date: z.string().min(1, t('admin.investment.acquisitions.dateRequired')),
    acquisition_price: z.coerce.number().positive(t('admin.investment.acquisitions.priceRequired')),
    closing_costs: z.coerce.number().min(0).optional(),
    initial_renovation_cost: z.coerce.number().min(0).optional(),
  });

  type AcquisitionForm = z.infer<typeof acquisitionSchema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AcquisitionForm>({
    resolver: zodResolver(acquisitionSchema),
    defaultValues: {
      acquisition_date: new Date().toISOString().slice(0, 10),
    },
  });

  const onSubmit = (values: AcquisitionForm) => {
    createAcquisition.mutate(
      {
        property_id: values.property_id,
        acquisition_date: values.acquisition_date,
        acquisition_price: values.acquisition_price,
        closing_costs: values.closing_costs,
        initial_renovation_cost: values.initial_renovation_cost,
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
          {t('admin.investment.acquisitions.registerAcquisition')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.investment.acquisitions.registerAcquisition')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>{t('common.property')}</Label>
            <Select value={watch('property_id') ?? ''} onValueChange={(v) => setValue('property_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar propiedad" />
              </SelectTrigger>
              <SelectContent>
                {properties?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_id && <p className="text-sm text-destructive">{errors.property_id.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="acquisition_date">{t('admin.investment.acquisitions.acquisitionDate')}</Label>
            <Input id="acquisition_date" type="date" {...register('acquisition_date')} />
            {errors.acquisition_date && <p className="text-sm text-destructive">{errors.acquisition_date.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="acquisition_price">{t('admin.investment.acquisitions.acquisitionPrice')}</Label>
            <Input id="acquisition_price" type="number" step="0.01" {...register('acquisition_price')} />
            {errors.acquisition_price && <p className="text-sm text-destructive">{errors.acquisition_price.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="closing_costs">{t('admin.investment.acquisitions.closingCosts')}</Label>
              <Input id="closing_costs" type="number" step="0.01" {...register('closing_costs')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="initial_renovation_cost">{t('admin.investment.acquisitions.initialRenovation')}</Label>
              <Input id="initial_renovation_cost" type="number" step="0.01" {...register('initial_renovation_cost')} />
            </div>
          </div>
          {createAcquisition.isError && (
            <p className="text-sm text-destructive">
              {createAcquisition.error instanceof ApiError ? createAcquisition.error.message : 'Error al registrar la adquisición'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createAcquisition.isPending}>
              {createAcquisition.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AcquisitionCard({ acquisition }: { acquisition: PropertyAcquisition }) {
  const { t } = useI18n();
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <p className="font-semibold">{acquisition.property_name ?? 'Propiedad'}</p>
        </div>
        <p className="text-sm text-muted-foreground">Adquirida {formatDate(acquisition.acquisition_date)}</p>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.acquisitions.purchasePrice')}</dt>
            <dd>{formatMoney(acquisition.acquisition_price)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.acquisitions.closingCostsLabel')}</dt>
            <dd>{formatMoney(acquisition.closing_costs)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.acquisitions.initialRenovationLabel')}</dt>
            <dd>{formatMoney(acquisition.initial_renovation_cost)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.acquisitions.totalInvested')}</dt>
            <dd className="font-semibold">{formatMoney(acquisition.total_initial_investment)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default function AcquisitionsPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useAcquisitions();

  return (
    <div>
      <PageHeader title={t('admin.investment.acquisitions.title')} description={t('admin.investment.acquisitions.description')} actions={<CreateAcquisitionDialog />} />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.acquisitions.empty')} description="Las adquisiciones de propiedades registradas aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((acquisition) => (
            <AcquisitionCard key={acquisition.id} acquisition={acquisition} />
          ))}
        </div>
      )}
    </div>
  );
}
