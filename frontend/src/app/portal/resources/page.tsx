'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, X, ChevronRight, Coffee, Wind, Utensils, Info, AlertCircle } from 'lucide-react';
import { useOwnProfile } from '@/features/residents/hooks';
import {
  useCreateResourceBooking,
  useCancelBooking,
  useResourceBookings,
} from '@/features/shared-resources/hooks';
import {
  KITCHEN_BLOCKS,
  LAUNDRY_BLOCKS,
  LAUNDRY_WEEKLY_CAP,
  type Block,
} from '@/features/shared-resources/api';
import { ApiError } from '@/lib/api-client';
import { DetailSkeleton } from '@/components/data/query-states';

// ── Design tokens ─────────────────────────────────────────────────────────────
const N  = '#1D1D1F';
const T  = '#0071E3';
const G2 = '#5A6A7A';
const G3 = '#8FA0B0';
const B  = '#F8F6F2';
const OR = '#E07A5F';
const GN = '#3DAA6E';

// ── Date helpers ──────────────────────────────────────────────────────────────
function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function getUpcomingDays(n = 6): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

/** Format a date from an ISO string (YYYY-MM-DD...) without timezone conversion */
function formatISODate(isoStr: string): string {
  const [y, mo, d] = isoStr.slice(0, 10).split('-').map(Number);
  const date = new Date(y, mo - 1, d, 12); // noon = safe from DST issues
  return date.toLocaleDateString('es-MX', { weekday: 'long', month: 'short', day: 'numeric' });
}

