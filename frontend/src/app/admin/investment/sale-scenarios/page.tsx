'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, TrendingUp, TrendingDown } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useSaleScenarios, useCreateSaleScenario } from '@/features/finance/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

const saleScenarioSchema = z.object({
  hypothetical_sale_price: z.coerce.number().positive('El precio de venta debe ser mayor a cero'),
  selling_costs: z.coerce.number().min(0).optional(),
  mortgage_payoff: z.coerce.number().min(0).optional(),
  capital_gains_tax_estimate: z.coerce.number().min(0).optional(),
  scenario_date: z.string().optional(),
});

type SaleScenarioForm = z.infer<typeof saleScenarioSchema>;

function CreateSaleScenarioDialog({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const createSaleScenario = useCreateSaleScenario(propertyId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SaleScenarioForm>({
    resolver: zodResolver(saleScenarioSchema),
    defaultValues: {
      scenario_date: new Date().toISOString().slice(0, 10),
    },
  });

  const onSubmit = (values: SaleScenarioForm) => {
    createSaleScenario.mutate(
      {
        hypothetical_sale_price: values.hypothetical_sale_price,
        selling_costs: values.selling_costs,
        mortgage_payoff: values.mortgage_payoff,
        capital_gains_tax_estimate: values.capital_gains_tax_estimate,
        scenario_date: values.scenario_date || undefined,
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
          {t('admin.investment.saleScenarios.newScenario')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.investment.saleScenarios.newScenario')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hypothetical_sale_price">{t('admin.investment.saleScenarios.salePrice')}</Label>
              <Input id="hypothetical_sale_price" type="number" step="0.01" {...register('hypothetical_sale_price')} />
              {errors.hypothetical_sale_price && <p className="text-sm text-destructive">{errors.hypothetical_sale_price.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="scenario_date">{t('admin.investment.saleScenarios.scenarioDate')}</Label>
              <Input id="scenario_date" type="date" {...register('scenario_date')} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="selling_costs">{t('admin.investment.saleScenarios.sellingCosts')}</Label>
              <Input id="selling_costs" type="number" step="0.01" {...register('selling_costs')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mortgage_payoff">{t('admin.investment.saleScenarios.mortgagePayoff')}</Label>
              <Input id="mortgage_payoff" type="number" step="0.01" {...register('mortgage_payoff')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capital_gains_tax_estimate">{t('admin.investment.saleScenarios.capitalGainsTax')}</Label>
              <Input id="capital_gains_tax_estimate" type="number" step="0.01" {...register('capital_gains_tax_estimate')} />
            </div>
          </div>
          {createSaleScenario.isError && (
            <p className="text-sm text-destructive">
              {createSaleScenario.error instanceof ApiError ? createSaleScenario.error.message : 'Error al crear el escenario'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createSaleScenario.isPending}>
              {createSaleScenario.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SaleScenariosPage() {
  const { t } = useI18n();
  const { data: properties } = useProperties();
  const [propertyId, setPropertyId] = useState('');
  const { data, isLoading, isError, error, refetch } = useSaleScenarios(propertyId);

  return (
    <div>
      <PageHeader
        title={t('admin.investment.saleScenarios.title')}
        description={t('admin.investment.saleScenarios.description')}
        actions={propertyId ? <CreateSaleScenarioDialog propertyId={propertyId} /> : undefined}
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

      {!propertyId && <EmptyState title="Selecciona una propiedad" description="Elige una propiedad arriba para modelar escenarios de venta hipotéticos." />}

      {propertyId && isLoading && <ListSkeleton />}
      {propertyId && isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {propertyId && !isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.saleScenarios.empty')} description="Los escenarios hipotéticos de venta para esta propiedad aparecerán aquí." />
      )}

      {propertyId && !isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((s) => {
            const gain = Number(s.realized_gain_loss);
            return (
              <Card key={s.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-lg font-semibold">{formatMoney(s.hypothetical_sale_price)}</p>
                    <span className="text-sm text-muted-foreground">{formatDate(s.scenario_date)}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-muted-foreground">{t('admin.investment.saleScenarios.sellingCosts')}</dt>
                      <dd>{formatMoney(s.selling_costs)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('admin.investment.saleScenarios.mortgagePayoff')}</dt>
                      <dd>{formatMoney(s.mortgage_payoff)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Impuesto Ganancias</dt>
                      <dd>{formatMoney(s.capital_gains_tax_estimate)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('admin.investment.saleScenarios.netProfit')}</dt>
                      <dd className="font-semibold">{formatMoney(s.net_proceeds)}</dd>
                    </div>
                  </dl>
                  <div className="flex items-center gap-2 pt-1">
                    {gain >= 0 ? <TrendingUp className="h-4 w-4 text-success" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
                    <span className={`font-semibold ${gain >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {formatMoney(s.realized_gain_loss)} {gain >= 0 ? t('admin.investment.saleScenarios.gain') : t('admin.investment.saleScenarios.loss')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
