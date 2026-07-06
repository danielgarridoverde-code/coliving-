'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, MapPin, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useEvaluations, useCreateEvaluation } from '@/features/evaluations/hooks';
import { ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { PropertyEvaluation } from '@/types/evaluations';
import { computeROI } from '@/types/evaluations';

const STATUS_LABELS: Record<PropertyEvaluation['status'], string> = {
  DRAFT: 'Borrador',
  VIABLE: 'Viable',
  NOT_VIABLE: 'No Viable',
  ACQUIRED: 'Adquirida',
  DISCARDED: 'Descartada',
};

const STATUS_VARIANT: Record<PropertyEvaluation['status'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
  DRAFT: 'outline',
  VIABLE: 'default',
  NOT_VIABLE: 'destructive',
  ACQUIRED: 'default',
  DISCARDED: 'secondary',
};

const newEvalSchema = z.object({
  name: z.string().min(2, 'Nombre requerido'),
  address: z.string().optional(),
  city: z.string().optional(),
  num_rooms: z.coerce.number().int().min(1),
  asking_price: z.coerce.number().positive().optional().or(z.literal('')),
});

type NewEvalForm = z.infer<typeof newEvalSchema>;

function NewEvaluationDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const create = useCreateEvaluation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<NewEvalForm>({
    resolver: zodResolver(newEvalSchema),
    defaultValues: { num_rooms: 1 },
  });

  const onSubmit = (values: NewEvalForm) => {
    create.mutate(
      {
        name: values.name,
        address: values.address || undefined,
        city: values.city || undefined,
        num_rooms: values.num_rooms,
        asking_price: values.asking_price ? Number(values.asking_price) : undefined,
      },
      {
        onSuccess: (ev) => {
          reset();
          setOpen(false);
          router.push(`/admin/evaluations/${ev.id}`);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="mr-2 h-4 w-4" />Nueva Evaluación</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva Evaluación de Propiedad</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre / Referencia</Label>
            <Input id="name" placeholder="Ej: Casa Esquinera Calle 10" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="address">Dirección</Label>
              <Input id="address" placeholder="Calle 10 #5-23" {...register('address')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Ciudad</Label>
              <Input id="city" placeholder="San José" {...register('city')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="num_rooms">N° de Cuartos</Label>
              <Input id="num_rooms" type="number" min={1} {...register('num_rooms')} />
              {errors.num_rooms && <p className="text-sm text-destructive">{errors.num_rooms.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="asking_price">Precio Pedido (CRC)</Label>
              <Input id="asking_price" type="number" step="1000" {...register('asking_price')} />
            </div>
          </div>
          {create.isError && (
            <p className="text-sm text-destructive">
              {create.error instanceof ApiError ? create.error.message : 'Error al crear evaluación'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Creando…' : 'Crear y continuar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EvaluationCard({ ev }: { ev: PropertyEvaluation }) {
  const router = useRouter();
  const renovationCost = Number(ev.renovation_cost ?? 0);
  const roi = computeROI(ev, renovationCost);

  return (
    <div
      style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, cursor: 'pointer', transition: 'box-shadow 0.2s', display: 'flex', flexDirection: 'column', gap: 12 }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,.10)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,.06)')}
      onClick={() => router.push(`/admin/evaluations/${ev.id}`)}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold leading-tight">{ev.name}</p>
          {(ev.address || ev.city) && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin className="h-3 w-3" />
              {[ev.address, ev.city].filter(Boolean).join(', ')}
            </p>
          )}
        </div>
        <Badge variant={STATUS_VARIANT[ev.status]}>{STATUS_LABELS[ev.status]}</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <div>
          <dt className="text-muted-foreground text-xs">Precio negociado</dt>
          <dd className="font-medium">
            {ev.negotiated_price ? formatMoney(ev.negotiated_price, 'CRC') : ev.asking_price ? formatMoney(ev.asking_price, 'CRC') : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Remodelación</dt>
          <dd>{renovationCost > 0 ? formatMoney(renovationCost, 'CRC') : '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Cuartos</dt>
          <dd>{ev.num_rooms}</dd>
        </div>
        {roi && (
          <div>
            <dt className="text-muted-foreground text-xs flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Cap Rate
            </dt>
            <dd className="font-semibold" style={{ color: roi.verdict_color }}>
              {roi.cap_rate.toFixed(1)}%
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export default function EvaluationsPage() {
  const { data, isLoading, isError, error, refetch } = useEvaluations();

  return (
    <div>
      <PageHeader
        title="Evaluaciones de Propiedades"
        description="Análisis de adquisición con catálogo de precios y calculadora de ROI"
        actions={<NewEvaluationDialog />}
      />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState
          title="Sin evaluaciones"
          description="Crea una evaluación para analizar la viabilidad de una propiedad."
        />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((ev) => <EvaluationCard key={ev.id} ev={ev} />)}
        </div>
      )}
    </div>
  );
}
