'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Plus, Trash2, Clock, ChevronLeft, ChevronRight, ExternalLink, X, Loader2,
  Mail, Phone, Building2, Briefcase, DollarSign, Calendar, Car, AlertTriangle, ExternalLink as LinkIcon,
} from 'lucide-react';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useVisitSlots, useCreateSlot, useDeleteSlot, useClearAvailableSlots, useCancelBooking, useNotifyAvailability } from '@/features/entrevistas/hooks';
import { useProspect } from '@/features/prospects/hooks';
import { useAllRooms, useProperties, useUpdateRoom } from '@/features/properties/hooks';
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

// ── Timezone de la propiedad (Smyrna, TN = Central) ─────────────────────────
// Todo el sistema de visitas trabaja en esta zona, sin importar dónde esté el
// navegador del admin, para que lo que se agenda coincida con el email y con la
// hora real en la propiedad donde el aplicante visita.
const PROPERTY_TZ = 'America/Chicago';

function tzParts(date: Date): Record<string, string> {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PROPERTY_TZ, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date).reduce((a, x) => { a[x.type] = x.value; return a; }, {} as Record<string, string>);
}

/** Wall-clock time in the property TZ ('YYYY-MM-DD','HH:MM') → UTC ISO string. */
function wallClockToISO(dateStr: string, timeStr: string): string {
  const guess = new Date(`${dateStr}T${timeStr}:00Z`);
  const p = tzParts(guess);
  const asProp = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  const offset = asProp - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString();
}

/** 'HH:MM' of a slot in the property TZ. */
function slotHHMM(iso: string): string {
  const p = tzParts(new Date(iso));
  return `${p.hour}:${p.minute}`;
}

function toDateKey(iso: string) {
  const p = tzParts(new Date(iso));
  return `${p.year}-${p.month}-${p.day}`;
}

