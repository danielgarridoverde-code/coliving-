'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus, Trash2, Clock, ChevronLeft, ChevronRight,
  ExternalLink, CalendarDays,
} from 'lucide-react';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { useVisitSlots, useCreateSlot, useDeleteSlot } from '@/features/entrevistas/hooks';
import type { VisitSlot } from '@/features/entrevistas/api';

// ── Tokens ────────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';   // LoLô navy
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const G3     = '#5F7488';   // LoLô mid-gray
const G4     = '#8FA0B0';   // LoLô light-gray
const BORDER = 'rgba(0,0,0,.09)';

const DAY_ES   = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const DAY_FULL = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MON_ES   = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const TIMES = [
  '08:00','09:00','10:00','11:00','12:00','13:00',
  '14:00','15:00','16:00','17:00','18:00','19:00','20:00',
];

function toDateKey(iso: string) { return iso.slice(0, 10); }

function fmtHHMM(hhmm: string) {
  const h  = parseInt(hhmm);
  const m  = hhmm.slice(3);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ap}`;
}

// ── TimeCell ──────────────────────────────────────────────────────────────────
function TimeCell({
  time,
  slot,
  adding,
  onAdd,
}: {
  time: string;
  slot?: VisitSlot;
  adding: boolean;
  onAdd: (time: string) => void;
}) {
  const del             = useDeleteSlot();
  const [conf, setConf] = useState(false);
  const label           = fmtHHMM(time);
  const booked          = slot?.status === 'BOOKED';

  // empty — tap to create
  if (!slot) return (
    <button
      disabled={adding}
      onClick={() => onAdd(time)}
      style={{
        height: 58, padding: '0 14px', borderRadius: 12,
        border: '1.5px dashed rgba(0,0,0,.14)',
        background: '#FAFAFA',
        cursor: adding ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center', gap: 6,
        transition: 'border-color .12s, background .12s',
        opacity: adding ? 0.45 : 1,
      }}
      onMouseEnter={e => {
        if (!adding) {
          const el = e.currentTarget as HTMLElement;
          el.style.borderColor = N;
          el.style.background  = 'rgba(0,0,0,.025)';
        }
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = 'rgba(0,0,0,.14)';
        el.style.background  = '#FAFAFA';
      }}
    >
      <Plus size={12} color={G4} strokeWidth={2.5} />
      <span style={{ fontSize: 13, fontWeight: 500, color: G4 }}>{label}</span>
    </button>
  );

  // confirm delete
  if (conf) return (
    <div style={{
      height: 58, padding: '0 12px', borderRadius: 12,
      border: '1.5px solid rgba(217,79,61,.28)',
      background: 'rgba(217,79,61,.05)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
    }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#D94F3D', whiteSpace: 'nowrap' }}>
        {booked ? '¿Cancelar visita?' : `¿Eliminar ${label}?`}
      </span>
      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
        <button
          disabled={del.isPending}
          onClick={() => del.mutate(slot.id)}
          style={{
            height: 28, padding: '0 10px', borderRadius: 7,
            background: '#D94F3D', border: 'none', color: '#fff',
            fontSize: 11, fontWeight: 700, cursor: 'pointer',
          }}
        >
          {del.isPending ? '…' : 'Sí'}
        </button>
        <button
          onClick={() => setConf(false)}
          style={{
            height: 28, padding: '0 8px', borderRadius: 7,
            background: 'transparent', border: `1px solid ${BORDER}`,
            color: G3, fontSize: 11, cursor: 'pointer',
          }}
        >
          No
        </button>
      </div>
    </div>
  );

  // filled slot
  return (
    <div style={{
      height: 58, padding: '0 12px', borderRadius: 12,
      border: `1.5px solid ${booked ? 'rgba(61,170,110,.28)' : BORDER}`,
      background: booked ? GBG : '#FAFAFA',
      display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9, flexShrink: 0,
        background: booked ? 'rgba(61,170,110,.16)' : 'rgba(0,0,0,.04)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Clock size={13} color={booked ? G : G4} strokeWidth={2} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: N, margin: 0 }}>{label}</p>
        {booked && slot.prospect_first_name ? (
          <p style={{ fontSize: 10, color: G, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {slot.prospect_first_name} {slot.prospect_last_name}
          </p>
        ) : (
          <p style={{ fontSize: 10, fontWeight: 600, color: G, margin: 0 }}>Libre · 40 min</p>
        )}
      </div>
      {booked && slot.prospect_id && (
        <Link
          href={`/admin/prospects/${slot.prospect_id}`}
          style={{
            width: 24, height: 24, borderRadius: 6,
            background: GBG,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, textDecoration: 'none',
          }}
          title="Ver prospecto"
        >
          <ExternalLink size={10} color={G} />
        </Link>
      )}
      <button
        onClick={() => setConf(true)}
        style={{
          width: 26, height: 26, borderRadius: 7, border: 'none',
          background: 'transparent', cursor: 'pointer', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background .1s',
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(217,79,61,.12)'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
        title={booked ? 'Cancelar visita' : 'Eliminar turno'}
      >
        <Trash2 size={12} color="#D94F3D" />
      </button>
    </div>
  );
}

// ── MiniCalendar ──────────────────────────────────────────────────────────────
function MiniCalendar({
  selectedDate,
  onSelect,
  slotsMap,
}: {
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

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div style={{
      background: '#fff',
      borderRadius: 20,
      border: `1px solid ${BORDER}`,
      padding: '18px 18px 14px',
      boxShadow: '0 1px 4px rgba(0,0,0,.05)',
      flexShrink: 0,
      width: 278,
      alignSelf: 'flex-start',
    }}>
      {/* Month nav */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button
          onClick={prevMonth}
          style={{
            width: 30, height: 30, borderRadius: 8, border: 'none',
            background: 'rgba(0,0,0,.04)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background .1s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.08)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'}
        >
          <ChevronLeft size={14} color={G3} />
        </button>
        <span style={{ fontSize: 14, fontWeight: 700, color: N }}>
          {MON_ES[viewMonth]} {viewYear}
        </span>
        <button
          onClick={nextMonth}
          style={{
            width: 30, height: 30, borderRadius: 8, border: 'none',
            background: 'rgba(0,0,0,.04)', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background .1s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.08)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'}
        >
          <ChevronRight size={14} color={G3} />
        </button>
      </div>

      {/* Weekday headers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 4 }}>
        {DAY_ES.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: G4, padding: '2px 0' }}>
            {d.slice(0, 1)}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;

          const mm      = String(viewMonth + 1).padStart(2, '0');
          const dd      = String(day).padStart(2, '0');
          const dateKey = `${viewYear}-${mm}-${dd}`;
          const isToday    = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const slots      = slotsMap[dateKey] ?? [];
          const hasBooked  = slots.some(s => s.status === 'BOOKED');
          const hasSlots   = slots.length > 0;

          return (
            <button
              key={i}
              onClick={() => onSelect(dateKey)}
              style={{
                width: '100%',
                aspectRatio: '1',
                borderRadius: 8,
                border: isToday && !isSelected ? '1.5px solid rgba(0,0,0,.18)' : '1.5px solid transparent',
                background: isSelected ? N : 'transparent',
                color: isSelected ? '#fff' : isToday ? N : 'rgba(0,0,0,.72)',
                fontSize: 12,
                fontWeight: isToday || isSelected ? 700 : 400,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                padding: 0,
                transition: 'background .1s, color .1s',
              }}
              onMouseEnter={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.06)';
              }}
              onMouseLeave={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <span>{day}</span>
              {hasSlots && (
                <span style={{
                  width: 4, height: 4, borderRadius: 999,
                  background: isSelected ? 'rgba(255,255,255,.65)' : (hasBooked ? OR : G),
                  flexShrink: 0,
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{
        display: 'flex', gap: 14, justifyContent: 'center',
        marginTop: 14, paddingTop: 12, borderTop: `1px solid ${BORDER}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: G, flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: G3 }}>Disponible</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: OR, flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: G3 }}>Reservado</span>
        </div>
      </div>
    </div>
  );
}

