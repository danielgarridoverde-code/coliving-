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
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useCapex, useCreateCapex } from '@/features/finance/hooks';
import { CAPEX_CATEGORIES } from '@/features/finance/api';
import { useProperties, useRooms } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';
import type { CapexEntry } from '@/types/finance';

const NO_ROOM = 'NONE';
const ALL_PROPERTIES = 'ALL';

const capexSchema = z.object({
  property_id: z.string().min(1, 'Propiedad requerida'),
  room_id: z.string().optional(),
  description: z.string().min(1, 'Descripción requerida'),
  category: z.enum(CAPEX_CATEGORIES),
  amount: z.coerce.number().positive('El monto debe ser mayor a cero'),
  entry_date: z.string().min(1, 'Fecha requerida'),
});

type CapexForm = z.infer<typeof capexSchema>;

function CreateCapexDialog() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const createCapex = useCreateCapex();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CapexForm>({
    resolver: zodResolver(capexSchema),
    defaultValues: {
      room_id: NO_ROOM,
      category: 'OTHER',
      entry_date: new Date().toISOString().slice(0, 10),
    },
  });

  const propertyId = watch('property_id');
  const { data: rooms } = useRooms(propertyId);

  const onSubmit = (values: CapexForm) => {
    createCapex.mutate(
      {
        property_id: values.property_id,
        room_id: values.room_id && values.room_id !== NO_ROOM ? values.room_id : undefined,
        description: values.description,
        category: values.category,
        amount: values.amount,
        entry_date: values.entry_date,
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
          {t('admin.investment.capex.newCapex')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.investment.capex.newCapex')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Propiedad</Label>
            <Select
              value={propertyId ?? ''}
              onValueChange={(v) => {
                setValue('property_id', v);
                setValue('room_id', NO_ROOM);
              }}
            >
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
            <Label>Habitación (opcional)</Label>
            <Select value={watch('room_id') ?? NO_ROOM} onValueChange={(v) => setValue('room_id', v)} disabled={!propertyId}>
              <SelectTrigger>
                <SelectValue placeholder={t('common.wholeProperty')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_ROOM}>{t('common.wholeProperty')}</SelectItem>
                {rooms?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Input id="description" {...register('description')} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Categoría</Label>
            <Select value={watch('category')} onValueChange={(v) => setValue('category', v as CapexForm['category'])}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
              <SelectContent>
                {CAPEX_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Monto</Label>
              <Input id="amount" type="number" step="0.01" {...register('amount')} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry_date">Fecha</Label>
              <Input id="entry_date" type="date" {...register('entry_date')} />
              {errors.entry_date && <p className="text-sm text-destructive">{errors.entry_date.message}</p>}
            </div>
          </div>
          {createCapex.isError && (
            <p className="text-sm text-destructive">
              {createCapex.error instanceof ApiError ? createCapex.error.message : 'Error al registrar el gasto'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createCapex.isPending}>
              {createCapex.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CapexCard({ entry }: { entry: CapexEntry }) {
  const location = [entry.property_name, entry.room_name].filter(Boolean).join(' · ');

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{entry.description}</p>
            <p className="truncate text-sm text-muted-foreground">{location || '—'}</p>
          </div>
          <StatusBadge status={entry.category} />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Fecha</dt>
            <dd>{formatDate(entry.entry_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Monto</dt>
            <dd>{formatMoney(entry.amount)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default function CapexPage() {
  const { t } = useI18n();
  const { data: properties } = useProperties();
  const [propertyFilter, setPropertyFilter] = useState(ALL_PROPERTIES);
  const { data, isLoading, isError, error, refetch } = useCapex(propertyFilter === ALL_PROPERTIES ? undefined : propertyFilter);

  return (
    <div>
      <PageHeader title={t('admin.investment.capex.title')} description={t('admin.investment.capex.description')} actions={<CreateCapexDialog />} />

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
        <EmptyState title={t('admin.investment.capex.empty')} description="Los gastos de capital registrados aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((entry) => (
            <CapexCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
