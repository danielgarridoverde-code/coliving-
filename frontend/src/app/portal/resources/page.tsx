'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, X, ChevronRight } from 'lucide-react';
import { useSharedResources } from '@/features/properties/hooks';
import { useOwnProfile } from '@/features/residents/hooks';
import { useCancelReservation, useCreateReservation, useReservations } from '@/features/shared-resources/hooks';
import { ApiError } from '@/lib/api-client';
import type { Reservation } from '@/types/domain';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';

// ── Design tokens ─────────────────────────────────────────────────────────────
const N  = '#1F3A5F';
const T  = '#5BAA9D';
const G2 = '#5A6A7A';
const G3 = '#8FA0B0';
const B  = '#F7F3EF';
const OR = '#E07A5F';
const GN = '#3DAA6E';

// ── Resource config ───────────────────────────────────────────────────────────
interface ResourceConfig {
  emoji: string;
  label: string;
  desc: string;
  slotHours: number;     // duration per slot
  startHour: number;     // first slot start
  endHour: number;       // last slot END (exclusive)
  rules: string[];
  color: string;
  bgLight: string;
}

const RESOURCE_CONFIG: Record<string, ResourceConfig> = {
  KITCHEN: {
    emoji: '🍳', label: 'Cocina', desc: 'Reserva tu turno para cocinar',
    slotHours: 1, startHour: 6, endHour: 22,
    color: OR, bgLight: '#FDF0EC',
    rules: ['Máximo 1 hora por turno', 'Limpiar después de usar', 'No dejar comida sin supervisión'],
  },
  LAUNDRY: {
    emoji: '🧺', label: 'Lavandería', desc: 'Reserva lavadora y/o secadora',
    slotHours: 1, startHour: 7, endHour: 21,
    color: T, bgLight: '#EBF5F3',
    rules: ['1 ciclo = 1 turno', 'Retirar ropa al terminar', 'Sin detergente con cloro'],
  },
};

function getConfig(type: string): ResourceConfig {
  return RESOURCE_CONFIG[type?.toUpperCase()] ?? {
    emoji: '📦', label: 'Área común', desc: 'Reserva este espacio',
    slotHours: 1, startHour: 8, endHour: 20,
    color: N, bgLight: B,
    rules: ['Respetar el horario reservado', 'Dejar el espacio limpio'],
  };
}

// ── Date helpers ──────────────────────────────────────────────────────────────
function getUpcomingDays(n = 5): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

function dayLabel(d: Date): string {
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  if (d.getTime() === today.getTime()) return 'Hoy';
  if (d.getTime() === tomorrow.getTime()) return 'Mañana';
  return d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').charAt(0).toUpperCase()
    + d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').slice(1);
}

function dayNum(d: Date): string {
  return String(d.getDate());
}

function slotISO(day: Date, hour: number, duration: number): { start: string; end: string } {
  const start = new Date(day);
  start.setHours(hour, 0, 0, 0);
  const end = new Date(start);
  end.setHours(hour + duration, 0, 0, 0);
  return { start: start.toISOString(), end: end.toISOString() };
}