// ── DayPanel ──────────────────────────────────────────────────────────────────
function DayPanel({
  selectedDate,
  slots,
}: {
  selectedDate: string | null;
  slots: VisitSlot[];
}) {
  const create = useCreateSlot();

  const handleAdd = (time: string) => {
    if (!selectedDate) return;
    create.mutate({
      slot_datetime: new Date(`${selectedDate}T${time}:00`).toISOString(),
      duration_min: 40,
    });
  };

  if (!selectedDate) return (
    <div style={{
      flex: 1,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#fff', borderRadius: 20, border: `1px solid ${BORDER}`,
      padding: 48,
      boxShadow: '0 1px 4px rgba(0,0,0,.05)',
      minHeight: 320,
    }}>
      <div style={{
        width: 56, height: 56, borderRadius: 16,
        background: 'rgba(0,0,0,.04)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 14,
      }}>
        <CalendarDays size={24} color={G4} strokeWidth={1.5} />
      </div>
      <p style={{ fontSize: 16, fontWeight: 700, color: N, margin: '0 0 6px', textAlign: 'center' }}>
        Selecciona un día
      </p>
      <p style={{ fontSize: 13, color: G3, margin: 0, textAlign: 'center', lineHeight: 1.5 }}>
        Haz clic en cualquier día del calendario<br />para ver o agregar horarios de entrevista.
      </p>
    </div>
  );

  const d         = new Date(selectedDate + 'T12:00:00');
  const dayName   = DAY_FULL[d.getDay()];
  const monthName = MON_ES[d.getMonth()];
  const dateLabel = `${dayName}, ${d.getDate()} de ${monthName}`;

  const existingByTime: Record<string, VisitSlot> = {};
  for (const s of slots) {
    const slotDate = new Date(s.slot_datetime);
    const hh       = String(slotDate.getHours()).padStart(2, '0');
    const mm       = String(slotDate.getMinutes()).padStart(2, '0');
    existingByTime[`${hh}:${mm}`] = s;
  }

  const available = slots.filter(s => s.status === 'AVAILABLE').length;
  const booked    = slots.filter(s => s.status === 'BOOKED').length;
  const freeCount = TIMES.length - slots.length;

  return (
    <div style={{
      flex: 1,
      background: '#fff', borderRadius: 20,
      border: `1px solid ${BORDER}`,
      boxShadow: '0 1px 4px rgba(0,0,0,.05)',
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Panel header */}
      <div style={{
        padding: '18px 22px 14px',
        borderBottom: `1px solid ${BORDER}`,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12,
      }}>
        <div>
          <p style={{ fontSize: 17, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.3px' }}>
            {dateLabel}
          </p>
          <p style={{ fontSize: 12, color: G3, margin: '3px 0 0' }}>
            {slots.length === 0
              ? 'Sin horarios — toca una hora para agregar'
              : `${available} libre${available !== 1 ? 's' : ''} · ${booked} reservado${booked !== 1 ? 's' : ''} · ${freeCount} sin asignar`
            }
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {available > 0 && (
            <span style={{ fontSize: 11, fontWeight: 700, color: G, background: GBG, borderRadius: 999, padding: '4px 10px' }}>
              {available} libre{available > 1 ? 's' : ''}
            </span>
          )}
          {booked > 0 && (
            <span style={{ fontSize: 11, fontWeight: 700, color: OR, background: ORBG, borderRadius: 999, padding: '4px 10px' }}>
              {booked} reservado{booked > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Time grid */}
      <div style={{ padding: '16px 22px 20px', overflowY: 'auto' }}>
        <p style={{
          fontSize: 10, fontWeight: 700, color: G4,
          textTransform: 'uppercase', letterSpacing: '.08em', margin: '0 0 10px',
        }}>
          Horarios disponibles — toca para agregar o eliminar
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 8,
        }}>
          {TIMES.map(t => (
            <TimeCell
              key={t}
              time={t}
              slot={existingByTime[t]}
              adding={create.isPending}
              onAdd={handleAdd}
            />
          ))}
        </div>
        {create.isError && (
          <p style={{ fontSize: 12, color: '#D94F3D', marginTop: 10 }}>
            Error al guardar el horario. Intenta de nuevo.
          </p>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function EntrevistasPage() {
  const { data, isLoading, isError, error, refetch } = useVisitSlots();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, VisitSlot[]> = {};
    for (const s of data ?? []) {
      const k = toDateKey(s.slot_datetime);
      if (!map[k]) map[k] = [];
      map[k].push(s);
    }
    return map;
  }, [data]);

  const totalAvailable = (data ?? []).filter(s => s.status === 'AVAILABLE').length;
  const totalBooked    = (data ?? []).filter(s => s.status === 'BOOKED').length;
  const selectedSlots  = selectedDate ? (grouped[selectedDate] ?? []) : [];

  return (
    <div style={{ maxWidth: 960 }}>

      {/* Header */}
      <div style={{ marginBottom: 22 }}>
        <p style={{ fontSize: 24, fontWeight: 700, color: N, letterSpacing: '-.5px', margin: 0, lineHeight: 1.15 }}>
          Horarios de Entrevista
        </p>
        <p style={{ fontSize: 13, color: G3, margin: '4px 0 0' }}>
          Selecciona un día en el calendario y elige los horarios que quieres habilitar
        </p>
      </div>

      {/* Stats bar */}
      {!isLoading && (data ?? []).length > 0 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '7px 14px', borderRadius: 10,
            background: GBG, border: '1px solid rgba(61,170,110,.2)',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: 999, background: G, flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: G }}>
              {totalAvailable} disponible{totalAvailable !== 1 ? 's' : ''}
            </span>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '7px 14px', borderRadius: 10,
            background: ORBG, border: '1px solid rgba(224,122,95,.2)',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: 999, background: OR, flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: OR }}>
              {totalBooked} reservado{totalBooked !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}

      {isLoading && <ListSkeleton rows={3} />}
      {isError   && <ErrorState error={error} onRetry={refetch} />}

      {!isLoading && !isError && (
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <MiniCalendar
            selectedDate={selectedDate}
            onSelect={setSelectedDate}
            slotsMap={grouped}
          />
          <DayPanel
            selectedDate={selectedDate}
            slots={selectedSlots}
          />
        </div>
      )}
    </div>
  );
}
