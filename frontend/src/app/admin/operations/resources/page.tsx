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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useProperties, useSharedResources } from '@/features/properties/hooks';
import { useResidents } from '@/features/residents/hooks';
import { useReservations, useCreateReservation, useCancelReservation } from '@/features/shared-resources/hooks';
import { RESERVATION_STATUSES } from '@/features/shared-resources/api';
import { ApiError } from '@/lib/api-client';
import type { Reservation } from '@/types/domain';

const reservationSchema = z.object({
  property_id: z.string().min(1, 'Property is required'),
  resource_id: z.string().min(1, 'Resource is required'),
  resident_id: z.string().min(1, 'Resident is required'),
  start_time: z.string().min(1, 'Start time is required'),
  end_time: z.string().min(1, 'End time is required'),
  is_premium: z.boolean().optional(),
});

type ReservationForm = z.infer<typeof reservationSchema>;

function CreateReservationDialog() {
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const { data: residents } = useResidents('ACTIVE');
  const createReservation = useCreateReservation();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ReservationForm>({ resolver: zodResolver(reservationSchema) });

  const propertyId = watch('property_id');
  const { data: resources } = useSharedResources(propertyId);

  const onSubmit = (values: ReservationForm) => {
    createReservation.mutate(
      {
        resource_id: values.resource_id,
        resident_id: values.resident_id,
        start_time: values.start_time,
        end_time: values.end_time,
        is_premium: values.is_premium,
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
          New Reservation
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Reservation</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Property</Label>
            <Select
              value={propertyId ?? ''}
              onValueChange={(v) => {
                setValue('property_id', v);
                setValue('resource_id', '');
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
            <Label>Resource</Label>
            <Select value={watch('resource_id') ?? ''} onValueChange={(v) => setValue('resource_id', v)} disabled={!propertyId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar recurso" />
              </SelectTrigger>
              <SelectContent>
                {resources?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} ({r.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.resource_id && <p className="text-sm text-destructive">{errors.resource_id.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Resident</Label>
            <Select value={watch('resident_id') ?? ''} onValueChange={(v) => setValue('resident_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar residente" />
              </SelectTrigger>
              <SelectContent>
                {residents?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {[r.first_name, r.last_name].filter(Boolean).join(' ') || r.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.resident_id && <p className="text-sm text-destructive">{errors.resident_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_time">Start</Label>
              <Input id="start_time" type="datetime-local" {...register('start_time')} />
              {errors.start_time && <p className="text-sm text-destructive">{errors.start_time.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_time">End</Label>
              <Input id="end_time" type="datetime-local" {...register('end_time')} />
              {errors.end_time && <p className="text-sm text-destructive">{errors.end_time.message}</p>}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-input" {...register('is_premium')} />
            Premium slot
          </label>
          {createReservation.isError && (
            <p className="text-sm text-destructive">
              {createReservation.error instanceof ApiError ? createReservation.error.message : 'Error al crear la reserva'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createReservation.isPending}>
              {createReservation.isPending ? 'Creando…' : 'Crear Reserva'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function ReservationCard({ reservation }: { reservation: Reservation }) {
  const cancelReservation = useCancelReservation();
  const isActionable = reservation.status === 'RESERVED' || reservation.status === 'ACTIVE';
  const residentName = [reservation.resident_first_name, reservation.resident_last_name].filter(Boolean).join(' ');

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{reservation.resource_name ?? 'Resource'}</p>
            <p className="truncate text-sm text-muted-foreground">{residentName || reservation.resident_id}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            {reservation.is_premium && <StatusBadge status="PREMIUM" />}
            <StatusBadge status={reservation.status} />
          </div>
        </div>
        <p className="text-sm">
          {formatDateTime(reservation.start_time)} – {formatDateTime(reservation.end_time)}
        </p>
        {isActionable && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={cancelReservation.isPending}
              onClick={() => cancelReservation.mutate({ id: reservation.id, reason: 'CANCELLED' })}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={cancelReservation.isPending}
              onClick={() => cancelReservation.mutate({ id: reservation.id, reason: 'RELEASED' })}
            >
              Release
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={cancelReservation.isPending}
              onClick={() => cancelReservation.mutate({ id: reservation.id, reason: 'NO_SHOW' })}
            >
              No-show
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResourceBookingsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const { data, isLoading, isError, error, refetch } = useReservations();
  const filtered = statusFilter === 'ALL' ? data : data?.filter((r) => r.status === statusFilter);

  return (
    <div>
      <PageHeader
        title="Reservas de Recursos"
        description="Reservas de recursos compartidos como lavandería, cocina, gimnasio y coworking"
        actions={<CreateReservationDialog />}
      />

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          {RESERVATION_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filtered?.length === 0 && (
        <EmptyState title="Sin reservas" description="Las reservas hechas por residentes o personal aparecerán aquí." />
      )}

      {!isLoading && !isError && filtered && filtered.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((reservation) => (
            <ReservationCard key={reservation.id} reservation={reservation} />
          ))}
        </div>
      )}
    </div>
  );
}
