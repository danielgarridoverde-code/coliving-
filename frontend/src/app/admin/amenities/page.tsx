'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, CalendarRange, Clock, Users2, ToggleLeft, ToggleRight, ChevronDown, ChevronUp, Ban, X as XIcon } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import {
  usePropertyAmenities,
  useCreateAmenity,
  useUpdateAmenity,
  useDeleteAmenity,
  useAmenityBookings,
  useAmenityRestrictions,
  useSetRestriction,
  useRemoveRestriction,
  useCancelDayBooking,
} from '@/features/amenities/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney } from '@/lib/utils';
import type { PropertyAmenity } from '@/types/domain';
import type { CreateAmenityInput } from '@/features/amenities/api';

const ACCESS_TYPES = ['LIBRE', 'DIA', 'HORA'] as const;
type AccessType = (typeof ACCESS_TYPES)[number];

const ACCESS_LABELS: Record<AccessType, string> = {
  LIBRE: 'Acceso libre',
  DIA: 'Reserva por día',
  HORA: 'Reserva por hora',
};

const ACCESS_ICONS: Record<AccessType, typeof Users2> = {
  LIBRE: Users2,
  DIA: CalendarRange,
  HORA: Clock,
};

function emptyForm(propertyId: string): CreateAmenityInput {
  return {
    property_id: propertyId,
    name: '',
    description: '',
    access_type: 'LIBRE',
    opening_time: '',
    closing_time: '',
    deposit_required: false,
    deposit_amount: undefined,
    deposit_policy: '',
    max_daily_bookings: 10,
    sort_order: 0,
  };
}