function fmtHHMM(hhmm: string) {
  const h  = parseInt(hhmm);
  const m  = hhmm.slice(3);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ap}`;
}

/** Full property-TZ date + time label for a slot, e.g. "Lunes 13 jul · 9:00 AM". */
function slotFullLabel(iso: string) {
  const d = new Date(iso);
  const day  = new Intl.DateTimeFormat('es-MX', { timeZone: PROPERTY_TZ, weekday: 'long', day: 'numeric', month: 'short' }).format(d);
  const time = new Intl.DateTimeFormat('es-MX', { timeZone: PROPERTY_TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
  return `${day.charAt(0).toUpperCase() + day.slice(1)} · ${time} · hora Central (CT)`;
}

// ── Booked visit detail modal (person's ficha + cancel) ─────────────────────
function BookedVisitModal({ slot, onClose }: { slot: VisitSlot; onClose: () => void }) {
  const { data: p, isLoading } = useProspect(slot.prospect_id ?? '');
  const cancel = useCancelBooking();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const fullName = [slot.prospect_first_name, slot.prospect_last_name].filter(Boolean).join(' ') || 'Aplicante';
  const money = (v?: string | number | null) => (v == null || v === '' ? null : formatMoney(Number(v)));

  const Row = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) =>
    value ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: `1px solid ${BORDER}` }}>
        <span style={{ color: G4, display: 'flex' }}>{icon}</span>
        <span style={{ fontSize: 12.5, color: G3, minWidth: 108 }}>{label}</span>
        <span style={{ fontSize: 13, color: N, fontWeight: 500, marginLeft: 'auto', textAlign: 'right' }}>{value}</span>
      </div>
    ) : null;

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 440, maxHeight: '88vh', overflowY: 'auto', boxShadow: '0 12px 48px rgba(0,0,0,.22)' }}
      >
        {/* Header */}
        <div style={{ padding: '20px 22px 14px', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.3px' }}>{fullName}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
              <Clock size={12} color={G} strokeWidth={2} />
              <span style={{ fontSize: 12.5, color: G, fontWeight: 600 }}>{slotFullLabel(slot.slot_datetime)}</span>
              {slot.room_name && <span style={{ fontSize: 12, color: G3 }}>· {slot.room_name}</span>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {slot.prospect_score != null && (
              <span style={{ fontSize: 13, fontWeight: 800, color: G, background: GBG, borderRadius: 8, padding: '4px 10px' }}>{slot.prospect_score}</span>
            )}
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: G4, display: 'flex' }}><X size={20} /></button>
          </div>
        </div>

        {/* Ficha */}
        <div style={{ padding: '8px 22px 4px' }}>
          {isLoading && <div style={{ padding: '20px 0' }}><ListSkeleton rows={4} /></div>}
          <Row icon={<Mail size={14} strokeWidth={1.75} />}      label="Email"        value={p?.email} />
          <Row icon={<Phone size={14} strokeWidth={1.75} />}     label="Teléfono"     value={p?.phone} />
          <Row icon={<Briefcase size={14} strokeWidth={1.75} />} label="Empleador"    value={p?.employer} />
          <Row icon={<Briefcase size={14} strokeWidth={1.75} />} label="Puesto"       value={p?.job_title} />
          <Row icon={<DollarSign size={14} strokeWidth={1.75} />} label="Ingreso/mes" value={money(p?.monthly_income)} />
          <Row icon={<Calendar size={14} strokeWidth={1.75} />}  label="Mudanza dese." value={p?.desired_move_in} />
          <Row icon={<Clock size={14} strokeWidth={1.75} />}     label="Estadía"      value={p?.stay_duration_months ? `${p.stay_duration_months} meses` : null} />
          <Row icon={<Car size={14} strokeWidth={1.75} />}       label="Vehículo"     value={[p?.vehicle, p?.plate].filter(Boolean).join(' · ') || null} />
          <Row icon={<Building2 size={14} strokeWidth={1.75} />} label="Dirección"    value={p?.address} />
          <Row icon={<AlertTriangle size={14} strokeWidth={1.75} />} label="Mascotas/Fuma" value={p ? `${p.pets ? 'Mascotas' : 'Sin mascotas'} · ${p.smoker ? 'Fuma' : 'No fuma'}` : null} />
        </div>

        {/* Actions */}
        <div style={{ padding: '14px 22px 20px', borderTop: `1px solid ${BORDER}`, marginTop: 8 }}>
          {done ? (
            <p style={{ fontSize: 13, color: G, fontWeight: 600, textAlign: 'center', margin: 0 }}>{done}</p>
          ) : !confirm ? (
            <div style={{ display: 'flex', gap: 10 }}>
              {slot.prospect_id && (
                <Link href={`/admin/prospects/${slot.prospect_id}`} style={{ flex: 1, textDecoration: 'none' }}>
                  <div style={{ height: 42, borderRadius: 12, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: T }}>
                    <LinkIcon size={14} strokeWidth={2} /> Ver perfil
                  </div>
                </Link>
              )}
              <button
                onClick={() => setConfirm(true)}
                style={{ flex: 1, height: 42, borderRadius: 12, border: 'none', background: 'rgba(255,59,48,.1)', color: '#FF3B30', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Trash2 size={14} strokeWidth={2} /> Cancelar visita
              </button>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 12.5, color: G3, margin: '0 0 12px', lineHeight: 1.5 }}>
                Se liberará el horario y se le enviará un email a <b style={{ color: N }}>{fullName.split(' ')[0]}</b> con los horarios disponibles para reagendar. ¿Confirmas?
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setConfirm(false)} disabled={cancel.isPending}
                  style={{ flex: 1, height: 42, borderRadius: 12, border: `1px solid ${BORDER}`, background: '#fff', color: G3, fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}>
                  No
                </button>
                <button
                  disabled={cancel.isPending}
                  onClick={() => cancel.mutate(slot.id, {
                    onSuccess: (r) => setDone(`✓ Visita cancelada.${r.rebook_email_sent ? ' Email de reagenda enviado.' : ''}`),
                    onError:   () => setDone('No se pudo cancelar. Intenta de nuevo.'),
                  })}
                  style={{ flex: 1, height: 42, borderRadius: 12, border: 'none', background: '#FF3B30', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  {cancel.isPending ? <Loader2 size={14} strokeWidth={2} className="animate-spin" /> : <Trash2 size={14} strokeWidth={2} />}
                  Sí, cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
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
  time, slot, roomId, adding, pending, onTogglePending, onDelete, onOpenBooked,
}: {
  time: string; slot?: VisitSlot; roomId: string; adding: boolean; pending: boolean; onTogglePending: (time: string) => void; onDelete: (id: string) => void; onOpenBooked: (slot: VisitSlot) => void;
}) {
  const label = fmtHHMM(time);
  const isUnselected = !slot;
  const isSelected = slot?.status === 'AVAILABLE' && slot?.room_id === roomId; // Saved & assigned to this room
  const isAvailableGlobal = slot?.status === 'AVAILABLE' && !slot?.room_id; // Exists but unassigned globally
  const isBooked = slot?.status === 'BOOKED';
  const isCancelled = slot?.status === 'CANCELLED';
  const isPending = pending && (isUnselected || isAvailableGlobal || isCancelled);

  return (
    <button
      disabled={adding}
      onClick={() => {
        if (isBooked && slot) {
          onOpenBooked(slot);                 // Reservado → ficha + cancelar
        } else if (isSelected && slot?.id) {
          onDelete(slot.id);                  // Guardado → quitar
        } else {
          onTogglePending(time);              // Vacío → seleccionar/deseleccionar (guarda después)
        }
      }}
      style={{
        height: 52, borderRadius: 10,
        border: isPending ? `1.5px solid ${T}` : isUnselected ? '1.5px dashed rgba(0,0,0,.14)' : `1.5px solid ${isBooked ? 'rgba(61,170,110,.28)' : isSelected ? 'rgba(0,113,227,.28)' : BORDER}`,
        background: isPending ? TBG : isBooked ? GBG : isSelected ? TBG : isUnselected ? '#FAFAFA' : '#fff',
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
        el.style.background = isPending ? TBG : isBooked ? GBG : isSelected ? TBG : isUnselected ? '#FAFAFA' : '#fff';
      }}
      title={isPending ? `${label} seleccionado (sin guardar)` : isUnselected ? `Seleccionar ${label}` : isSelected ? `Eliminar ${label}` : isBooked ? `Ver visita de ${slot?.prospect_first_name ?? 'aplicante'} (${label})` : `${label}`}
    >
      {isPending ? (
        <>
          <span style={{ fontSize: 11, fontWeight: 700, color: T }}>{label}</span>
          <span style={{ fontSize: 8, color: T, fontWeight: 600 }}>seleccionado</span>
        </>
      ) : isUnselected ? (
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
  const notify = useNotifyAvailability();
  const [bookedSlot, setBookedSlot] = useState<VisitSlot | null>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Reset the pending selection whenever the day changes
  useEffect(() => { setPending(new Set()); setSavedMsg(null); }, [selectedDate]);

  const togglePending = (time: string) => {
    setSavedMsg(null);
    setPending(prev => {
      const next = new Set(prev);
      if (next.has(time)) next.delete(time); else next.add(time);
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedDate || pending.size === 0) return;
    setSavedMsg(null);
    try {
      // Save all selected times, then notify the waitlist ONCE with every new slot
      await Promise.all([...pending].map(time =>
        create.mutateAsync({
          slot_datetime: wallClockToISO(selectedDate, time),
          duration_min: 40,
          room_id: roomId,
        }),
      ));
      setPending(new Set());
      const res = await notify.mutateAsync();
      setSavedMsg(res.notified > 0
        ? `✓ Guardado. ${res.notified} en espera notificado${res.notified > 1 ? 's' : ''}.`
        : '✓ Horarios guardados.');
      setTimeout(() => setSavedMsg(null), 4500);
    } catch {
      setSavedMsg('Error al guardar. Intenta de nuevo.');
    }
  };

  const busy = create.isPending || del.isPending || notify.isPending;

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
    existingByTime[slotHHMM(s.slot_datetime)] = s;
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
          Horarios · toca para seleccionar, luego Guardar
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: 6, width: '100%' }}>
          {TIMES.map(t => (
            <TimeButton key={t} time={t} slot={existingByTime[t]} roomId={roomId} adding={busy} pending={pending.has(t)} onTogglePending={togglePending} onDelete={(id) => del.mutate(id)} onOpenBooked={setBookedSlot} />
          ))}
        </div>

        {/* Save bar — appears when there are times selected but not yet saved */}
        {pending.size > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12, padding: '10px 12px', borderRadius: 12, background: TBG, border: `1px solid ${T}22` }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: T }}>{pending.size} horario{pending.size > 1 ? 's' : ''} por guardar</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setPending(new Set())} disabled={busy}
                style={{ height: 34, padding: '0 12px', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#fff', fontSize: 12.5, fontWeight: 600, color: G3, cursor: 'pointer' }}>
                Descartar
              </button>
              <button onClick={handleSave} disabled={busy}
                style={{ display: 'flex', alignItems: 'center', gap: 6, height: 34, padding: '0 18px', borderRadius: 9, border: 'none', background: T, fontSize: 12.5, fontWeight: 700, color: '#fff', cursor: 'pointer' }}>
                {busy ? <Loader2 size={13} strokeWidth={2} className="animate-spin" /> : null}
                Guardar y notificar
              </button>
            </div>
          </div>
        )}
        {savedMsg && (
          <p style={{ fontSize: 12, fontWeight: 600, color: savedMsg.startsWith('Error') ? '#FF3B30' : G, margin: '10px 0 0' }}>{savedMsg}</p>
        )}
      </div>
      {bookedSlot && <BookedVisitModal slot={bookedSlot} onClose={() => setBookedSlot(null)} />}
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

  const updateRoom = useUpdateRoom(room.id, room.property_id);
  const isRoomAvailable = room.status === 'AVAILABLE';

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

        {/* Room photo (falls back to letter badge) */}
        {room.photo_url ? (
          <div style={{ width: 48, height: 48, borderRadius: 12, overflow: 'hidden', flexShrink: 0, border: `1px solid ${BORDER}`, position: 'relative' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={room.photo_url} alt={`Hab. ${room.name}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 9, fontWeight: 800, textAlign: 'center', padding: '1px 0', letterSpacing: '-.2px' }}>
              {room.name}
            </span>
          </div>
        ) : (
          <div style={{ width: 48, height: 48, borderRadius: 12, background: colorBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 800, color, letterSpacing: '-.5px', lineHeight: 1 }}>
              {room.name.length <= 3 ? room.name : room.name.slice(0, 2)}
            </span>
          </div>
        )}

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

        {/* Availability toggle — persists room.status (AVAILABLE ↔ MAINTENANCE) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: isOccupied ? G4 : isRoomAvailable ? G : OR, letterSpacing: '.02em' }}>
            {isOccupied ? 'Ocupada' : isRoomAvailable ? 'Disponible' : 'No disp.'}
          </span>
          <Toggle
            on={isRoomAvailable && !isOccupied}
            onChange={v => updateRoom.mutate({ status: v ? 'AVAILABLE' : 'MAINTENANCE' })}
            disabled={isOccupied || updateRoom.isPending}
          />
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