/** Get display time label for a booking — uses block definition to avoid UTC conversion */
function bookingTimeLabel(
  blockId: string | null,
  startIso: string,
  endIso: string,
  blocks: Block[],
): string {
  if (blockId) {
    const blk = blocks.find(b => b.id === blockId);
    if (blk) return blk.label;
  }
  // Legacy booking: extract HH:MM directly from ISO string (treat stored UTC as local)
  const s = startIso.slice(11, 16);
  const e = endIso.slice(11, 16);
  const fmt = (t: string) => {
    const [hh, mm] = t.split(':').map(Number);
    const ap = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh === 0 ? 12 : hh > 12 ? hh - 12 : hh;
    return `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
  };
  return `${fmt(s)} – ${fmt(e)}`;
}

function weekStart(d: Date): string {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  const day = copy.getDay(); // 0=Sun
  copy.setDate(copy.getDate() - day);
  return toISO(copy);
}

function dayLabel(d: Date): string {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  if (d.getTime() === today.getTime()) return 'Hoy';
  if (d.getTime() === tomorrow.getTime()) return 'Mañ';
  return d.toLocaleDateString('es-MX', { weekday: 'short' })
    .replace('.', '').slice(0, 3).charAt(0).toUpperCase()
    + d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').slice(1, 3);
}

// ── Block state helpers ────────────────────────────────────────────────────────
interface BookedSlot {
  date: string;
  block_id: string | null;
  resident_id: string;
  resident_first_name: string;
}

function blockIsPast(block: Block, selectedDay: Date): boolean {
  const now = new Date();
  const dt = new Date(selectedDay);
  dt.setHours(block.startH, block.startM, 0, 0);
  return dt <= now;
}

// ── Resource tab ──────────────────────────────────────────────────────────────
type ResourceType = 'KITCHEN' | 'LAUNDRY';

interface TabConfig {
  type: ResourceType;
  label: string;
  desc: string;
  color: string;
  bgLight: string;
  blocks: Block[];
  rules: string[];
}

const TABS: TabConfig[] = [
  {
    type: 'KITCHEN',
    label: 'Cocina',
    desc: 'Abierta 6 AM – 10:30 PM · turnos de 1.5 h desde las 10 AM',
    color: T,
    bgLight: '#EBF3FF',
    blocks: KITCHEN_BLOCKS,
    rules: [
      'Reserva cualquier horario libre — es tuyo',
      'Desayuno libre de 6 a 10 AM, sin reservar',
      '1 turno de cena por día, para que todos alcancen',
      'La mejor hora (6–8 PM) se reparte parejo: le toca primero a quien menos la ha tenido',
      'Si no lo usarás, libéralo con un toque',
      'Deja la cocina limpia al terminar',
    ],
  },
  {
    type: 'LAUNDRY',
    label: 'Lavandería',
    desc: 'Bloques de 2.5 h · 8:00 AM – 8:30 PM',
    color: T,
    bgLight: '#EBF3FF',
    blocks: LAUNDRY_BLOCKS,
    rules: [
      `Máximo ${LAUNDRY_WEEKLY_CAP} cargas por semana`,
      'La mejor hora (tarde/noche) se reparte parejo: le toca primero a quien menos la ha tenido',
      'Retirar la ropa al finalizar el bloque',
      'Sin detergente con cloro',
      'Reportar averías al administrador',
    ],
  },
];

// ── Block grid ─────────────────────────────────────────────────────────────────
function BlockGrid({
  cfg,
  selectedDay,
  bookedSlots,
  myId,
  extended,
  onSelect,
}: {
  cfg: TabConfig;
  selectedDay: Date;
  bookedSlots: BookedSlot[];
  myId: string;
  extended: boolean;
  onSelect: (blockId: string, nextBlockId: string | null) => void;
}) {
  const dateStr = toISO(selectedDay);

  const takenMap = useMemo(() => {
    const m: Record<string, { mine: boolean; name: string }> = {};
    for (const s of bookedSlots) {
      if (s.date !== dateStr || !s.block_id) continue;
      m[s.block_id] = {
        mine: s.resident_id === myId,
        name: s.resident_first_name,
      };
    }
    return m;
  }, [bookedSlots, dateStr, myId]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
      {cfg.blocks.map((b, i) => {
        const taken = takenMap[b.id];
        const past  = blockIsPast(b, selectedDay);
        const mine  = taken?.mine;
        const nextBlock = extended && i + 1 < cfg.blocks.length ? cfg.blocks[i + 1] : null;
        const nextTaken = nextBlock ? takenMap[nextBlock.id] : null;
        const blocked = !!taken || past || (extended && !!nextTaken);

        return (
          <button
            key={b.id}
            disabled={blocked && !mine}
            onClick={() => !blocked && onSelect(b.id, nextBlock?.id ?? null)}
            style={{
              minHeight: 64,
              borderRadius: 14,
              border: `2px solid ${
                mine        ? GN :
                taken       ? 'rgba(0,0,0,.08)' :
                past        ? 'rgba(0,0,0,.06)' :
                b.prime     ? cfg.color :
                              `${cfg.color}66`
              }`,
              background: mine
                ? '#E8F8EC'
                : taken
                ? 'rgba(0,0,0,.04)'
                : past
                ? 'rgba(0,0,0,.03)'
                : b.prime
                ? cfg.bgLight
                : '#fff',
              cursor: blocked && !mine ? 'not-allowed' : 'pointer',
              padding: '10px 12px',
              textAlign: 'left',
              position: 'relative',
              transition: 'all .12s',
            }}
          >
            <p style={{
              fontSize: 13, fontWeight: 700, margin: 0,
              color: mine ? GN : taken ? '#8FA0B0' : past ? '#C7C7CC' : b.prime ? cfg.color : N,
              textDecoration: taken && !mine ? 'line-through' : undefined,
            }}>
              {b.shortLabel}
            </p>
            <p style={{ fontSize: 11, margin: '2px 0 0', color: mine ? GN : taken ? '#C7C7CC' : b.prime ? cfg.color : G3 }}>
              {mine
                ? 'Mi turno'
                : taken
                ? taken.name
                : past
                ? 'Pasado'
                : b.prime
                ? 'Prime'
                : b.label.split(' – ')[1]}
            </p>
            {extended && nextBlock && !blocked && (
              <span style={{
                position: 'absolute', top: 6, right: 6,
                background: cfg.color, color: '#fff',
                fontSize: 9, fontWeight: 700, borderRadius: 6, padding: '2px 5px',
              }}>
                +2
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── Single resource panel ─────────────────────────────────────────────────────
function ResourcePanel({ cfg, myId }: { cfg: TabConfig; myId: string }) {
  const days    = useMemo(() => getUpcomingDays(6), []);
  const [dayIdx, setDayIdx]     = useState(0);
  const [extended, setExtended] = useState(false);
  const [pendingBlock, setPendingBlock] = useState<{ id: string; next: string | null } | null>(null);
  const [success, setSuccess]   = useState(false);
  const [bookError, setBookError] = useState('');
  const [showRules, setShowRules] = useState(false);

  const selectedDay = days[dayIdx];
  const ws = weekStart(selectedDay);

  const bookingsQ  = useResourceBookings(cfg.type, ws);
  const createMut  = useCreateResourceBooking();
  const cancelMut  = useCancelBooking();

  const bookedSlots: BookedSlot[] = useMemo(() => {
    if (!bookingsQ.data) return [];
    return bookingsQ.data.map(b => ({
      date: b.start_time.slice(0, 10),
      block_id: b.block_id,
      resident_id: b.resident_id,
      resident_first_name: b.resident_first_name,
    }));
  }, [bookingsQ.data]);

  // How many laundry loads this week by this resident?
  const myWeekLoads = useMemo(() => {
    if (cfg.type !== 'LAUNDRY') return 0;
    return bookedSlots.filter(s => s.resident_id === myId).length;
  }, [bookedSlots, myId, cfg.type]);

  const hitCap = cfg.type === 'LAUNDRY' && myWeekLoads >= LAUNDRY_WEEKLY_CAP;

  // My upcoming bookings this week
  const myBookings = useMemo(() =>
    (bookingsQ.data ?? []).filter(b => b.resident_id === myId),
    [bookingsQ.data, myId],
  );

  async function handleConfirm() {
    if (!pendingBlock) return;
    setBookError('');
    try {
      await createMut.mutateAsync({
        resource_type: cfg.type,
        date: toISO(selectedDay),
        block_id: pendingBlock.id,
        extended: !!pendingBlock.next,
      });
      setSuccess(true);
      setPendingBlock(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setSuccess(false), 3500);
    } catch (e) {
      setBookError(e instanceof ApiError ? e.message : 'No se pudo reservar. Intenta de nuevo.');
    }
  }

  const pendingBlockObj = pendingBlock
    ? cfg.blocks.find(b => b.id === pendingBlock.id)
    : null;
  const pendingNextObj = pendingBlock?.next
    ? cfg.blocks.find(b => b.id === pendingBlock.next)
    : null;

  return (
    <div style={{ paddingBottom: 8 }}>

      {/* Kitchen free breakfast — hint sutil de una línea */}
      {cfg.type === 'KITCHEN' && (
        <div style={{ display: 'flex', gap: 7, alignItems: 'center', marginBottom: 16, padding: '0 2px' }}>
          <Coffee size={15} color={GN} strokeWidth={2} style={{ flexShrink: 0 }} />
          <p style={{ fontSize: 12.5, color: G2, margin: 0 }}>
            Desayuno libre de <strong style={{ color: GN }}>6 a 10 AM</strong>, sin reservar
          </p>
        </div>
      )}

      {/* Laundry weekly cap */}
      {cfg.type === 'LAUNDRY' && (
        <div style={{
          background: hitCap ? '#FDECEA' : cfg.bgLight,
          borderRadius: 14, padding: '12px 16px', marginBottom: 16,
          display: 'flex', gap: 10, alignItems: 'center',
        }}>
          {hitCap
            ? <AlertCircle size={18} color="#FF3B30" strokeWidth={2} />
            : <Info size={18} color={T} strokeWidth={2} />}
          <p style={{ fontSize: 13, fontWeight: 600, color: hitCap ? '#FF3B30' : T, margin: 0 }}>
            {hitCap
              ? `Alcanzaste el límite de ${LAUNDRY_WEEKLY_CAP} cargas esta semana`
              : `${myWeekLoads} de ${LAUNDRY_WEEKLY_CAP} cargas usadas esta semana`}
          </p>
        </div>
      )}

      {/* Success banner */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            style={{ background: '#E8F8EC', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}
          >
            <CheckCircle size={18} color={GN} />
            <p style={{ fontSize: 15, fontWeight: 600, color: GN, margin: 0 }}>
              Turno confirmado. Recibirás un correo con los detalles.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tus turnos — arriba y prominente para que el residente los vea siempre */}
      {myBookings.length > 0 && (
        <div style={{
          background: cfg.bgLight, borderRadius: 16, padding: '14px 16px', marginBottom: 16,
          border: `1px solid ${cfg.color}22`,
        }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: cfg.color, letterSpacing: '.07em', textTransform: 'uppercase', margin: '0 0 10px' }}>
            Tus turnos esta semana · {myBookings.length}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {myBookings.map(b => (
              <div key={b.id} style={{
                background: '#fff', borderRadius: 12, padding: '12px 14px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                boxShadow: '0 1px 3px rgba(0,0,0,.05)',
              }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 15, fontWeight: 600, color: N, margin: 0, textTransform: 'capitalize' }}>
                    {formatISODate(b.start_time)}
                  </p>
                  <p style={{ fontSize: 13, color: G3, margin: '2px 0 0' }}>
                    {bookingTimeLabel(b.block_id, b.start_time, b.end_time, cfg.blocks)}
                  </p>
                </div>
                <button
                  onClick={() => cancelMut.mutate(b.id)}
                  aria-label="Liberar turno"
                  style={{ width: 44, height: 44, flexShrink: 0, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#FDECEA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={14} color="#FF3B30" />
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1 turno / 2 turnos — segmentado limpio, sin etiqueta gritona */}
      <div style={{ display: 'flex', gap: 6, background: 'rgba(0,0,0,.05)', borderRadius: 12, padding: 4, marginBottom: 18 }}>
        {[false, true].map(ext => (
          <button
            key={String(ext)}
            onClick={() => setExtended(ext)}
            style={{
              flex: 1, height: 38, borderRadius: 9, border: 'none',
              background: extended === ext ? '#fff' : 'transparent',
              color: extended === ext ? cfg.color : G3,
              fontSize: 14, fontWeight: extended === ext ? 700 : 500, cursor: 'pointer',
              boxShadow: extended === ext ? '0 1px 4px rgba(0,0,0,.10)' : 'none',
              transition: 'all .15s',
            }}
          >
            {ext ? '2 turnos' : '1 turno'}
          </button>
        ))}
      </div>

      {/* Day selector — sin etiqueta, los chips se explican solos */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
        {days.map((d, i) => (
          <button key={i} onClick={() => setDayIdx(i)} style={{
            flexShrink: 0, width: 60, borderRadius: 12, padding: '10px 0',
            border: `2px solid ${dayIdx === i ? cfg.color : 'rgba(0,0,0,.1)'}`,
            background: dayIdx === i ? cfg.bgLight : '#fff',
            cursor: 'pointer', transition: 'all .12s',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: dayIdx === i ? cfg.color : G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 2px' }}>
              {dayLabel(d)}
            </p>
            <p style={{ fontSize: 17, fontWeight: 800, color: dayIdx === i ? cfg.color : N, margin: 0 }}>
              {d.getDate()}
            </p>
          </button>
        ))}
      </div>

      {/* Blocks */}
      <p style={{ fontSize: 15, fontWeight: 600, color: N, marginBottom: 10 }}>
        Elige un horario
      </p>
      {bookingsQ.isLoading
        ? <div style={{ height: 200, borderRadius: 16, background: 'rgba(0,0,0,.06)', animation: 'pulse 1.5s ease infinite' }} />
        : (
          <BlockGrid
            cfg={cfg}
            selectedDay={selectedDay}
            bookedSlots={bookedSlots}
            myId={myId}
            extended={extended}
            onSelect={(id, next) => {
              if (hitCap) return;
              setPendingBlock({ id, next });
            }}
          />
        )}

      {/* Reglas — colapsables, al final, sin ruido */}
      <div style={{ marginTop: 20 }}>
        <button
          onClick={() => setShowRules(v => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, width: '100%',
            background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px 2px',
            fontSize: 13, fontWeight: 600, color: G3,
          }}
        >
          <Info size={15} color={G3} strokeWidth={2} />
          Cómo funciona
          <ChevronRight size={15} color={G3} style={{ marginLeft: 'auto', transform: showRules ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />
        </button>
        <AnimatePresence>
          {showRules && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              style={{ overflow: 'hidden' }}
            >
              <div style={{ padding: '10px 2px 0' }}>
                {cfg.rules.map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: i < cfg.rules.length - 1 ? 7 : 0 }}>
                    <span style={{ color: cfg.color, flexShrink: 0, marginTop: 1, fontSize: 13 }}>•</span>
                    <p style={{ fontSize: 13, color: G2, margin: 0, lineHeight: 1.45 }}>{r}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Confirm bottom sheet */}
      <AnimatePresence>
        {pendingBlock && pendingBlockObj && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 70, display: 'flex', alignItems: 'flex-end' }}
            onClick={e => e.target === e.currentTarget && setPendingBlock(null)}
          >
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              style={{ width: '100%', background: '#fff', borderRadius: '20px 20px 0 0', padding: '0 20px env(safe-area-inset-bottom,24px)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
                <div style={{ width: 36, height: 4, borderRadius: 8, background: 'rgba(0,0,0,.12)' }} />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: N, margin: '8px 0 4px' }}>Confirmar turno</h3>
              <p style={{ fontSize: 15, color: G3, margin: '0 0 20px' }}>
                {cfg.label} · {selectedDay.toLocaleDateString('es-MX', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
              <div style={{ background: cfg.bgLight, borderRadius: 14, padding: '14px 16px', marginBottom: 20 }}>
                <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: '0 0 6px' }}>
                  {pendingBlockObj.label}
                  {pendingNextObj ? ` → ${pendingNextObj.label.split(' – ')[1]}` : ''}
                </p>
                <p style={{ fontSize: 13, color: G2, margin: 0 }}>
                  {pendingBlock.next
                    ? `2 turnos consecutivos · ${cfg.type === 'KITCHEN' ? '3 horas' : '5 horas'}`
                    : `1 turno · ${cfg.type === 'KITCHEN' ? '1.5 horas' : '2.5 horas'}`}
                </p>
              </div>
              {bookError && (
                <p style={{ fontSize: 13, color: '#FF3B30', textAlign: 'center', marginBottom: 12 }}>{bookError}</p>
              )}
              <button
                onClick={handleConfirm}
                disabled={createMut.isPending}
                style={{
                  width: '100%', height: 48, borderRadius: 14, background: cfg.color,
                  color: '#fff', fontSize: 15, fontWeight: 700, border: 'none',
                  cursor: 'pointer', marginBottom: 10,
                }}
              >
                {createMut.isPending ? 'Reservando...' : `Reservar ${cfg.label}`}
              </button>
              <button
                onClick={() => setPendingBlock(null)}
                style={{
                  width: '100%', height: 44, borderRadius: 14, background: 'transparent',
                  color: G3, fontSize: 15, fontWeight: 500, border: 'none',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PortalResourcesPage() {
  const profile  = useOwnProfile();
  const [active, setActive] = useState<ResourceType>('KITCHEN');

  if (profile.isLoading) return <DetailSkeleton />;
  if (!profile.data) return null;

  const myId  = profile.data.resident.id;
  const cfg   = TABS.find(t => t.type === active)!;

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ padding: '28px 20px 16px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: N, letterSpacing: '-0.3px', margin: 0 }}>
          Áreas comunes
        </h1>
        <p style={{ fontSize: 15, color: G3, marginTop: 4, marginBottom: 0 }}>
          Reserva tu turno de cocina o lavandería
        </p>
      </div>

      {/* Tab switcher */}
      <div style={{ padding: '0 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 8, background: 'rgba(0,0,0,.07)', borderRadius: 16, padding: 4 }}>
          {TABS.map(t => (
            <button
              key={t.type}
              onClick={() => setActive(t.type)}
              style={{
                flex: 1, height: 44, borderRadius: 14,
                background: active === t.type ? '#fff' : 'transparent',
                color: active === t.type ? t.color : G3,
                fontSize: 15, fontWeight: active === t.type ? 700 : 500,
                border: 'none', cursor: 'pointer',
                boxShadow: active === t.type ? '0 1px 6px rgba(0,0,0,.12)' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'all .15s',
              }}
            >
              {t.type === 'KITCHEN'
                ? <Utensils size={16} strokeWidth={active === t.type ? 2 : 1.75} color={active === t.type ? t.color : G3} />
                : <Wind      size={16} strokeWidth={active === t.type ? 2 : 1.75} color={active === t.type ? t.color : G3} />}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panel content */}
      <div style={{ padding: '0 20px' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: .18 }}
          >
            <ResourcePanel cfg={cfg} myId={myId} />
          </motion.div>
        </AnimatePresence>
      </div>

      <style>{`@keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:.5 } }`}</style>
    </div>
  );
}