function AmenityForm({
  initial,
  propertyId,
  onSave,
  onCancel,
  isPending,
  isError,
}: {
  initial: Partial<CreateAmenityInput>;
  propertyId: string;
  onSave: (dto: CreateAmenityInput) => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}) {
  const [form, setForm] = useState<CreateAmenityInput>({
    ...emptyForm(propertyId),
    ...initial,
  });

  const set = <K extends keyof CreateAmenityInput>(k: K, v: CreateAmenityInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      opening_time: form.opening_time || undefined,
      closing_time: form.closing_time || undefined,
      description: form.description || undefined,
      deposit_policy: form.deposit_policy || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Nombre *</Label>
        <Input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Input
          id="description"
          value={form.description ?? ''}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Descripción opcional"
        />
      </div>

      <div className="space-y-2">
        <Label>Tipo de acceso</Label>
        <Select value={form.access_type} onValueChange={(v) => set('access_type', v as AccessType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACCESS_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {ACCESS_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="opening_time">Hora de apertura</Label>
          <Input
            id="opening_time"
            type="time"
            value={form.opening_time ?? ''}
            onChange={(e) => set('opening_time', e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="closing_time">Hora de cierre</Label>
          <Input
            id="closing_time"
            type="time"
            value={form.closing_time ?? ''}
            onChange={(e) => set('closing_time', e.target.value)}
          />
        </div>
      </div>

      {form.access_type === 'DIA' && (
        <div className="space-y-2">
          <Label htmlFor="max_daily_bookings">Reservas máximas por día</Label>
          <Input
            id="max_daily_bookings"
            type="number"
            min={1}
            value={form.max_daily_bookings ?? 10}
            onChange={(e) => set('max_daily_bookings', Number(e.target.value))}
          />
        </div>
      )}

      <div className="flex items-center gap-3">
        <input
          id="deposit_required"
          type="checkbox"
          checked={form.deposit_required ?? false}
          onChange={(e) => set('deposit_required', e.target.checked)}
          className="h-4 w-4 rounded border-gray-300"
        />
        <Label htmlFor="deposit_required">Requiere depósito</Label>
      </div>

      {form.deposit_required && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="deposit_amount">Monto del depósito (USD)</Label>
            <Input
              id="deposit_amount"
              type="number"
              step="0.01"
              min={0}
              value={form.deposit_amount ?? ''}
              onChange={(e) => set('deposit_amount', Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deposit_policy">Política de depósito</Label>
            <Input
              id="deposit_policy"
              value={form.deposit_policy ?? ''}
              onChange={(e) => set('deposit_policy', e.target.value)}
              placeholder="ej. Reembolsable en 48h"
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="sort_order">Orden de visualización</Label>
        <Input
          id="sort_order"
          type="number"
          min={0}
          value={form.sort_order ?? 0}
          onChange={(e) => set('sort_order', Number(e.target.value))}
        />
      </div>

      {isError && (
        <p className="text-sm text-destructive">Error al guardar la amenidad. Intenta de nuevo.</p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending || !form.name}>
          {isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function CreateAmenityDialog({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const create = useCreateAmenity();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={!propertyId}>
          <Plus className="mr-2 h-4 w-4" />
          Nueva amenidad
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nueva amenidad</DialogTitle>
        </DialogHeader>
        <AmenityForm
          initial={{ property_id: propertyId }}
          propertyId={propertyId}
          onSave={(dto) =>
            create.mutate(dto, {
              onSuccess: () => setOpen(false),
            })
          }
          onCancel={() => setOpen(false)}
          isPending={create.isPending}
          isError={create.isError}
        />
      </DialogContent>
    </Dialog>
  );
}

function AmenityCard({
  amenity,
  propertyId,
}: {
  amenity: PropertyAmenity;
  propertyId: string;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showAddRestriction, setShowAddRestriction] = useState(false);
  const [newResidentId, setNewResidentId] = useState('');
  const [newReason, setNewReason] = useState('');

  const update = useUpdateAmenity(propertyId);
  const remove = useDeleteAmenity(propertyId);
  const bookingsQuery = useAmenityBookings(panelOpen ? amenity.id : '', bookingDate);
  const restrictionsQuery = useAmenityRestrictions(panelOpen ? amenity.id : '');
  const cancelBooking = useCancelDayBooking(amenity.id);
  const setRestriction = useSetRestriction(amenity.id);
  const removeRestriction = useRemoveRestriction(amenity.id);

  const Icon = ACCESS_ICONS[amenity.access_type as AccessType] ?? Users2;
  const canBook = amenity.access_type === 'DIA' || amenity.access_type === 'HORA';

  return (
    <>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', opacity: amenity.active ? 1 : 0.6 }}>
        <div style={{ padding: '12px 16px 8px', borderBottom: '1px solid rgba(0,0,0,.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 15, fontWeight: 600 }}>
            <span className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
              {amenity.name}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => update.mutate({ id: amenity.id, dto: { active: !amenity.active } })}
                disabled={update.isPending}
                className="rounded p-1 hover:bg-accent"
                title={amenity.active ? 'Desactivar' : 'Activar'}
              >
                {amenity.active ? (
                  <ToggleRight className="h-4 w-4 text-green-600" />
                ) : (
                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
              <button
                onClick={() => setEditOpen(true)}
                className="rounded p-1 hover:bg-accent"
                title="Editar"
              >
                <Pencil className="h-4 w-4 text-muted-foreground" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`¿Eliminar "${amenity.name}"?`)) remove.mutate(amenity.id);
                }}
                disabled={remove.isPending}
                className="rounded p-1 hover:bg-accent"
                title="Eliminar"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </button>
            </div>
          </div>
        </div>
        <div style={{ padding: '12px 16px 16px' }} className="space-y-2 text-sm">
          {amenity.description && (
            <p className="text-muted-foreground">{amenity.description}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{ACCESS_LABELS[amenity.access_type as AccessType] ?? amenity.access_type}</Badge>
            {amenity.active ? (
              <Badge variant="secondary" className="text-green-700 dark:text-green-400">Activa</Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">Inactiva</Badge>
            )}
            {amenity.deposit_required && amenity.deposit_amount != null && (
              <Badge variant="outline">Depósito {formatMoney(amenity.deposit_amount)}</Badge>
            )}
          </div>
          {(amenity.opening_time || amenity.closing_time) && (
            <p className="text-xs text-muted-foreground">
              <Clock className="mr-1 inline h-3 w-3" />
              {amenity.opening_time?.slice(0, 5) ?? '—'} – {amenity.closing_time?.slice(0, 5) ?? '—'}
            </p>
          )}
          {amenity.access_type === 'DIA' && (
            <p className="text-xs text-muted-foreground">
              Máx. {amenity.max_daily_bookings} reservas/día
            </p>
          )}

          {/* ── Manage panel toggle ── */}
          <button
            className="mt-2 flex w-full items-center justify-between rounded-md border border-dashed px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
            onClick={() => setPanelOpen((p) => !p)}
          >
            <span>Reservas y restricciones</span>
            {panelOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {panelOpen && (
            <div className="mt-1 space-y-4 rounded-lg border bg-muted/30 p-3">

              {/* ── Bookings ── */}
              {canBook && (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reservas</p>
                    <Input
                      type="date"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="h-6 w-36 px-2 text-xs"
                    />
                  </div>
                  {bookingsQuery.isLoading && (
                    <p className="text-xs text-muted-foreground">Cargando…</p>
                  )}
                  {!bookingsQuery.isLoading && (bookingsQuery.data?.length ?? 0) === 0 && (
                    <p className="text-xs text-muted-foreground">Sin reservas para esta fecha.</p>
                  )}
                  {bookingsQuery.data && bookingsQuery.data.length > 0 && (
                    <div className="space-y-1">
                      {bookingsQuery.data.map((b) => (
                        <div key={b.id} className="flex items-center justify-between rounded border bg-background px-2 py-1.5">
                          <div>
                            <p className="text-xs font-medium">{b.resident_first_name ?? ''} {b.resident_last_name ?? ''}</p>
                            <p className="text-xs text-muted-foreground">{b.status}{b.notes ? ` · ${b.notes}` : ''}</p>
                          </div>
                          <button
                            className="rounded p-0.5 hover:bg-destructive/10"
                            title="Cancelar reserva"
                            onClick={() => cancelBooking.mutate(b.id)}
                            disabled={cancelBooking.isPending}
                          >
                            <XIcon className="h-3.5 w-3.5 text-destructive" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Restrictions ── */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Restricciones</p>
                  <button
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-destructive hover:bg-destructive/10"
                    onClick={() => setShowAddRestriction((p) => !p)}
                  >
                    <Ban className="h-3 w-3" />
                    {showAddRestriction ? 'Cancelar' : 'Bloquear'}
                  </button>
                </div>
                {showAddRestriction && (
                  <div className="mb-2 space-y-2 rounded border bg-background p-2">
                    <Input
                      placeholder="UUID del residente"
                      value={newResidentId}
                      onChange={(e) => setNewResidentId(e.target.value)}
                      className="h-7 text-xs"
                    />
                    <Input
                      placeholder="Motivo (opcional)"
                      value={newReason}
                      onChange={(e) => setNewReason(e.target.value)}
                      className="h-7 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-7 text-xs"
                      disabled={!newResidentId.trim() || setRestriction.isPending}
                      onClick={() =>
                        setRestriction.mutate(
                          { resident_id: newResidentId.trim(), blocked: true, reason: newReason || undefined },
                          {
                            onSuccess: () => {
                              setNewResidentId('');
                              setNewReason('');
                              setShowAddRestriction(false);
                            },
                          },
                        )
                      }
                    >
                      {setRestriction.isPending ? '…' : 'Bloquear residente'}
                    </Button>
                  </div>
                )}
                {restrictionsQuery.isLoading && (
                  <p className="text-xs text-muted-foreground">Cargando…</p>
                )}
                {!restrictionsQuery.isLoading && (restrictionsQuery.data?.length ?? 0) === 0 && (
                  <p className="text-xs text-muted-foreground">Sin restricciones activas.</p>
                )}
                {restrictionsQuery.data && restrictionsQuery.data.length > 0 && (
                  <div className="space-y-1">
                    {restrictionsQuery.data.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded border bg-background px-2 py-1.5">
                        <div>
                          <p className="text-xs font-medium">{r.resident_first_name ?? ''} {r.resident_last_name ?? ''}</p>
                          {r.reason && <p className="text-xs text-muted-foreground">{r.reason}</p>}
                        </div>
                        <button
                          className="rounded p-0.5 hover:bg-muted"
                          title="Eliminar restricción"
                          onClick={() => removeRestriction.mutate(r.id)}
                          disabled={removeRestriction.isPending}
                        >
                          <XIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar amenidad</DialogTitle>
          </DialogHeader>
          <AmenityForm
            initial={{
              property_id: amenity.property_id,
              name: amenity.name,
              description: amenity.description ?? '',
              access_type: amenity.access_type as AccessType,
              opening_time: amenity.opening_time ?? '',
              closing_time: amenity.closing_time ?? '',
              deposit_required: amenity.deposit_required,
              deposit_amount: amenity.deposit_amount != null ? Number(amenity.deposit_amount) : undefined,
              deposit_policy: amenity.deposit_policy ?? '',
              max_daily_bookings: amenity.max_daily_bookings,
              sort_order: amenity.sort_order,
            }}
            propertyId={propertyId}
            onSave={(dto) =>
              update.mutate(
                { id: amenity.id, dto },
                { onSuccess: () => setEditOpen(false) },
              )
            }
            onCancel={() => setEditOpen(false)}
            isPending={update.isPending}
            isError={update.isError}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

const NO_PROPERTY = '';

export default function AdminAmenitiesPage() {
  const { data: properties, isLoading: propsLoading } = useProperties();
  const [propertyId, setPropertyId] = useState(NO_PROPERTY);

  const { data: amenities, isLoading, isError, error, refetch } = usePropertyAmenities(
    propertyId || undefined,
  );

  const selectedProperty = properties?.find((p) => p.id === propertyId);

  return (
    <div>
      <PageHeader
        title="Amenidades"
        description="Áreas comunes y servicios disponibles para los residentes"
        actions={<CreateAmenityDialog propertyId={propertyId} />}
      />

      <div className="mb-6 max-w-xs">
        <Label className="mb-1 block text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Propiedad
        </Label>
        {propsLoading ? (
          <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
        ) : (
          <Select value={propertyId} onValueChange={setPropertyId}>
            <SelectTrigger>
              <SelectValue placeholder="Todas las propiedades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PROPERTY}>Todas las propiedades</SelectItem>
              {properties?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {selectedProperty && (
        <p className="mb-4 text-sm text-muted-foreground">
          {selectedProperty.name} · {selectedProperty.address ?? selectedProperty.city ?? ''}
        </p>
      )}

      {isLoading && <ListSkeleton rows={4} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && (amenities?.length ?? 0) === 0 && (
        <EmptyState
          title="Sin amenidades"
          description={
            propertyId
              ? 'Esta propiedad no tiene amenidades configuradas. Crea la primera.'
              : 'Selecciona una propiedad para ver o crear amenidades.'
          }
        />
      )}

      {!isLoading && !isError && amenities && amenities.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {amenities
            .slice()
            .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
            .map((amenity) => (
              <AmenityCard key={amenity.id} amenity={amenity} propertyId={propertyId || amenity.property_id} />
            ))}
        </div>
      )}
    </div>
  );
}
