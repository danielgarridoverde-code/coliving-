'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Wrench, X, ChevronDown, CheckCircle } from 'lucide-react';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Pagination } from '@/components/ui/pagination';
import { useProperties, useRooms, usePlaces } from '@/features/properties/hooks';
import { useTicketsPaged, useCreateTicket, useSetTicketStatus, useCreateMaintenanceOrder } from '@/features/operations/hooks';
import { TICKET_CATEGORIES, TICKET_STATUSES } from '@/features/operations/api';
import { ApiError } from '@/lib/api-client';
import type { Ticket } from '@/types/domain';

// ── Tokens ──────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const T      = '#0071E3';
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const RED    = '#FF3B30';
const REDBG  = 'rgba(255,59,48,.10)';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.09)';

// ── Label maps ───────────────────────────────────────────────────────────────
const CAT_LABEL: Record<string, string> = {
  TRASH: 'Basura',
  BATHROOM: 'Baño',
  KITCHEN_DIRTY: 'Cocina sucia',
  KITCHEN_OCCUPIED: 'Cocina ocupada',
  HOT: 'Temperatura alta',
  COLD: 'Temperatura baja',
  DAMAGE_ROOM: 'Daño en habitación',
  DAMAGE_COMMON: 'Daño en área común',
  OTHER: 'Otro',
};

const STATUS_LABEL: Record<string, string> = {
  NEW: 'Nuevo', IN_REVIEW: 'En revisión', ASSIGNED: 'Asignado',
  IN_PROGRESS: 'En progreso', RESOLVED: 'Resuelto', CLOSED: 'Cerrado',
};
const STATUS_COLOR: Record<string, { bg: string; text: string }> = {
  NEW:         { bg: ORBG,  text: OR    },
  IN_REVIEW:   { bg: `${T}15`, text: T  },
  ASSIGNED:    { bg: `${T}15`, text: T  },
  IN_PROGRESS: { bg: 'rgba(155,109,202,.10)', text: '#9B6DCA' },
  RESOLVED:    { bg: GBG,   text: G     },
  CLOSED:      { bg: 'rgba(143,160,176,.12)', text: G3 },
};
const PRIORITY_COLOR: Record<string, { bg: string; text: string }> = {
  LOW:      { bg: 'rgba(143,160,176,.12)', text: G3 },
  MEDIUM:   { bg: ORBG,  text: OR    },
  HIGH:     { bg: REDBG, text: RED   },
  CRITICAL: { bg: REDBG, text: RED   },
};
const PRIORITY_LABEL: Record<string, string> = {
  LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', CRITICAL: 'Crítica',
};

function InputField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 5px' }}>
        {label}
      </p>
      {children}
      {error && <p style={{ fontSize: 11, color: RED, marginTop: 3 }}>{error}</p>}
    </div>
  );
}

const inputStyle = {
  width: '100%', height: 38, padding: '0 12px', borderRadius: 10,
  border: `1.5px solid ${BORDER}`, fontSize: 13, color: N,
  outline: 'none', background: '#fff',
  boxSizing: 'border-box' as const,
};

// ── Modals ───────────────────────────────────────────────────────────────────
const ticketSchema = z.object({
  property_id: z.string().min(1, 'Requerido'),
  category:    z.string().min(1, 'Requerido'),
  location_id: z.string().optional(),
  description: z.string().optional(),
});
type TicketForm = z.infer<typeof ticketSchema>;

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.4)', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 480, background: '#fff', borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,.25)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: 0 }}>{title}</p>
          <button onClick={onClose} style={{ width: 28, height: 28, border: 'none', background: 'rgba(0,0,0,.06)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} color={G3} />
          </button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

function NativeSelect({ value, onChange, disabled, children }: { value: string; onChange: (v: string) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
        style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1 }}
      >
        {children}
      </select>
      <ChevronDown size={14} color={G3} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
    </div>
  );
}