function fmt12(hour: number): string {
  const suffix = hour < 12 ? 'am' : 'pm';
  const h = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${h}${suffix}`;
}

// ── Single area card + slot picker ───────────────────────────────────────────
function AreaCard({
  resource,
  reservations,
  myReservations,
}: {
  resource: { id: string; type: string; name: string };
  reservations: Reservation[];
  myReservations: Reservation[];
}) {
  const cfg = getConfig(resource.type);
  const days = useMemo(() => getUpcomingDays(5), []);
  const [dayIdx, setDayIdx]   = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [confirmSlot, setConfirmSlot] = useState<{ start: string; end: string; label: string } | null>(null);
  const [booked, setBooked]   = useState(false);
  const [bookError, setBookError] = useState('');

  const createRes  = useCreateReservation();
  const cancelRes  = useCancelReservation();

  const selectedDay = days[dayIdx];

  // Which slots are taken on the selected day?
  const takenStarts = useMemo(() => {
    const taken = new Set<number>();
    for (const r of reservations) {
      if (r.resource_id !== resource.id) continue;
      if (r.status === 'CANCELLED' || r.status === 'EXPIRED') continue;
      const start = new Date(r.start_time);
      const startDay = new Date(start); startDay.setHours(0,0,0,0);
      if (startDay.getTime() === selectedDay.getTime()) {
        taken.add(start.getHours());
      }
    }
    return taken;
  }, [reservations, resource.id, selectedDay]);

  // My upcoming reservations for this resource
  const myUpcoming = myReservations.filter(r =>
    r.resource_id === resource.id &&
    r.status !== 'CANCELLED' && r.status !== 'COMPLETED' && r.status !== 'EXPIRED' &&
    new Date(r.end_time) > new Date(),
  );

  // Generate slots for selected day
  const slots = useMemo(() => {
    const result: { hour: number; label: string; taken: boolean; past: boolean }[] = [];
    const now = new Date();
    for (let h = cfg.startHour; h < cfg.endHour; h += cfg.slotHours) {
      const slotDate = new Date(selectedDay);
      slotDate.setHours(h, 0, 0, 0);
      result.push({
        hour: h,
        label: `${fmt12(h)} – ${fmt12(h + cfg.slotHours)}`,
        taken: takenStarts.has(h),
        past: slotDate < now,
      });
    }
    return result;
  }, [cfg, selectedDay, takenStarts]);

  async function handleBook() {
    if (!confirmSlot) return;
    setBookError('');
    try {
      await createRes.mutateAsync({
        resource_id: resource.id,
        start_time: confirmSlot.start,
        end_time: confirmSlot.end,
      });
      setBooked(true);
      setConfirmSlot(null);
      setTimeout(() => setBooked(false), 3000);
    } catch (e) {
      setBookError(e instanceof ApiError ? e.message : 'No se pudo reservar. Intenta de nuevo.');
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ background: '#fff', borderRadius: 20, border: '1px solid rgba(31,58,95,.08)', boxShadow: '0 2px 12px rgba(31,58,95,.07)', overflow: 'hidden', marginBottom: 16 }}
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        style={{ width: '100%', padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        <div style={{ width: 52, height: 52, borderRadius: 14, background: cfg.bgLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, flexShrink: 0 }}>
          {cfg.emoji}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 18, fontWeight: 700, color: N, margin: 0 }}>{cfg.label}</p>
          <p style={{ fontSize: 13, color: G3, margin: '2px 0 0' }}>{cfg.desc}</p>
          {myUpcoming.length > 0 && (
            <span style={{ display: 'inline-block', marginTop: 5, padding: '2px 8px', borderRadius: 20, background: '#E8F8EC', fontSize: 11, fontWeight: 700, color: GN }}>
              {myUpcoming.length} reserva{myUpcoming.length > 1 ? 's' : ''} activa{myUpcoming.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <motion.div animate={{ rotate: expanded ? 90 : 0 }} transition={{ duration: .2 }}>
          <ChevronRight size={20} color={G3} />
        </motion.div>
      </button>

      {/* Expandable content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ borderTop: '1px solid rgba(31,58,95,.06)', padding: '16px 20px 20px' }}>

              {/* Success banner */}
              <AnimatePresence>
                {booked && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    style={{ background: '#E8F8EC', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
                    <CheckCircle size={18} color={GN} />
                    <p style={{ fontSize: 14, fontWeight: 600, color: GN, margin: 0 }}>¡Reserva confirmada! Recibirás un correo de confirmación.</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Rules */}
              <div style={{ background: cfg.bgLight, borderRadius: 12, padding: '12px 14px', marginBottom: 16 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: cfg.color, letterSpacing: '.07em', textTransform: 'uppercase', margin: '0 0 8px' }}>Reglas de uso</p>
                {cfg.rules.map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: i < cfg.rules.length - 1 ? 5 : 0 }}>
                    <span style={{ color: cfg.color, flexShrink: 0, marginTop: 1 }}>•</span>
                    <p style={{ fontSize: 13, color: G2, margin: 0 }}>{r}</p>
                  </div>
                ))}
              </div>

              {/* Day selector */}
              <p style={{ fontSize: 12, fontWeight: 700, color: G3, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 10 }}>Elegir día</p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
                {days.map((d, i) => (
                  <button key={i} onClick={() => setDayIdx(i)}
                    style={{
                      flexShrink: 0, width: 60, borderRadius: 12, padding: '10px 0', border: `2px solid ${dayIdx === i ? cfg.color : 'rgba(31,58,95,.1)'}`,
                      background: dayIdx === i ? cfg.bgLight : '#fff', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', transition: 'all .12s',
                    }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: dayIdx === i ? cfg.color : G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 2px' }}>{dayLabel(d)}</p>
                    <p style={{ fontSize: 20, fontWeight: 800, color: dayIdx === i ? cfg.color : N, margin: 0 }}>{dayNum(d)}</p>
                  </button>
                ))}
              </div>

              {/* Time slots */}
              <p style={{ fontSize: 12, fontWeight: 700, color: G3, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 10 }}>Horarios disponibles</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {slots.map(s => (
                  <button key={s.hour}
                    disabled={s.taken || s.past}
                    onClick={() => {
                      const { start, end } = slotISO(selectedDay, s.hour, cfg.slotHours);
                      setConfirmSlot({ start, end, label: `${dayLabel(selectedDay)}, ${s.label}` });
                    }}
                    style={{
                      height: 52, borderRadius: 12, border: `2px solid ${s.taken || s.past ? 'rgba(31,58,95,.07)' : cfg.color}`,
                      background: s.taken ? 'rgba(31,58,95,.04)' : s.past ? 'rgba(31,58,95,.03)' : cfg.bgLight,
                      cursor: s.taken || s.past ? 'not-allowed' : 'pointer',
                      fontFamily: 'Poppins, sans-serif', fontSize: 13, fontWeight: s.taken || s.past ? 400 : 700,
                      color: s.taken ? '#C7C7CC' : s.past ? '#C7C7CC' : cfg.color,
                      transition: 'all .12s', position: 'relative',
                    }}>
                    {s.taken ? <span style={{ textDecoration: 'line-through' }}>{s.label.split(' – ')[0]}</span> : s.label.split(' – ')[0]}
                    {s.taken && <p style={{ fontSize: 10, margin: '2px 0 0', color: '#AEAEB2' }}>Ocupado</p>}
                    {!s.taken && !s.past && <p style={{ fontSize: 10, margin: '2px 0 0', color: cfg.color }}>{s.label.split(' – ')[1]}</p>}
                  </button>
                ))}
              </div>

              {/* My reservations */}
              {myUpcoming.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: G3, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 10 }}>Mis reservas activas</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {myUpcoming.map(r => (
                      <div key={r.id} style={{ background: '#F2F2F7', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ fontSize: 14, fontWeight: 600, color: N, margin: 0 }}>
                            {new Date(r.start_time).toLocaleDateString('es-MX', { weekday: 'short', month: 'short', day: 'numeric' })}
                          </p>
                          <p style={{ fontSize: 13, color: G3, margin: '2px 0 0' }}>
                            {new Date(r.start_time).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true })} – {new Date(r.end_time).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true })}
                          </p>
                        </div>
                        <button onClick={() => cancelRes.mutate({ id: r.id, reason: 'CANCELLED' })}
                          style={{ width: 32, height: 32, borderRadius: '50%', background: '#FDECEA', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <X size={14} color="#FF3B30" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm bottom sheet */}
      <AnimatePresence>
        {confirmSlot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 70, display: 'flex', alignItems: 'flex-end' }}
            onClick={e => e.target === e.currentTarget && setConfirmSlot(null)}
          >
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              style={{ width: '100%', background: '#fff', borderRadius: '20px 20px 0 0', padding: '0 20px env(safe-area-inset-bottom,24px)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
                <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(0,0,0,.12)' }} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: N, margin: '8px 0 4px' }}>Confirmar reserva</h3>
              <p style={{ fontSize: 14, color: G3, margin: '0 0 20px' }}>
                {cfg.emoji} {cfg.label} · {confirmSlot.label}
              </p>
              <div style={{ background: cfg.bgLight, borderRadius: 14, padding: '14px 16px', marginBottom: 20 }}>
                <p style={{ fontSize: 13, color: G2, margin: 0, lineHeight: 1.6 }}>
                  Recibirás un correo de confirmación con los detalles de tu reserva.
                </p>
              </div>
              {bookError && <p style={{ fontSize: 13, color: '#FF3B30', textAlign: 'center', marginBottom: 12 }}>{bookError}</p>}
              <button onClick={handleBook} disabled={createRes.isPending}
                style={{ width: '100%', height: 52, borderRadius: 14, background: cfg.color, color: '#fff', fontSize: 16, fontWeight: 700, border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', marginBottom: 10 }}>
                {createRes.isPending ? 'Reservando…' : `Reservar ${cfg.label}`}
              </button>
              <button onClick={() => setConfirmSlot(null)}
                style={{ width: '100%', height: 44, borderRadius: 14, background: 'transparent', color: G3, fontSize: 15, fontWeight: 500, border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                Cancelar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PortalResourcesPage() {
  const profile      = useOwnProfile();
  const reservations = useReservations();
  const resources    = useSharedResources(profile.data?.resident.property_id ?? undefined);

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const allRes  = reservations.data ?? [];
  const myId    = profile.data.resident.id;

  // My reservations (by resident_id)
  const myRes   = allRes.filter(r => r.resident_id === myId);

  const resList = resources.data ?? [];

  return (
    <div style={{ paddingBottom: 80, fontFamily: 'Poppins, sans-serif' }}>
      {/* Header */}
      <div style={{ padding: '28px 20px 8px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: N, letterSpacing: '-.5px', margin: 0 }}>Áreas comunes</h1>
        <p style={{ fontSize: 15, color: G3, marginTop: 4 }}>Reserva tu horario — toca el área para ver turnos</p>
      </div>

      {/* Tip card */}
      <div style={{ margin: '8px 20px 16px', background: '#EBF5F3', borderRadius: 14, padding: '12px 16px' }}>
        <p style={{ fontSize: 13, color: T, fontWeight: 600, margin: 0 }}>
          💡 Toca un área, elige el día y selecciona tu turno con un toque
        </p>
      </div>

      {/* Resource cards */}
      <div style={{ padding: '0 20px' }}>
        {resources.isLoading && (
          <>
            <div style={{ height: 90, borderRadius: 20, background: 'rgba(31,58,95,.06)', marginBottom: 12, animation: 'pulse 1.5s ease infinite' }} />
            <div style={{ height: 90, borderRadius: 20, background: 'rgba(31,58,95,.06)', animation: 'pulse 1.5s ease infinite' }} />
          </>
        )}
        {!resources.isLoading && resList.length === 0 && (
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🏠</div>
            <p style={{ fontSize: 16, fontWeight: 700, color: N }}>Sin áreas configuradas</p>
            <p style={{ fontSize: 14, color: G3 }}>El administrador aún no ha agregado áreas comunes.</p>
          </div>
        )}
        {resList.map(r => (
          <AreaCard
            key={r.id}
            resource={r}
            reservations={allRes}
            myReservations={myRes}
          />
        ))}
      </div>

      <style>{`@keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:.5 } }`}</style>
    </div>
  );
}
