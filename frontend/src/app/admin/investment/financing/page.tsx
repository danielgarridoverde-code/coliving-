'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Landmark } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useFinancing, useCreateFinancing, useDebtService } from '@/features/finance/hooks';
import { FINANCING_TYPES } from '@/features/finance/api';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';
import type { Financing } from '@/types/finance';

const ALL_PROPERTIES = 'ALL';

const financingSchema = z.object({
  property_id: z.string().min(1, 'Propiedad requerida'),
  type: z.enum(FINANCING_TYPES),
  principal_amount: z.coerce.number().positive('El capital debe ser mayor a cero'),
  interest_rate_pct: z.coerce.number().min(0, 'La tasa debe ser cero o mayor'),
  term_months: z.coerce.number().int().positive('El plazo debe ser mayor a cero'),
  start_date: z.string().min(1, 'Fecha de inicio requerida'),
});

type FinancingForm = z.infer<typeof financingSchema>;

function CreateFinancingDialog() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const createFinancing = useCreateFinancing();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FinancingForm>({
    resolver: zodResolver(financingSchema),
    defaultValues: {
      type: 'MORTGAGE',
      start_date: new Date().toISOString().slice(0, 10),
    },
  });

  const onSubmit = (values: FinancingForm) => {
    createFinancing.mutate(
      {
        property_id: values.property_id,
        type: values.type,
        principal_amount: values.principal_amount,
        interest_rate: values.interest_rate_pct / 100,
        term_months: values.term_months,
        start_date: values.start_date,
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
          {t('admin.investment.financing.newFinancing')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.investment.financing.newFinancing')}</DialogTitle>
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
            <Label>{t('common.type')}</Label>
            <Select value={watch('type')} onValueChange={(v) => setValue('type', v as FinancingForm['type'])}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar tipo" />
              </SelectTrigger>
              <SelectContent>
                {FINANCING_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="principal_amount">{t('admin.investment.financing.capital')}</Label>
              <Input id="principal_amount" type="number" step="0.01" {...register('principal_amount')} />
              {errors.principal_amount && <p className="text-sm text-destructive">{errors.principal_amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="interest_rate_pct">{t('admin.investment.financing.interestRate')}</Label>
              <Input id="interest_rate_pct" type="number" step="0.01" {...register('interest_rate_pct')} />
              {errors.interest_rate_pct && <p className="text-sm text-destructive">{errors.interest_rate_pct.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="term_months">{t('admin.investment.financing.term')}</Label>
              <Input id="term_months" type="number" step="1" {...register('term_months')} />
              {errors.term_months && <p className="text-sm text-destructive">{errors.term_months.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="start_date">{t('admin.investment.financing.startDate')}</Label>
              <Input id="start_date" type="date" {...register('start_date')} />
              {errors.start_date && <p className="text-sm text-destructive">{errors.start_date.message}</p>}
            </div>
          </div>
          {createFinancing.isError && (
            <p className="text-sm text-destructive">
              {createFinancing.error instanceof ApiError ? createFinancing.error.message : 'Error al registrar el financiamiento'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createFinancing.isPending}>
              {createFinancing.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DebtServiceSchedule({ financingId }: { financingId: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useDebtService(financingId);

  if (isLoading) return <ListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return <EmptyState title="Sin calendario" description="Aún no se ha generado un calendario de servicio de deuda para este financiamiento." />;
  }

  return (
    <div className="max-h-[60vh] space-y-1 overflow-y-auto">
      <div className="grid grid-cols-5 gap-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <span>{t('admin.investment.financing.dueDate')}</span>
        <span>{t('admin.investment.financing.capital')}</span>
        <span>{t('admin.investment.financing.interest')}</span>
        <span>{t('admin.investment.financing.payment')}</span>
        <span>{t('admin.investment.financing.balance')}</span>
      </div>
      {data.map((entry) => (
        <div key={entry.id} className="grid grid-cols-5 gap-2 rounded-md px-2 py-1.5 text-sm odd:bg-muted/50">
          <span>{formatDate(entry.due_date)}</span>
          <span>{formatMoney(entry.principal_portion)}</span>
          <span>{formatMoney(entry.interest_portion)}</span>
          <span>{formatMoney(entry.total_payment)}</span>
          <span>{formatMoney(entry.balance_after)}</span>
        </div>
      ))}
    </div>
  );
}

function DebtServiceDialog({ financing }: { financing: Financing }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          {t('admin.investment.financing.viewCalendar')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('admin.investment.financing.debtServiceCalendar')}</DialogTitle>
        </DialogHeader>
        {open && <DebtServiceSchedule financingId={financing.id} />}
      </DialogContent>
    </Dialog>
  );
}

function FinancingCard({ financing }: { financing: Financing }) {
  const { t } = useI18n();
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-muted-foreground" />
            <p className="font-semibold">{financing.property_name ?? 'Propiedad'}</p>
          </div>
          <StatusBadge status={financing.status} />
        </div>
        <StatusBadge status={financing.type} />
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.financing.capital')}</dt>
            <dd>{formatMoney(financing.principal_amount)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tasa</dt>
            <dd>{(Number(financing.interest_rate) * 100).toFixed(2)}%</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('admin.investment.financing.term')}</dt>
            <dd>{financing.term_months} meses</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Cuota Mensual</dt>
            <dd>{formatMoney(financing.monthly_payment)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">{t('admin.investment.financing.startDate')}</dt>
            <dd>{formatDate(financing.start_date)}</dd>
          </div>
        </dl>
        <DebtServiceDialog financing={financing} />
      </CardContent>
    </Card>
  );
}

export default function FinancingPage() {
  const { t } = useI18n();
  const { data: properties } = useProperties();
  const [propertyFilter, setPropertyFilter] = useState(ALL_PROPERTIES);
  const { data, isLoading, isError, error, refetch } = useFinancing(propertyFilter === ALL_PROPERTIES ? undefined : propertyFilter);

  return (
    <div>
      <PageHeader title={t('admin.investment.financing.title')} description={t('admin.investment.financing.description')} actions={<CreateFinancingDialog />} />

      <div className="mb-4 max-w-xs">
        <Select value={propertyFilter} onValueChange={setPropertyFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Todas las propiedades" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_PROPERTIES}>Todas las propiedades</SelectItem>
            {properties?.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.financing.empty')} description="Las hipotecas y otros financiamientos registrados aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((financing) => (
            <FinancingCard key={financing.id} financing={financing} />
          ))}
        </div>
      )}
    </div>
  );
}
