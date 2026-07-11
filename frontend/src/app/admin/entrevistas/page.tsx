'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus, Trash2, Clock, ChevronLeft, ChevronRight, ExternalLink, X, Loader2,
} from 'lucide-react';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useVisitSlots, useCreateSlot, useDeleteSlot, useClearAvailableSlots } from '@/features/entrevistas/hooks';
import { useAllRooms, useProperties } from '@/features/properties/hooks';
import { formatMoney } from '@/lib/utils';
import type { VisitSlot } from '@/features/entrevistas/api';
import type { Room, Property } from '@/types/domain';

// ── Tokens ────────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const T      = '#0071E3';
const TBG    = 'rgba(0,113,227,.08)';
const G3     = '#5F7488';
const G4     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.09)';

const DAY_ES   = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const DAY_FULL = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MON_ES   = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const TIMES = [
  '08:00','09:00','10:00','11:00','12:00','13:00',
  '14:00','15:00','16:00','17:00','18:00','19:00','20:00',
];

// Color palette per room letter
const ROOM_COLORS = [
  '#0071E3','#3DAA6E','#FF9500','#AF52DE','#30B0C7',
  '#5856D6','#FF6B00','#5AC8FA','#34C759','#007AFF',
];
function roomColor(name: string) {
  const idx = name.charCodeAt(0) % ROOM_COLORS.length;
  return ROOM_COLORS[idx];
}

function toDateKey(iso: string) { return iso.slice(0, 10); }

