'use client';

import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Wrench } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Pagination } from '@/components/ui/pagination';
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
import { useProperties, useRooms, usePlaces } from '@/features/properties/hooks';
import { useTicketsPaged, useCreateTicket, useSetTicketStatus, useCreateMaintenanceOrder } from '@/features/operations/hooks';
import { TICKET_CATEGORIES, TICKET_STATUSES } from '@/features/operations/api';
import { ApiError } from '@/lib/api-client';
import type { Ticket } from '@/types/domain';

const ticketSchema = z.object({
  property_id: z.string().min(1, 'Property is required'),
  category: z.string().min(1, 'Category is required'),
  location_id: z.string().optional(),
  description: z.string().optional(),
});

type TicketForm = z.infer<typeof ticketSchema>;

function CreateTicketDialog() {
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const createTicket = useCreateTicket();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TicketForm>({ resolver: zodResolver(ticketSchema), defaultValues: { location_id: 'NONE' } });

  const propertyId = watch('property_id');
  const locationId = watch('location_id');
  const { data: rooms } = useRooms(propertyId);
  const { data: places } = usePlaces(propertyId);

  const onSubmit = (values: TicketForm) => {
    const isRoom = rooms?.some((r) => r.id === values.location_id);
    const isPlace = places?.some((p) => p.id === values.location_id);
    createTicket.mutate(
      {
        property_id: values.property_id,
        category: values.category,
        description: values.description || undefined,
        room_id: isRoom ? values.location_id : undefined,
        place_id: isPlace ? values.location_id : undefined,
      },
      {
        onSuccess: () => {
          reset({ location_id: 'NONE' });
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
          Nuevo Ticket
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo Ticket</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Propiedad</Label>
            <Select
              value={propertyId ?? ''}
              onValueChange={(v) => {
                setValue('property_id', v);
                setValue('location_id', 'NONE');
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
            <Label>Categoría</Label>
            <Select value={watch('category') ?? ''} onValueChange={(v) => setValue('category', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
              <SelectContent>
                {TICKET_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Ubicación (opcional)</Label>
            <Select value={locationId ?? 'NONE'} onValueChange={(v) => setValue('location_id', v)} disabled={!propertyId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar habitación o lugar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Ninguno</SelectItem>
                {rooms?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    Habitación: {r.name}
                  </SelectItem>
                ))}
                {places?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    Lugar: {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" {...register('description')} />
          </div>
          {createTicket.isError && (
            <p className="text-sm text-destructive">
              {createTicket.error instanceof ApiError ? createTicket.error.message : 'Error al crear el ticket'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createTicket.isPending}>
              {createTicket.isPending ? 'Creando…' : 'Crear Ticket'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const maintenanceOrderSchema = z.object({
  responsible: z.string().optional(),
  cost: z.string().optional(),
  scheduled_date: z.string().optional(),
});

type MaintenanceOrderForm = z.infer<typeof maintenanceOrderSchema>;

function CreateMaintenanceOrderDialog({ ticketId }: { ticketId: string }) {
  const [open, setOpen] = useState(false);
  const createOrder = useCreateMaintenanceOrder();
  const { register, handleSubmit, reset } = useForm<MaintenanceOrderForm>({ resolver: zodResolver(maintenanceOrderSchema) });

  const onSubmit = (values: MaintenanceOrderForm) => {
    createOrder.mutate(
      {
        ticketId,
        input: {
          responsible: values.responsible || undefined,
          cost: values.cost ? Number(values.cost) : undefined,
          scheduled_date: values.scheduled_date || undefined,
        },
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
        <Button variant="outline" size="sm">
          <Wrench className="mr-2 h-3.5 w-3.5" />
          Orden de Mantenimiento
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva Orden de Mantenimiento</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="responsible">Responsable</Label>
            <Input id="responsible" placeholder="Proveedor o personal" {...register('responsible')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cost">Costo</Label>
              <Input id="cost" type="number" step="0.01" min="0" {...register('cost')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduled_date">Fecha Programada</Label>
              <Input id="scheduled_date" type="date" {...register('scheduled_date')} />
            </div>
          </div>
          {createOrder.isError && (
            <p className="text-sm text-destructive">
              {createOrder.error instanceof ApiError ? createOrder.error.message : 'Error al crear la orden'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createOrder.isPending}>
              {createOrder.isPending ? 'Creando…' : 'Crear Orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TicketCard({ ticket, propertyName }: { ticket: Ticket; propertyName?: string }) {
  const setStatus = useSetTicketStatus();

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{ticket.category.replace(/_/g, ' ')}</p>
            <p className="truncate text-sm text-muted-foreground">
              {[propertyName, ticket.place_name].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <StatusBadge status={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>
        {ticket.description && <p className="text-sm">{ticket.description}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Select value={ticket.status} onValueChange={(v) => setStatus.mutate({ id: ticket.id, status: v })}>
            <SelectTrigger className="h-8 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <CreateMaintenanceOrderDialog ticketId={ticket.id} />
        </div>
      </CardContent>
    </Card>
  );
}

export default function TicketsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);

  useEffect(() => { setOffset(0); }, [statusFilter, query]);

  const resolvedStatus = statusFilter === 'ALL' ? undefined : statusFilter;
  const { data, isLoading, isError, error, refetch } = useTicketsPaged(resolvedStatus, undefined, limit, offset);
  const { data: properties } = useProperties();
  const propertyNames = new Map((properties ?? []).map((p) => [p.id, p.name]));

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;

  const filteredRows = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((t) =>
      t.description?.toLowerCase().includes(q) ||
      t.category.toLowerCase().replace(/_/g, ' ').includes(q),
    );
  }, [rows, query]);

  return (
    <div>
      <PageHeader
        title="Tickets"
        description="Seguimiento de problemas de mantenimiento y limpieza en tus propiedades"
        actions={<CreateTicketDialog />}
      />

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por descripción o categoría…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="ALL">Todos</TabsTrigger>
          {TICKET_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filteredRows.length === 0 && (
        <EmptyState
          title={query ? 'Sin resultados' : 'Sin tickets'}
          description={query ? 'Intenta con otro término.' : 'Los tickets creados por residentes o personal aparecerán aquí.'}
        />
      )}

      {!isLoading && !isError && filteredRows.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRows.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} propertyName={propertyNames.get(ticket.property_id)} />
            ))}
          </div>
          <Pagination
            total={query.trim() ? filteredRows.length + offset : total}
            limit={limit}
            offset={offset}
            onOffsetChange={setOffset}
            onLimitChange={setLimit}
          />
        </>
      )}
    </div>
  );
}
