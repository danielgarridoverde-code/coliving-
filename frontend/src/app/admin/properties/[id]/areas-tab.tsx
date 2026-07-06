'use client';

import React, { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, Clock, DollarSign, Pencil, Shield, ShieldOff, Loader2, X, CalendarRange, Users2, Utensils, Wind, Dumbbell, Waves, Flame, Armchair, Gamepad2, Film, Sun, Star, BookOpen, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import {
  usePropertyAmenities,
  useCreateAmenity,
  useUpdateAmenity,
  useDeleteAmenity,
  useAmenityRestrictions,
  useSetRestriction,
  useRemoveRestriction,
} from '@/features/amenities/hooks';
import { useResidents } from '@/features/residents/hooks';
import type { PropertyAmenity } from '@/types/domain';

// ─── Catalog ──────────────────────────────────────────────────────────────────

type AreaKind = 'schedule' | 'reservation';

interface CatalogEntry {
  key: string;
  name: string;
  Icon: LucideIcon;
  kind: AreaKind;
  defaultAccessType: 'LIBRE' | 'DIA' | 'HORA';
}

const AREA_CATALOG: CatalogEntry[] = [
  // Schedule — acceso libre con horario
  { key: 'cocina',     name: 'Cocina',           Icon: Utensils,  kind: 'schedule',    defaultAccessType: 'LIBRE' },
  { key: 'lavanderia', name: 'Lavandería',        Icon: Wind,      kind: 'schedule',    defaultAccessType: 'LIBRE' },
  // Reservation — requieren reserva
  { key: 'gimnasio',   name: 'Gimnasio',          Icon: Dumbbell,  kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'piscina',    name: 'Piscina',           Icon: Waves,     kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'bbq',        name: 'Área BBQ',          Icon: Flame,     kind: 'reservation', defaultAccessType: 'DIA'   },
  { key: 'sala',       name: 'Sala Común',        Icon: Armchair,  kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'juegos',     name: 'Sala de Juegos',    Icon: Gamepad2,  kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'cine',       name: 'Sala de Cine',      Icon: Film,      kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'terraza',    name: 'Terraza',           Icon: Sun,       kind: 'reservation', defaultAccessType: 'DIA'   },
  { key: 'salon',      name: 'Salón de Eventos',  Icon: Star,      kind: 'reservation', defaultAccessType: 'DIA'   },
  { key: 'estudio',    name: 'Sala de Estudio',   Icon: BookOpen,  kind: 'reservation', defaultAccessType: 'HORA'  },
  { key: 'parking',    name: 'Estacionamiento',   Icon: Car,       kind: 'reservation', defaultAccessType: 'DIA'   },
];

// ─── Schedule Config Form (Cocina / Lavandería) ───────────────────────────────

function ScheduleForm({
  entry, existing, propertyId, onClose,
}: {
  entry: CatalogEntry;
  existing?: PropertyAmenity;
  propertyId: string;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(existing?.opening_time?.slice(0, 5) ?? '06:00');
  const [close, setClose] = useState(existing?.closing_time?.slice(0, 5) ?? '22:00');
  const [err, setErr] = useState('');
  const createAmenity = useCreateAmenity();
  const updateAmenity = useUpdateAmenity(propertyId);
  const isPending = createAmenity.isPending || updateAmenity.isPending;

  const handleSave = () => {
    if (!open || !close) { setErr('Ingresa el horario completo.'); return; }
    setErr('');
    const payload = {
      name: entry.name,
      icon: entry.key,
      access_type: 'LIBRE' as const,
      opening_time: open,
      closing_time: close,
      deposit_required: false,
      max_daily_bookings: 0,
    };
    const cb = { onSuccess: onClose, onError: (e: unknown) => setErr(e instanceof ApiError ? e.message : 'Error guardando') };
    if (existing) {
      updateAmenity.mutate({ id: existing.id, dto: payload }, cb);
    } else {
      createAmenity.mutate({ property_id: propertyId, ...payload }, cb);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 pb-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-[10px]" style={{ background: 'rgba(0,0,0,0.05)' }}>
          <entry.Icon className="h-4.5 w-4.5" style={{ color: '#5F7488' }} />
        </div>
        <div>
          <p className="font-semibold">{entry.name}</p>
          <p className="text-xs text-muted-foreground">Acceso libre · Configura el horario disponible</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Abre</Label>
          <Input type="time" value={open} onChange={e => setOpen(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Cierra</Label>
          <Input type="time" value={close} onChange={e => setClose(e.target.value)} />
        </div>
      </div>

      {err && <p className="text-xs text-destructive">{err}</p>}

      <div className="flex gap-2 pt-1">
        <Button size="sm" className="flex-1" onClick={handleSave} disabled={isPending}>
          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
          Guardar horario
        </Button>
        <Button size="sm" variant="outline" onClick={onClose}>Cancelar</Button>
      </div>
    </div>
  );
}

// ─── Reservation Config Form ──────────────────────────────────────────────────

function ReservationForm({
  entry, existing, propertyId, onClose,
}: {
  entry: CatalogEntry;
  existing?: PropertyAmenity;
  propertyId: string;
  onClose: () => void;
}) {
  const [accessType, setAccessType] = useState<'HORA' | 'DIA'>(
    (existing?.access_type === 'DIA' ? 'DIA' : existing?.access_type === 'HORA' ? 'HORA' : null) ??
    (entry.defaultAccessType === 'DIA' ? 'DIA' : 'HORA'),
  );
  const [price, setPrice] = useState(
    existing?.deposit_required && existing?.deposit_amount != null
      ? String(existing.deposit_amount)
      : '',
  );
  const [openT, setOpenT] = useState(existing?.opening_time?.slice(0, 5) ?? '08:00');
  const [closeT, setCloseT] = useState(existing?.closing_time?.slice(0, 5) ?? '20:00');
  const [maxBookings, setMaxBookings] = useState(String(existing?.max_daily_bookings ?? 1));
  const [err, setErr] = useState('');
  const createAmenity = useCreateAmenity();
  const updateAmenity = useUpdateAmenity(propertyId);
  const isPending = createAmenity.isPending || updateAmenity.isPending;

  const handleSave = () => {
    const parsedPrice = parseFloat(price);
    if (price && (isNaN(parsedPrice) || parsedPrice < 0)) { setErr('Precio inválido.'); return; }
    if (!openT || !closeT) { setErr('Ingresa el horario disponible.'); return; }
    setErr('');

    const hasPrice = !!price && !isNaN(parsedPrice) && parsedPrice > 0;
    const payload = {
      name: entry.name,
      icon: entry.key,
      access_type: accessType,
      opening_time: openT,
      closing_time: closeT,
      deposit_required: hasPrice,
      deposit_amount: hasPrice ? parsedPrice : undefined,
      max_daily_bookings: parseInt(maxBookings) || 1,
    };
    const cb = { onSuccess: onClose, onError: (e: unknown) => setErr(e instanceof ApiError ? e.message : 'Error guardando') };
    if (existing) {
      updateAmenity.mutate({ id: existing.id, dto: payload }, cb);
    } else {
      createAmenity.mutate({ property_id: propertyId, ...payload }, cb);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 pb-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-[10px]" style={{ background: 'rgba(0,0,0,0.05)' }}>
          <entry.Icon className="h-4.5 w-4.5" style={{ color: '#5F7488' }} />
        </div>
        <div>
          <p className="font-semibold">{entry.name}</p>
          <p className="text-xs text-muted-foreground">Área con reserva</p>
        </div>
      </div>

      {/* Reservation type */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tipo de reserva</Label>
        <div className="grid grid-cols-2 gap-2">
          {(['HORA', 'DIA'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setAccessType(t)}
              className="rounded-[10px] border py-2.5 text-sm font-medium transition-all"
              style={{
                background: accessType === t ? '#0071E3' : 'white',
                color: accessType === t ? 'white' : '#5F7488',
                borderColor: accessType === t ? '#0071E3' : 'rgba(0,0,0,0.12)',
              }}
            >
              {t === 'HORA' ? 'Por hora' : 'Por día'}
            </button>
          ))}
        </div>
      </div>

      {/* Reservation price */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Monto de reserva (USD) <span className="normal-case text-muted-foreground font-normal">· dejar en $0 si es gratis</span>
        </Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">$</span>
          <Input
            type="number"
            min="0"
            step="0.50"
            placeholder="0.00"
            className="pl-7"
            value={price}
            onChange={e => setPrice(e.target.value)}
          />
        </div>
      </div>

      {/* Available hours */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Disponible desde</Label>
          <Input type="time" value={openT} onChange={e => setOpenT(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Hasta</Label>
          <Input type="time" value={closeT} onChange={e => setCloseT(e.target.value)} />
        </div>
      </div>

      {/* Max bookings per day (only DIA) */}
      {accessType === 'DIA' && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Reservas máx. por día
          </Label>
          <Input
            type="number"
            min="1"
            value={maxBookings}
            onChange={e => setMaxBookings(e.target.value)}
          />
        </div>
      )}

      {err && <p className="text-xs text-destructive">{err}</p>}

      <div className="flex gap-2 pt-1">
        <Button size="sm" className="flex-1" onClick={handleSave} disabled={isPending}>
          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
          Guardar
        </Button>
        <Button size="sm" variant="outline" onClick={onClose}>Cancelar</Button>
      </div>
    </div>
  );
}

// ─── Area Config Dialog ───────────────────────────────────────────────────────

function AreaConfigDialog({
  entry, existing, propertyId, open, onClose,
}: {
  entry: CatalogEntry;
  existing?: PropertyAmenity;
  propertyId: string;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{existing ? 'Editar área' : 'Configurar área'}</DialogTitle>
        </DialogHeader>
        {entry.kind === 'schedule'
          ? <ScheduleForm entry={entry} existing={existing} propertyId={propertyId} onClose={onClose} />
          : <ReservationForm entry={entry} existing={existing} propertyId={propertyId} onClose={onClose} />
        }
      </DialogContent>
    </Dialog>
  );
}

// ─── Restrictions Dialog ──────────────────────────────────────────────────────

function RestrictionsDialog({ amenity, residents }: { amenity: PropertyAmenity; residents: Array<{ id: string; first_name: string; last_name: string }> }) {
  const [open, setOpen] = useState(false);
  const [residentId, setResidentId] = useState('');
  const [reason, setReason] = useState('');
  const { data: restrictions, isLoading } = useAmenityRestrictions(amenity.id);
  const setRestriction = useSetRestriction(amenity.id);
  const removeRestriction = useRemoveRestriction(amenity.id);

  const handleAdd = () => {
    if (!residentId) return;
    setRestriction.mutate({ resident_id: residentId, blocked: true, reason: reason || undefined }, {
      onSuccess: () => { setResidentId(''); setReason(''); },
    });
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <Shield className="h-3 w-3" />
        Restricciones {(restrictions?.length ?? 0) > 0 && `(${restrictions!.length})`}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{amenity.name} · Acceso restringido</DialogTitle>
          </DialogHeader>

          {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}

          {!isLoading && (restrictions?.length ?? 0) === 0 && (
            <p className="text-sm text-muted-foreground">Ningún residente tiene restricción en esta área.</p>
          )}

          {(restrictions ?? []).map(r => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {[r.resident_first_name, r.resident_last_name].filter(Boolean).join(' ') || r.resident_id.slice(0, 8)}
                </p>
                {r.reason && <p className="text-xs text-muted-foreground">{r.reason}</p>}
              </div>
              <button
                onClick={() => removeRestriction.mutate(r.id)}
                disabled={removeRestriction.isPending}
                className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
              >
                <ShieldOff className="h-4 w-4" />
              </button>
            </div>
          ))}

          <div className="space-y-2 border-t pt-3 mt-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Agregar restricción</p>
            <Select value={residentId} onValueChange={setResidentId}>
              <SelectTrigger><SelectValue placeholder="Seleccionar residente…" /></SelectTrigger>
              <SelectContent>
                {residents.map(r => (
                  <SelectItem key={r.id} value={r.id}>
                    {[r.first_name, r.last_name].filter(Boolean).join(' ') || r.id.slice(0, 8)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Motivo (opcional)" value={reason} onChange={e => setReason(e.target.value)} />
            <Button size="sm" className="w-full" onClick={handleAdd} disabled={!residentId || setRestriction.isPending}>
              {setRestriction.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
              Bloquear acceso
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Catalog Card ─────────────────────────────────────────────────────────────

function CatalogCard({
  entry, amenity, propertyId, residents,
}: {
  entry: CatalogEntry;
  amenity?: PropertyAmenity;
  propertyId: string;
  residents: Array<{ id: string; first_name: string; last_name: string }>;
}) {
  const [configOpen, setConfigOpen] = useState(false);
  const updateAmenity = useUpdateAmenity(propertyId);
  const deleteAmenity = useDeleteAmenity(propertyId);

  const isActive = !!amenity && amenity.active;

  const scheduleLabel = amenity?.opening_time
    ? `${amenity.opening_time.slice(0, 5)} – ${amenity.closing_time?.slice(0, 5) ?? ''}`
    : null;

  const priceLabel = amenity?.deposit_required && amenity?.deposit_amount != null
    ? formatMoney(amenity.deposit_amount)
    : amenity ? 'Gratis' : null;

  const typeLabel = amenity?.access_type === 'HORA'
    ? 'Por hora'
    : amenity?.access_type === 'DIA'
    ? 'Por día'
    : amenity?.access_type === 'LIBRE'
    ? 'Libre'
    : null;

  return (
    <>
      <div
        className="relative rounded-[14px] border p-4 transition-all"
        style={{
          borderColor: isActive ? 'rgba(0,122,255,0.25)' : 'rgba(0,0,0,0.07)',
          background: isActive ? 'rgba(0,122,255,0.04)' : '#F8F6F2',
          opacity: amenity && !amenity.active ? 0.5 : 1,
        }}
      >
        {/* Active indicator */}
        {isActive && (
          <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full" style={{ background: '#3DAA6E' }}>
            <Check className="h-3 w-3 text-white" strokeWidth={3} />
          </span>
        )}

        {/* Header */}
        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]" style={{ background: 'rgba(0,0,0,0.05)' }}>
            <entry.Icon className="h-4 w-4" style={{ color: '#5F7488' }} />
          </div>
          <p className="font-semibold text-sm leading-tight">{entry.name}</p>
        </div>

        {/* Config summary */}
        {amenity && (
          <div className="space-y-0.5 mb-3">
            {scheduleLabel && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3 shrink-0" /> {scheduleLabel}
              </p>
            )}
            {entry.kind === 'reservation' && priceLabel && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <DollarSign className="h-3 w-3 shrink-0" /> {priceLabel} · {typeLabel}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        {isActive ? (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <button
                onClick={() => setConfigOpen(true)}
                className="flex-1 flex items-center justify-center gap-1 rounded-[8px] border py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <Pencil className="h-3 w-3" /> Editar
              </button>
              <button
                onClick={() => updateAmenity.mutate({ id: amenity!.id, dto: { active: false } })}
                disabled={updateAmenity.isPending}
                className="flex-1 flex items-center justify-center gap-1 rounded-[8px] border py-1.5 text-xs font-medium text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-3 w-3" /> Quitar
              </button>
            </div>
            <RestrictionsDialog amenity={amenity!} residents={residents} />
          </div>
        ) : amenity && !amenity.active ? (
          <button
            onClick={() => updateAmenity.mutate({ id: amenity.id, dto: { active: true } })}
            disabled={updateAmenity.isPending}
            className="w-full rounded-[8px] border py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Reactivar
          </button>
        ) : (
          <button
            onClick={() => setConfigOpen(true)}
            className="w-full rounded-[8px] border py-1.5 text-xs font-medium transition-colors"
            style={{ borderColor: '#1D1D1F', color: '#1D1D1F', background: 'rgba(0,122,255,0.06)' }}
          >
            + Agregar
          </button>
        )}
      </div>

      <AreaConfigDialog
        entry={entry}
        existing={amenity}
        propertyId={propertyId}
        open={configOpen}
        onClose={() => setConfigOpen(false)}
      />
    </>
  );
}

// ─── Main Tab ─────────────────────────────────────────────────────────────────

export function AreasTab({ propertyId }: { propertyId: string }) {
  const { data: amenities, isLoading, isError, error, refetch } = usePropertyAmenities(propertyId);
  const { data: residents } = useResidents('ACTIVE', propertyId);

  // Match catalog entries to existing amenities by icon key
  const amenityMap = new Map<string, PropertyAmenity>();
  (amenities ?? []).forEach(a => { if (a.icon) amenityMap.set(a.icon, a); });

  // Custom amenities not in catalog
  const catalogKeys = new Set(AREA_CATALOG.map(e => e.key));
  const customAmenities = (amenities ?? []).filter(a => !a.icon || !catalogKeys.has(a.icon));

  const activeCount = (amenities ?? []).filter(a => a.active).length;

  if (isLoading) return <ListSkeleton rows={6} />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  const residentsList = (residents ?? []).map(r => ({
    id: r.id,
    first_name: r.first_name ?? '',
    last_name: r.last_name ?? '',
  }));

  return (
    <div className="space-y-4">
      {/* Header strip */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Áreas disponibles</p>
          <p className="text-xs text-muted-foreground">
            {activeCount} {activeCount === 1 ? 'área activa' : 'áreas activas'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> Horario
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarRange className="h-3.5 w-3.5" /> Reserva
          </span>
        </div>
      </div>

      {/* Section: schedule */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
          <Clock className="h-3 w-3" /> Acceso por horario
        </p>
        <div className="grid grid-cols-2 gap-2">
          {AREA_CATALOG.filter(e => e.kind === 'schedule').map(entry => (
            <CatalogCard
              key={entry.key}
              entry={entry}
              amenity={amenityMap.get(entry.key)}
              propertyId={propertyId}
              residents={residentsList}
            />
          ))}
        </div>
      </div>

      {/* Section: reservations */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
          <CalendarRange className="h-3 w-3" /> Requieren reserva
        </p>
        <div className="grid grid-cols-2 gap-2">
          {AREA_CATALOG.filter(e => e.kind === 'reservation').map(entry => (
            <CatalogCard
              key={entry.key}
              entry={entry}
              amenity={amenityMap.get(entry.key)}
              propertyId={propertyId}
              residents={residentsList}
            />
          ))}
        </div>
      </div>

      {/* Custom areas (not in catalog) */}
      {customAmenities.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Otras áreas
          </p>
          <div className="space-y-2">
            {customAmenities.map(a => (
              <div key={a.id} className="flex items-center gap-3 rounded-[12px] border px-4 py-3"
                style={{ borderColor: 'rgba(0,0,0,0.07)' }}>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{a.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.opening_time?.slice(0, 5)} – {a.closing_time?.slice(0, 5)}
                    {a.deposit_required && a.deposit_amount ? ` · ${formatMoney(a.deposit_amount)}` : ''}
                  </p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${a.active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {a.active ? 'Activa' : 'Inactiva'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