function CreateTicketModal({ onClose }: { onClose: () => void }) {
  const { data: properties } = useProperties();
  const createTicket = useCreateTicket();
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema), defaultValues: { location_id: 'NONE' },
  });
  const propertyId = watch('property_id');
  const locationId = watch('location_id');
  const { data: rooms } = useRooms(propertyId);
  const { data: places } = usePlaces(propertyId);

  const onSubmit = (values: TicketForm) => {
    const isRoom  = rooms?.some(r => r.id === values.location_id);
    const isPlace = places?.some(p => p.id === values.location_id);
    createTicket.mutate(
      { property_id: values.property_id, category: values.category, description: values.description || undefined,
        room_id: isRoom ? values.location_id : undefined, place_id: isPlace ? values.location_id : undefined },
      { onSuccess: () => { reset({ location_id: 'NONE' }); onClose(); } },
    );
  };

  return (
    <Modal title="Nuevo Ticket" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <InputField label="Propiedad *" error={errors.property_id?.message}>
          <NativeSelect value={watch('property_id') ?? ''} onChange={v => { setValue('property_id', v); setValue('location_id', 'NONE'); }}>
            <option value="">Seleccionar...</option>
            {properties?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        </InputField>
        <InputField label="Categoría *" error={errors.category?.message}>
          <NativeSelect value={watch('category') ?? ''} onChange={v => setValue('category', v)}>
            <option value="">Seleccionar...</option>
            {TICKET_CATEGORIES.map(c => <option key={c} value={c}>{CAT_LABEL[c] ?? c}</option>)}
          </NativeSelect>
        </InputField>
        <InputField label="Ubicación (opcional)">
          <NativeSelect value={locationId ?? 'NONE'} onChange={v => setValue('location_id', v)} disabled={!propertyId}>
            <option value="NONE">Sin especificar</option>
            {rooms?.map(r => <option key={r.id} value={r.id}>Hab. {r.name}</option>)}
            {places?.map(p => <option key={p.id} value={p.id}>Área: {p.name}</option>)}
          </NativeSelect>
        </InputField>
        <InputField label="Descripción">
          <textarea {...register('description')} rows={3}
            style={{ ...inputStyle, height: 'auto', padding: '10px 12px', resize: 'vertical', lineHeight: 1.5 }}
            placeholder="Describe el problema..." />
        </InputField>
        {createTicket.isError && (
          <p style={{ fontSize: 13, color: RED }}>{createTicket.error instanceof ApiError ? createTicket.error.message : 'Error al crear'}</p>
        )}
        <button type="submit" disabled={createTicket.isPending} style={{ height: 42, borderRadius: 12, background: T, color: '#fff', border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: createTicket.isPending ? 0.7 : 1 }}>
          {createTicket.isPending ? 'Creando…' : 'Crear Ticket'}
        </button>
      </form>
    </Modal>
  );
}

const maintenanceSchema = z.object({
  responsible: z.string().optional(),
  cost: z.string().optional(),
  scheduled_date: z.string().optional(),
});
type MaintenanceForm = z.infer<typeof maintenanceSchema>;