function fmtHHMM(hhmm: string) {
  const h  = parseInt(hhmm);
  const m  = hhmm.slice(3);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ap}`;
}

// ── iOS Toggle ────────────────────────────────────────────────────────────────
function Toggle({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!on)}
      style={{
        width: 50, height: 30, borderRadius: 15,
        background: on ? T : 'rgba(0,0,0,.18)',
        border: 'none', padding: 3, cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center',
        justifyContent: on ? 'flex-end' : 'flex-start',
        transition: 'background .2s',
        flexShrink: 0, opacity: disabled ? 0.45 : 1,
        boxShadow: on ? '0 0 0 1px rgba(0,113,227,.3)' : 'none',
      }}
      title={disabled ? 'Habitación ocupada — no se pueden agendar visitas' : on ? 'Deshabilitar visitas' : 'Habilitar visitas'}
    >
      <span style={{
        width: 24, height: 24, borderRadius: 12, background: '#fff',
        boxShadow: '0 1px 4px rgba(0,0,0,.25)',
        transition: 'all .2s',
        flexShrink: 0,
      }} />
    </button>
  );
}

// ── TimeButton ──────────────────────────────────────────────────────────────
function TimeButton({
  time, slot, roomId, adding, onAdd, onDelete,
}: {
  time: string; slot?: VisitSlot; roomId: string; adding: boolean; onAdd: (time: string) => void; onDelete: (id: string) => void;
}) {
  const label = fmtHHMM(time);
  const isUnselected = !slot;
  const isSelected = slot?.status === 'AVAILABLE' && slot?.room_id === roomId; // Assigned to this room
  const isAvailableGlobal = slot?.status === 'AVAILABLE' && !slot?.room_id; // Exists but unassigned globally
  const isBooked = slot?.status === 'BOOKED';
  const isCancelled = slot?.status === 'CANCELLED';

  return (
    <button
      disabled={adding}
      onClick={() => {
        if (isUnselected || isAvailableGlobal || isCancelled) {
          // Click to add
          onAdd(time);
        } else if ((isSelected || isBooked) && slot?.id) {
          // Click to remove
          onDelete(slot.id);
        }
      }}
      style={{
        aspectRatio: '1', borderRadius: 10,
        border: isUnselected ? '1.5px dashed rgba(0,0,0,.14)' : `1.5px solid ${isBooked ? 'rgba(61,170,110,.28)' : isSelected ? 'rgba(0,113,227,.28)' : BORDER}`,
        background: isBooked ? GBG : isSelected ? TBG : isUnselected ? '#FAFAFA' : '#fff',
        cursor: adding ? 'not-allowed' : 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
        padding: '8px', transition: 'all .1s',
        opacity: adding ? 0.45 : 1,
      }}
      onMouseEnter={e => {
        if (!adding) {
          const el = e.currentTarget as HTMLElement;
          el.style.background = isBooked ? 'rgba(61,170,110,.15)' : isSelected ? 'rgba(0,113,227,.12)' : isUnselected ? 'rgba(0,0,0,.04)' : 'rgba(0,0,0,.02)';
        }
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.background = isBooked ? GBG : isSelected ? TBG : isUnselected ? '#FAFAFA' : '#fff';
      }}
      title={isUnselected ? `Agregar ${label}` : isSelected ? `Eliminar ${label}` : isBooked ? `Eliminar ${label} (reservado)` : `${label}`}
    >
      {isUnselected ? (
        <>
          <Plus size={9} color={G4} strokeWidth={2.5} />
          <span style={{ fontSize: 10, fontWeight: 500, color: G4 }}>{label}</span>
        </>
      ) : isBooked ? (
        <>
          <span style={{ fontSize: 11, fontWeight: 700, color: G }}>{label}</span>
          {slot?.prospect_first_name && <span style={{ fontSize: 8, color: G, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>{slot.prospect_first_name.split(' ')[0]}</span>}
        </>
      ) : isSelected ? (
        <>
          <span style={{ fontSize: 11, fontWeight: 700, color: T }}>{label}</span>
          <span style={{ fontSize: 8, color: T, fontWeight: 600 }}>✓</span>
        </>
      ) : (
        <>
          <span style={{ fontSize: 11, fontWeight: 700, color: N }}>{label}</span>
        </>
      )}
    </button>
  );
}

// ── MiniCalendar ──────────────────────────────────────────────────────────────
function MiniCalendar({ selectedDate, onSelect, slotsMap }: {
  selectedDate: string | null;
  onSelect: (date: string) => void;
  slotsMap: Record<string, VisitSlot[]>;
}) {
  const today                     = new Date();
  const [viewYear, setViewYear]   = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay    = new Date(viewYear, viewMonth, 1).getDay();
  const todayKey    = today.toISOString().slice(0, 10);

  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); };

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div style={{ background: '#fff', borderRadius: 18, border: `1px solid ${BORDER}`, padding: '16px 16px 12px', boxShadow: '0 1px 4px rgba(0,0,0,.05)', flexShrink: 0, width: '100%', maxWidth: 240, alignSelf: 'flex-start' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <button onClick={prevMonth} style={{ width: 28, height: 28, borderRadius: 8, border: 'none', background: 'rgba(0,0,0,.04)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .1s' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.08)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'}>
          <ChevronLeft size={13} color={G3} />
        </button>
        <span style={{ fontSize: 13, fontWeight: 700, color: N }}>{MON_ES[viewMonth]} {viewYear}</span>
        <button onClick={nextMonth} style={{ width: 28, height: 28, borderRadius: 8, border: 'none', background: 'rgba(0,0,0,.04)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .1s' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.08)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'}>
          <ChevronRight size={13} color={G3} />
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 4 }}>
        {DAY_ES.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: G4, padding: '2px 0' }}>{d.slice(0,1)}</div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const mm = String(viewMonth + 1).padStart(2,'0');
          const dd = String(day).padStart(2,'0');
          const dateKey    = `${viewYear}-${mm}-${dd}`;
          const isToday    = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const daySlots   = slotsMap[dateKey] ?? [];
          const hasBooked  = daySlots.some(s => s.status === 'BOOKED');
          const hasSlots   = daySlots.length > 0;
          return (
            <button key={i} onClick={() => onSelect(dateKey)}
              style={{ width: '100%', aspectRatio: '1', borderRadius: 12, border: isToday && !isSelected ? '1.5px solid rgba(0,0,0,.18)' : '1.5px solid transparent', background: isSelected ? N : 'transparent', color: isSelected ? '#fff' : isToday ? N : 'rgba(0,0,0,.72)', fontSize: 11, fontWeight: isToday || isSelected ? 700 : 400, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, padding: 0, transition: 'background .1s, color .1s' }}
              onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.06)'; }}
              onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
              <span>{day}</span>
              {hasSlots && <span style={{ width: 4, height: 4, borderRadius: 999, background: isSelected ? 'rgba(255,255,255,.65)' : (hasBooked ? T : G), flexShrink: 0 }} />}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 12, paddingTop: 10, borderTop: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: G, flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: G3 }}>Disponible</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: T, flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: G3 }}>Reservado</span>
        </div>
      </div>
    </div>
  );
}

// ── DayPanel ──────────────────────────────────────────────────────────────────
function DayPanel({ selectedDate, slots, roomId }: {
  selectedDate: string | null;
  slots: VisitSlot[];
  roomId: string;
}) {
  const create = useCreateSlot();
  const del = useDeleteSlot();

  const handleAdd = (time: string) => {
    if (!selectedDate) return;
    // Use local time (no Z suffix) to preserve user's selected time
    const dt = new Date(`${selectedDate}T${time}:00`);
    create.mutate({
      slot_datetime: dt.toISOString(),
      duration_min: 40,
      room_id: roomId,
    });
  };

  if (!selectedDate) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', borderRadius: 18, border: `1px solid ${BORDER}`, padding: 36, boxShadow: '0 1px 4px rgba(0,0,0,.05)', minHeight: 260, width: '100%' }}>
      <ChevronLeft size={20} color={G4} strokeWidth={1.5} style={{ opacity: 0 }} />
      <p style={{ fontSize: 15, fontWeight: 600, color: G4, margin: 0, textAlign: 'center' }}>Selecciona un día en el calendario</p>
    </div>
  );

  const d         = new Date(selectedDate + 'T12:00:00');
  const dayName   = DAY_FULL[d.getDay()];
  const monthName = MON_ES[d.getMonth()];
  const dateLabel = `${dayName}, ${d.getDate()} de ${monthName}`;

  const existingByTime: Record<string, VisitSlot> = {};
  for (const s of slots) {
    const slotDate = new Date(s.slot_datetime);
    const hh = String(slotDate.getHours()).padStart(2, '0');
    const mm = String(slotDate.getMinutes()).padStart(2, '0');
    existingByTime[`${hh}:${mm}`] = s;
  }

  const available  = slots.filter(s => s.status === 'AVAILABLE').length;
  const booked     = slots.filter(s => s.status === 'BOOKED').length;
  const freeCount  = TIMES.length - slots.length;

  return (
    <div style={{ flex: 1, background: '#fff', borderRadius: 18, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,.05)', overflow: 'hidden', display: 'flex', flexDirection: 'column', width: '100%', minHeight: 260 }}>
      <div style={{ padding: '16px 20px 12px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p style={{ fontSize: 13, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.2px' }}>{dateLabel}</p>
          <p style={{ fontSize: 11.5, color: G3, margin: '3px 0 0' }}>
            {slots.length === 0
              ? 'Sin horarios — toca una hora para agregar'
              : `${available} libre${available !== 1 ? 's' : ''} · ${booked} reservado${booked !== 1 ? 's' : ''} · ${freeCount} sin asignar`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
          {available > 0 && <span style={{ fontSize: 10.5, fontWeight: 700, color: G, background: GBG, borderRadius: 999, padding: '3px 9px' }}>{available} libre{available > 1 ? 's' : ''}</span>}
          {booked > 0 && <span style={{ fontSize: 10.5, fontWeight: 700, color: T, background: TBG, borderRadius: 999, padding: '3px 9px' }}>{booked} reservado{booked > 1 ? 's' : ''}</span>}
        </div>
      </div>
      <div style={{ padding: '12px 16px 14px', overflowY: 'auto' }}>
        <p style={{ fontSize: 9, fontWeight: 700, color: G4, textTransform: 'uppercase', letterSpacing: '.08em', margin: '0 0 8px' }}>
          Horarios
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, width: '100%' }}>
          {TIMES.map(t => (
            <TimeButton key={t} time={t} slot={existingByTime[t]} roomId={roomId} adding={create.isPending || del.isPending} onAdd={handleAdd} onDelete={(id) => del.mutate(id)} />
          ))}
        </div>
        {(create.isError || del.isError) && (
          <div style={{ fontSize: 11, color: '#FF3B30', marginTop: 8 }}>
            <p style={{ margin: 0 }}>Error al guardar. Intenta de nuevo.</p>
            {create.error && <p style={{ margin: '2px 0 0', fontSize: 10, opacity: 0.7 }}>ADD: {String(create.error)}</p>}
            {del.error && <p style={{ margin: '2px 0 0', fontSize: 10, opacity: 0.7 }}>DEL: {String(del.error)}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── RoomCard ──────────────────────────────────────────────────────────────────
function RoomCard({ room, slots, propertyName }: {
  room: Room;
  slots: VisitSlot[];
  propertyName: string;
}) {
  const isOccupied = room.status === 'OCCUPIED';
  const [open, setOpen] = useState(!isOccupied && (room.status === 'AVAILABLE' || slots.length > 0));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, VisitSlot[]> = {};
    for (const s of slots) {
      const k = toDateKey(s.slot_datetime);
      if (!map[k]) map[k] = [];
      map[k].push(s);
    }
    return map;
  }, [slots]);

  const selectedSlots  = selectedDate ? (grouped[selectedDate] ?? []) : [];
  const totalAvailable = slots.filter(s => s.status === 'AVAILABLE').length;
  const totalBooked    = slots.filter(s => s.status === 'BOOKED').length;

  const color = roomColor(room.name);
  const colorBg = `${color}14`;

  return (
    <div style={{
      background: '#fff',
      borderRadius: 20,
      border: `1.5px solid ${open && !isOccupied ? `${color}30` : BORDER}`,
      boxShadow: open && !isOccupied ? `0 2px 20px ${color}14` : '0 1px 6px rgba(0,0,0,.05)',
      marginBottom: 12,
      overflow: 'hidden',
      transition: 'border-color .2s, box-shadow .2s',
    }}>
      {/* ── Room header row ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', cursor: isOccupied ? 'default' : 'pointer' }}
        onClick={() => !isOccupied && setOpen(o => !o)}>

        {/* Room letter badge */}
        <div style={{ width: 40, height: 40, borderRadius: 12, background: colorBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 14, fontWeight: 800, color, letterSpacing: '-.5px', lineHeight: 1 }}>
            {room.name.length <= 3 ? room.name : room.name.slice(0, 2)}
          </span>
        </div>

        {/* Room info - compact */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: N, margin: '0 0 2px' }}>Hab. {room.name}</p>
          <p style={{ fontSize: 12, color: G3, margin: '0 0 4px' }}>{propertyName} · {formatMoney(room.monthly_rent)}/mes</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {isOccupied && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: 'rgba(0,0,0,.06)', color: G3 }}>Ocupada</span>}
            {!isOccupied && room.status === 'AVAILABLE' && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: GBG, color: G }}>Disp</span>}
            {!isOccupied && room.status === 'MAINTENANCE' && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: ORBG, color: OR }}>Mant</span>}
            {open && totalAvailable > 0 && <span style={{ fontSize: 10, fontWeight: 700, color: G }}>{totalAvailable} lib</span>}
            {open && totalBooked > 0 && <span style={{ fontSize: 10, fontWeight: 700, color: T }}>{totalBooked} res</span>}
          </div>
        </div>

        {/* Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <Toggle on={open && !isOccupied} onChange={v => setOpen(v)} disabled={isOccupied} />
        </div>
      </div>

      {/* ── Expanded calendar panel ── */}
      {open && !isOccupied && (
        <div style={{ padding: '12px 20px 20px', borderTop: `1px solid ${BORDER}` }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'stretch', width: '100%' }}>
            <MiniCalendar selectedDate={selectedDate} onSelect={setSelectedDate} slotsMap={grouped} />
            <DayPanel selectedDate={selectedDate} slots={selectedSlots} roomId={room.id} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── ClearConfirmBanner ────────────────────────────────────────────────────────
function ClearConfirmBanner({ count, onConfirm, onCancel, isPending }: { count: number; onConfirm: () => void; onCancel: () => void; isPending: boolean }) {
  const RED = '#FF3B30';
  const BORDER = 'rgba(0,0,0,.07)';
  return (
    <div style={{ borderRadius: 14, background: 'rgba(255,59,48,.06)', border: '1.5px solid rgba(255,59,48,.22)', padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <p style={{ fontSize: 13.5, color: RED, margin: 0, fontWeight: 600 }}>
        ¿Cancelar los {count} horarios disponibles? Los slots reservados no se tocarán.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onCancel} style={{ height: 32, padding: '0 14px', borderRadius: 10, border: `1px solid ${BORDER}`, background: '#fff', fontSize: 12.5, fontWeight: 600, color: '#1D1D1F', cursor: 'pointer' }}>
          Cancelar
        </button>
        <button onClick={onConfirm} disabled={isPending} style={{ height: 32, padding: '0 14px', borderRadius: 10, border: 'none', background: RED, fontSize: 12.5, fontWeight: 600, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          {isPending ? <><Loader2 size={13} strokeWidth={2} className="animate-spin" /> Limpiando…</> : 'Confirmar — limpiar todo'}
        </button>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function EntrevistasPage() {
  const { data: slots = [], isLoading: slotsLoading, isError: slotsError, error: slotsErr, refetch: refetchSlots } = useVisitSlots();
  const { data: rooms = [], isLoading: roomsLoading, isError: roomsError } = useAllRooms();
  const { data: properties = [] } = useProperties();
  const clearAll = useClearAvailableSlots();
  const [confirmClear, setConfirmClear] = useState(false);

  const isLoading = slotsLoading || roomsLoading;
  const isError   = slotsError || roomsError;

  const propMap = useMemo(() => {
    const m: Record<string, Property> = {};
    for (const p of properties) m[p.id] = p;
    return m;
  }, [properties]);

  const totalAvailable = slots.filter(s => s.status === 'AVAILABLE').length;
  const totalBooked    = slots.filter(s => s.status === 'BOOKED').length;

  // Sort: AVAILABLE first, then MAINTENANCE, then OCCUPIED
  const sortedRooms = useMemo(() => {
    return [...rooms].sort((a, b) => {
      const order = { AVAILABLE: 0, MAINTENANCE: 1, OCCUPIED: 2 };
      const oa = (order as Record<string, number>)[a.status] ?? 3;
      const ob = (order as Record<string, number>)[b.status] ?? 3;
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name);
    });
  }, [rooms]);

  const handleClearConfirm = () => {
    clearAll.mutate(undefined, { onSuccess: () => setConfirmClear(false) });
  };

  return (
    <div style={{ maxWidth: 980 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <div>
          <p style={{ fontSize: 18, fontWeight: 700, color: N, letterSpacing: '-.4px', margin: 0, lineHeight: 1.2 }}>Entrevistas</p>
          <p style={{ fontSize: 13, color: G3, margin: '4px 0 0' }}>
            Habilita una habitación para agendar horarios de visita. Solo aparecen fechas disponibles a los prospectos que califican.
          </p>
        </div>
      </div>

      {/* Actions row: Limpiar + Stats */}
      {!isLoading && (totalAvailable > 0 || slots.length > 0) && (
        <div style={{ display: 'flex', gap: 5, marginBottom: 14, width: '100%' }}>
          {totalAvailable > 0 && (
            <button
              onClick={() => setConfirmClear(true)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, height: 32, borderRadius: 10, border: '1.5px solid rgba(255,59,48,.3)', background: 'rgba(255,59,48,.06)', fontSize: 12, fontWeight: 600, color: '#FF3B30', cursor: 'pointer' }}
            >
              <X size={12} strokeWidth={2.5} /> Limpiar
            </button>
          )}
          {slots.length > 0 && (
            <>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '0 10px', borderRadius: 8, background: GBG, border: '1px solid rgba(61,170,110,.2)', height: 32 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: G, flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: G }}>{totalAvailable} lib</span>
              </div>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '0 10px', borderRadius: 8, background: TBG, border: '1px solid rgba(0,113,227,.2)', height: 32 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: T, flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: T }}>{totalBooked} res</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Clear confirmation banner */}
      {confirmClear && (
        <ClearConfirmBanner
          count={totalAvailable}
          onConfirm={handleClearConfirm}
          onCancel={() => setConfirmClear(false)}
          isPending={clearAll.isPending}
        />
      )}

      {isLoading && <ListSkeleton rows={3} />}
      {isError && <ErrorState error={slotsErr} onRetry={() => { refetchSlots(); }} />}

      {!isLoading && !isError && sortedRooms.length === 0 && (
        <EmptyState
          title="Sin habitaciones"
          description="Agrega habitaciones desde el panel de propiedades para poder agendar entrevistas."
        />
      )}

      {!isLoading && !isError && sortedRooms.map(room => (
        <RoomCard
          key={room.id}
          room={room}
          slots={slots.filter(s => s.room_id === room.id || s.room_id === null)}
          propertyName={propMap[room.property_id]?.name ?? ''}
        />
      ))}

      {!isLoading && !isError && sortedRooms.length > 0 && rooms.filter(r => r.status === 'OCCUPIED').length > 0 && (
        <p style={{ fontSize: 11, color: G4, textAlign: 'center', marginTop: 8 }}>
          Las habitaciones ocupadas no pueden recibir visitas hasta que el contrato finalice.
        </p>
      )}
    </div>
  );
}