function MaintenanceModal({ ticketId, onClose }: { ticketId: string; onClose: () => void }) {
  const createOrder = useCreateMaintenanceOrder();
  const { register, handleSubmit, reset } = useForm<MaintenanceForm>({ resolver: zodResolver(maintenanceSchema) });

  const onSubmit = (values: MaintenanceForm) => {
    createOrder.mutate(
      { ticketId, input: { responsible: values.responsible || undefined, cost: values.cost ? Number(values.cost) : undefined, scheduled_date: values.scheduled_date || undefined } },
      { onSuccess: () => { reset(); onClose(); } },
    );
  };

  return (
    <Modal title="Orden de Mantenimiento" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <InputField label="Responsable (proveedor o personal)">
          <input {...register('responsible')} style={inputStyle} placeholder="Nombre del responsable" />
        </InputField>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <InputField label="Costo (USD)">
            <input type="number" step="0.01" min="0" {...register('cost')} style={inputStyle} placeholder="0.00" />
          </InputField>
          <InputField label="Fecha programada">
            <input type="date" {...register('scheduled_date')} style={inputStyle} />
          </InputField>
        </div>
        {createOrder.isError && (
          <p style={{ fontSize: 13, color: RED }}>{createOrder.error instanceof ApiError ? createOrder.error.message : 'Error'}</p>
        )}
        <button type="submit" disabled={createOrder.isPending} style={{ height: 42, borderRadius: 12, background: N, color: '#fff', border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
          {createOrder.isPending ? 'Creando…' : 'Crear Orden'}
        </button>
      </form>
    </Modal>
  );
}

// ── Ticket Card ───────────────────────────────────────────────────────────────
function TicketCard({ ticket, propertyName }: { ticket: Ticket; propertyName?: string }) {
  const setStatus = useSetTicketStatus();
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const sc = STATUS_COLOR[ticket.status]  ?? { bg: ORBG, text: OR };
  const pc = PRIORITY_COLOR[ticket.priority] ?? { bg: ORBG, text: OR };
  const isActive = !['RESOLVED', 'CLOSED'].includes(ticket.status);
  const locationText = [propertyName, ticket.place_name].filter(Boolean).join(' · ');
  const subtext = [locationText, ticket.description].filter(Boolean).join(' — ');

  return (
    <>
      {showMaintenance && <MaintenanceModal ticketId={ticket.id} onClose={() => setShowMaintenance(false)} />}
      <motion.div
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
        style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '11px 13px', boxShadow: '0 1px 6px rgba(0,0,0,.05)', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {/* Row 1: category | badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <p style={{ flex: 1, fontSize: 13, fontWeight: 700, color: N, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {CAT_LABEL[ticket.category] ?? ticket.category}
          </p>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: pc.bg, color: pc.text }}>
              {PRIORITY_LABEL[ticket.priority] ?? ticket.priority}
            </span>
            <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: sc.bg, color: sc.text }}>
              {STATUS_LABEL[ticket.status] ?? ticket.status}
            </span>
          </div>
        </div>
        {/* Row 2: location · description */}
        <p style={{ fontSize: 11, color: G3, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {subtext || '—'}
        </p>
        {/* Actions */}
        {isActive && (
          <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
            <div style={{ position: 'relative' }}>
              <button onClick={() => setStatusOpen(v => !v)} style={{ height: 26, padding: '0 9px', borderRadius: 12, border: `1px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: N }}>
                Estado <ChevronDown size={10} color={G3} />
              </button>
              {statusOpen && (
                <div style={{ position: 'absolute', top: 30, left: 0, zIndex: 20, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,.08)', minWidth: 155, overflow: 'hidden' }}>
                  {TICKET_STATUSES.map(s => (
                    <button key={s} onClick={() => { setStatus.mutate({ id: ticket.id, status: s }); setStatusOpen(false); }}
                      style={{ width: '100%', padding: '8px 13px', textAlign: 'left', border: 'none', background: ticket.status === s ? `${T}10` : '#fff', cursor: 'pointer', fontSize: 13, fontWeight: ticket.status === s ? 700 : 400, color: ticket.status === s ? T : N, display: 'flex', alignItems: 'center', gap: 7 }}>
                      {ticket.status === s && <CheckCircle size={10} color={T} />}
                      {STATUS_LABEL[s] ?? s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setShowMaintenance(true)} style={{ height: 26, padding: '0 9px', borderRadius: 12, border: `1px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: N }}>
              <Wrench size={10} color={G3} /> Orden
            </button>
          </div>
        )}
      </motion.div>
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
const STATUS_TABS = ['ALL', ...TICKET_STATUSES] as const;

export default function TicketsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => { setOffset(0); }, [statusFilter, query]);

  const resolvedStatus = statusFilter === 'ALL' ? undefined : statusFilter;
  const { data, isLoading, isError, error, refetch } = useTicketsPaged(resolvedStatus, undefined, limit, offset);
  const { data: properties } = useProperties();
  const propertyNames = new Map((properties ?? []).map(p => [p.id, p.name]));

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(t =>
      t.description?.toLowerCase().includes(q) ||
      (CAT_LABEL[t.category] ?? t.category).toLowerCase().includes(q),
    );
  }, [rows, query]);

  const countByStatus = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of rows) { map[t.status] = (map[t.status] ?? 0) + 1; }
    return map;
  }, [rows]);

  return (
    <div style={{  }}>
      {showCreate && <CreateTicketModal onClose={() => setShowCreate(false)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.4px', lineHeight: 1.2 }}>Tickets</h1>
          <p style={{ fontSize: 13, color: G3, margin: '3px 0 0' }}>
            {total} ticket{total !== 1 ? 's' : ''} de mantenimiento y limpieza
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} style={{ height: 38, padding: '0 16px', borderRadius: 10, background: T, color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 700 }}>
          <Plus size={15} /> Nuevo ticket
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 14 }}>
        <Search size={14} color={G3} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por descripción o categoría…"
          style={{ width: '100%', height: 38, paddingLeft: 34, paddingRight: 12, borderRadius: 10, border: `1.5px solid ${BORDER}`, fontSize: 13, color: N, outline: 'none', background: '#fff', boxSizing: 'border-box' }} />
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: 2, scrollbarWidth: 'none' }}>
        {STATUS_TABS.map(s => {
          const active = statusFilter === s;
          const cnt = s === 'ALL' ? total : (countByStatus[s] ?? 0);
          return (
            <button key={s} onClick={() => setStatusFilter(s)} style={{ height: 30, padding: '0 12px', borderRadius: 999, border: `1.5px solid ${active ? T : BORDER}`, background: active ? T : '#fff', color: active ? '#fff' : G3, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {s === 'ALL' ? 'Todos' : (STATUS_LABEL[s] ?? s)}
              {cnt > 0 && <span style={{ fontSize: 10, background: active ? 'rgba(255,255,255,.25)' : `${T}18`, color: active ? '#fff' : T, borderRadius: 999, padding: '0 5px', minWidth: 16, textAlign: 'center' }}>{cnt}</span>}
            </button>
          );
        })}
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filtered.length === 0 && (
        <EmptyState title={query ? 'Sin resultados' : 'Sin tickets'} description={query ? 'Intenta con otro término.' : 'Los tickets creados por residentes o personal aparecerán aquí.'} />
      )}

      {!isLoading && !isError && filtered.length > 0 && (
        <>
          <motion.div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}
            initial="hidden" animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
            {filtered.map(ticket => (
              <motion.div key={ticket.id} variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } } }}>
                <TicketCard ticket={ticket} propertyName={propertyNames.get(ticket.property_id)} />
              </motion.div>
            ))}
          </motion.div>
          <Pagination total={query.trim() ? filtered.length + offset : total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={setLimit} />
        </>
      )}
    </div>
  );
}
