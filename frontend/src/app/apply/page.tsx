'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, CheckCircle, Heart, ChevronLeft, MapPin } from 'lucide-react';
import { LoloLogoWink } from '@/components/brand/lolo-logo';

const API = '/api/v1';

const NAVY  = '#1D1D1F';   // headings, titles
const BLUE  = '#0071E3';   // trust blue — primary CTA buttons
const TEAL  = '#0071E3';   // active states, selections
const TERRA = '#E07A5F';
const BEIGE = '#F8F6F2';
const GRAY  = '#8FA0B0';

type Slot   = { id: string; slot_datetime: string; duration_min: number; room_name?: string };
type Result = { id: string; qualified: boolean; auto_discard: boolean; score: number; message: string };

function formatSlot(dt: string) {
  const d = new Date(dt);
  return d.toLocaleString('es-ES', {
    timeZone: 'America/Chicago',
    weekday: 'long', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h12',
  }) + ' · hora Central (CT)';
}

/* ─── Confetti ────────────────────────────────────────────────────────────── */
function Confetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const COLORS   = [TEAL, TERRA, NAVY, '#F9C74F', '#90BE6D', '#F8961E'];
    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 6 + Math.random() * 8, h: 4 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      speed: 2 + Math.random() * 3, angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.15, drift: (Math.random() - 0.5) * 1.5,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.y += p.speed; p.x += p.drift; p.angle += p.spin;
        if (p.y < canvas.height + 20) alive = true;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999 }} />;
}

/* ─── Step indicator — segmented bar ─────────────────────────────────────── */
function StepBar({ current, labels }: { current: number; labels: string[] }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', gap: 5, marginBottom: 9 }}>
        {labels.map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 3,
            background: i <= current ? TEAL : 'rgba(0,0,0,.12)',
            transition: 'background .35s ease',
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 5 }}>
        {labels.map((l, i) => (
          <span key={i} style={{
            flex: 1, textAlign: 'center', minWidth: 0,
            fontSize: 10, fontWeight: i === current ? 600 : 400,
            color: i === current ? TEAL : 'rgba(0,0,0,.3)',
            transition: 'color .25s',
            textTransform: 'uppercase', letterSpacing: '.02em',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── Field ───────────────────────────────────────────────────────────────── */
function Field({ label, required, children }: {
  label: string; required?: boolean; children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <label style={{ fontSize: 13, fontWeight: 500, color: GRAY }}>
        {label}
        {required && <span style={{ color: TERRA, marginLeft: 3, fontWeight: 600 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

/* ─── Input style ─────────────────────────────────────────────────────────── */
const inp: React.CSSProperties = {
  width: '100%', height: 52, borderRadius: 14,
  border: '1.5px solid rgba(0,0,0,.1)', background: '#FAFAF9',
  padding: '0 16px', fontSize: 17, fontFamily: 'inherit', color: NAVY,
  outline: 'none', boxSizing: 'border-box', WebkitAppearance: 'none',
  transition: 'border-color .15s, box-shadow .15s',
};

function AppleInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      {...props}
      style={{
        ...inp, ...(props.style ?? {}),
        borderColor: focused ? TEAL : 'rgba(0,0,0,.1)',
        boxShadow: focused ? `0 0 0 3px rgba(91,170,157,.15)` : 'none',
      }}
      onFocus={e => { setFocused(true); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
    />
  );
}

function AppleSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const [focused, setFocused] = useState(false);
  return (
    <select
      {...props}
      style={{
        ...inp, ...(props.style ?? {}),
        cursor: 'pointer',
        borderColor: focused ? TEAL : 'rgba(0,0,0,.1)',
        boxShadow: focused ? `0 0 0 3px rgba(91,170,157,.15)` : 'none',
      }}
      onFocus={e => { setFocused(true); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
    />
  );
}

/* ─── Radio group — iOS list style ───────────────────────────────────────── */
function RadioGroup({ name, value, onChange, options }: {
  name: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string; sub?: string }[];
}) {
  return (
    <div style={{ borderRadius: 14, border: '1.5px solid rgba(0,0,0,.08)', overflow: 'hidden' }}>
      {options.map((o, i) => (
        <label key={o.value} onClick={() => onChange(o.value)} style={{
          display: 'flex', alignItems: 'center', gap: 14,
          padding: '14px 16px', cursor: 'pointer',
          borderTop: i > 0 ? '1px solid rgba(0,0,0,.06)' : 'none',
          background: value === o.value ? 'rgba(91,170,157,.07)' : '#fff',
          transition: 'background .12s',
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: value === o.value ? 600 : 400, color: NAVY, lineHeight: 1.3 }}>
              {o.label}
            </div>
            {o.sub && (
              <div style={{ fontSize: 12.5, color: GRAY, marginTop: 2 }}>{o.sub}</div>
            )}
          </div>
          <div style={{
            width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
            border: `2.5px solid ${value === o.value ? TEAL : 'rgba(0,0,0,.15)'}`,
            background: value === o.value ? TEAL : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all .15s',
          }}>
            {value === o.value && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }} />}
          </div>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} style={{ display: 'none' }} />
        </label>
      ))}
    </div>
  );
}

/* ─── Toggle — iOS switch ─────────────────────────────────────────────────── */
function Toggle({ label, sub, value, onChange }: {
  label: string; sub?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <button type="button" onClick={() => onChange(!value)} style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '13px 16px', borderRadius: 14,
      border: '1.5px solid rgba(0,0,0,.08)',
      background: value ? 'rgba(91,170,157,.06)' : '#fff',
      cursor: 'pointer', width: '100%', textAlign: 'left',
      fontFamily: 'inherit', transition: 'background .15s',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 15, fontWeight: 500, color: NAVY }}>{label}</div>
        {sub && <div style={{ fontSize: 12.5, color: GRAY, marginTop: 1 }}>{sub}</div>}
      </div>
      <div style={{
        width: 50, height: 30, borderRadius: 15, flexShrink: 0,
        background: value ? TEAL : 'rgba(0,0,0,.14)',
        position: 'relative', transition: 'background .22s',
      }}>
        <div style={{
          position: 'absolute', top: 3, left: value ? 23 : 3,
          width: 24, height: 24, borderRadius: '50%', background: '#fff',
          boxShadow: '0 1px 4px rgba(0,0,0,.25)', transition: 'left .22s',
        }} />
      </div>
    </button>
  );
}

/* ─── Slot picker ─────────────────────────────────────────────────────────── */
function SlotPicker({ slots, selected, onSelect }: {
  slots: Slot[]; selected: string; onSelect: (id: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {slots.map(s => {
        const on = selected === s.id;
        return (
          <button key={s.id} type="button" onClick={() => onSelect(s.id)} style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '15px 18px', borderRadius: 15, textAlign: 'left',
            border: `2px solid ${on ? TEAL : 'rgba(0,0,0,.09)'}`,
            background: on ? 'rgba(91,170,157,.06)' : '#fff',
            cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
            boxShadow: on ? '0 0 0 4px rgba(91,170,157,.12)' : 'none',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, flexShrink: 0,
              background: on ? 'rgba(91,170,157,.15)' : 'rgba(0,0,0,.04)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background .15s',
            }}>
              <Calendar size={20} color={on ? TEAL : GRAY} strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: NAVY, lineHeight: 1.45, textTransform: 'capitalize' }}>
                {formatSlot(s.slot_datetime)}
              </div>
              <div style={{ fontSize: 13, color: GRAY, marginTop: 3 }}>
                Duración {s.duration_min} min{s.room_name ? ` · ${s.room_name}` : ''}
              </div>
            </div>
            <div style={{
              width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
              border: `2.5px solid ${on ? TEAL : 'rgba(0,0,0,.15)'}`,
              background: on ? TEAL : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all .15s',
            }}>
              {on && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }} />}
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ─── Result screens ──────────────────────────────────────────────────────── */
function QualifiedScreen({ result, slots, prospectName, prospectEmail, onConfirmed }: {
  result: Result; slots: Slot[];
  prospectName: string; prospectEmail: string;
  onConfirmed: (slotLabel: string) => void;
}) {
  const [selectedSlot, setSelectedSlot] = useState('');
  const [booking, setBooking]           = useState(false);
  const [error, setError]               = useState('');

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setBooking(true); setError('');
    try {
      const res  = await fetch(`${API}/visit-slots/${selectedSlot}/confirm`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospect_id: result.id, prospect_name: prospectName, prospect_email: prospectEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al confirmar');
      onConfirmed(data.slot_label);
    } catch (e) { setError((e as Error).message); }
    finally { setBooking(false); }
  };

  return (
    <div>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
          background: 'linear-gradient(135deg, rgba(91,170,157,.2), rgba(91,170,157,.07))',
          border: '2px solid rgba(91,170,157,.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <CheckCircle size={40} color={TEAL} strokeWidth={1.5} />
        </div>
        <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: TEAL, margin: '0 0 8px' }}>
          ¡Felicitaciones!
        </p>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 10px', letterSpacing: '-.3px' }}>
          Tu perfil encaja con LoLô
        </h2>
        <p style={{ fontSize: 15, color: GRAY, lineHeight: 1.65, margin: 0 }}>
          Pasaste el primer filtro. Ahora elige una fecha para visitar la propiedad y conocer tu habitación.
        </p>
      </div>

      {/* Slot selection */}
      {slots.length > 0 ? (
        <>
          <p style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase', color: GRAY, marginBottom: 12 }}>
            Elige tu fecha de visita
          </p>
          <SlotPicker slots={slots} selected={selectedSlot} onSelect={setSelectedSlot} />

          {error && (
            <div style={{ marginTop: 14, padding: '12px 16px', borderRadius: 12, background: 'rgba(224,122,95,.08)', border: '1.5px solid rgba(224,122,95,.22)', fontSize: 13, color: '#c05030' }}>
              {error}
            </div>
          )}

          <button
            type="button" onClick={handleConfirm}
            disabled={!selectedSlot || booking}
            style={{
              width: '100%', height: 52, borderRadius: 999, border: 'none', marginTop: 20,
              background: selectedSlot && !booking ? TEAL : 'rgba(91,170,157,.25)',
              color: selectedSlot && !booking ? '#fff' : 'rgba(91,170,157,.6)',
              fontSize: 17, fontWeight: 600, cursor: selectedSlot && !booking ? 'pointer' : 'default',
              fontFamily: 'inherit',
              boxShadow: selectedSlot && !booking ? '0 6px 20px rgba(91,170,157,.35)' : 'none',
              transition: 'all .2s',
            }}
          >
            {booking ? 'Confirmando...' : selectedSlot ? 'Confirmar visita' : 'Selecciona un horario'}
          </button>
        </>
      ) : (
        <div style={{ padding: '20px', borderRadius: 14, background: 'rgba(91,170,157,.06)', border: '1.5px solid rgba(91,170,157,.18)', textAlign: 'center' }}>
          <p style={{ fontSize: 15, color: NAVY, lineHeight: 1.7, margin: 0 }}>
            Gracias por tu interés. En este momento no hay habitaciones disponibles, pero hemos guardado tu solicitud. Te contactaremos cuando tengamos disponibilidad.
          </p>
        </div>
      )}
    </div>
  );
}

function ConfirmedScreen({ slotLabel, email }: { slotLabel: string; email: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: 88, height: 88, borderRadius: '50%', margin: '0 auto 22px',
        background: 'linear-gradient(135deg, rgba(91,170,157,.18), rgba(91,170,157,.06))',
        border: '2px solid rgba(91,170,157,.28)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <CheckCircle size={44} color={TEAL} strokeWidth={1.5} />
      </div>

      <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: TEAL, margin: '0 0 8px' }}>
        Visita confirmada
      </p>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 24px', letterSpacing: '-.3px' }}>
        ¡Nos vemos pronto!
      </h2>

      {/* Confirmation card */}
      <div style={{ borderRadius: 16, background: BEIGE, padding: '20px', textAlign: 'left', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(91,170,157,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Calendar size={18} color={TEAL} strokeWidth={1.75} />
          </div>
          <div>
            <p style={{ fontSize: 13, color: GRAY, margin: '0 0 3px', textTransform: 'capitalize' }}>Fecha y hora</p>
            <p style={{ fontSize: 15, fontWeight: 700, color: NAVY, margin: 0, textTransform: 'capitalize' }}>{slotLabel}</p>
          </div>
        </div>
        <div style={{ height: 1, background: 'rgba(0,0,0,.06)', margin: '14px 0' }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(91,170,157,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <MapPin size={18} color={TEAL} strokeWidth={1.75} />
          </div>
          <div>
            <p style={{ fontSize: 13, color: GRAY, margin: '0 0 3px' }}>Dirección</p>
            <p style={{ fontSize: 15, fontWeight: 700, color: NAVY, margin: 0 }}>116 Raspberry Lane</p>
            <p style={{ fontSize: 13, color: GRAY, margin: '2px 0 0' }}>Smyrna, TN 37167</p>
          </div>
        </div>
      </div>

      <p style={{ fontSize: 13, color: GRAY, lineHeight: 1.7, margin: 0 }}>
        Enviamos la confirmación a <strong style={{ color: NAVY }}>{email}</strong>.
        Si necesitas cambiar la cita escríbenos a{' '}
        <a href="mailto:info@lolocoliving.com" style={{ color: TEAL, textDecoration: 'none', fontWeight: 600 }}>
          info@lolocoliving.com
        </a>
      </p>
    </div>
  );
}

function RejectedScreen({ autoDiscard }: { autoDiscard: boolean }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
        background: 'rgba(224,122,95,.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Heart size={36} color={TERRA} strokeWidth={1.5} />
      </div>
      <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: TERRA, margin: '0 0 8px' }}>
        {autoDiscard ? 'Gracias por tu interés' : 'Solicitud recibida'}
      </p>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 14px', letterSpacing: '-.3px' }}>
        {autoDiscard ? 'Te tendremos en mente' : 'La revisaremos pronto'}
      </h2>
      <p style={{ fontSize: 15, color: GRAY, lineHeight: 1.75, margin: '0 0 28px' }}>
        {autoDiscard
          ? 'Recibimos tu solicitud. Nuestro equipo la revisará y se pondrá en contacto contigo si hay algo que encaje.'
          : 'Guardamos tu solicitud. Te contactaremos cuando tengamos disponibilidad que se ajuste a tu perfil.'}
      </p>
      <a href="/" style={{
        display: 'inline-block', height: 48, lineHeight: '48px',
        padding: '0 32px', borderRadius: 999,
        background: BLUE, color: '#fff', fontSize: 15, fontWeight: 600,
        textDecoration: 'none', fontFamily: 'inherit',
      }}>
        Volver al inicio
      </a>
    </div>
  );
}

/* ─── Ocupancy pill buttons ───────────────────────────────────────────────── */
function OccupancyPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{
      flex: 1, height: 52, borderRadius: 14,
      border: `2px solid ${active ? TEAL : 'rgba(0,0,0,.09)'}`,
      background: active ? 'rgba(91,170,157,.08)' : '#fff',
      color: active ? TEAL : NAVY, fontWeight: active ? 700 : 400,
      fontSize: 15, cursor: 'pointer', fontFamily: 'inherit',
      transition: 'all .15s',
      boxShadow: active ? '0 0 0 3px rgba(91,170,157,.12)' : 'none',
    }}>
      {label}
    </button>
  );
}

/* ─── Main form ───────────────────────────────────────────────────────────── */
export default function ApplyPage() {
  const [companyId, setCompanyId]               = useState('');
  const [step, setStep]                         = useState(0);
  const [submitting, setSubmitting]             = useState(false);
  const [error, setError]                       = useState('');
  const [result, setResult]                     = useState<Result | null>(null);
  const [slots, setSlots]                       = useState<Slot[]>([]);
  const [confetti, setConfetti]                 = useState(false);
  const [confirmedSlotLabel, setConfirmedSlotLabel] = useState('');

  const [firstName, setFirstName]   = useState('');
  const [lastName, setLastName]     = useState('');
  const [email, setEmail]           = useState('');
  const [phone, setPhone]           = useState('');

  const [employer, setEmployer]           = useState('');
  const [incomeType, setIncomeType]       = useState('EMPLOYED');
  const [tenureMonths, setTenureMonths]   = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');

  const [moveIn, setMoveIn]       = useState('');
  const [stayMonths, setStayMonths] = useState('12');
  const [arrival, setArrival]     = useState('EVENING_REGULAR');
  const [occupancy, setOccupancy] = useState('SINGLE');

  const [pets, setPets]         = useState(false);
  const [smoker, setSmoker]     = useState(false);
  const [children, setChildren] = useState(false);

  useEffect(() => {
    fetch(`${API}/company/default`)
      .then(r => r.json())
      .then(d => { if (d?.id) setCompanyId(d.id); })
      .catch(() => {});
  }, []);

  const STEPS = [
    { title: '¿Quién eres?',      sub: 'Datos de contacto',         label: 'Contacto'     },
    { title: '¿En qué trabajas?', sub: 'Estabilidad económica',     label: 'Empleo'       },
    { title: '¿Cuándo y cómo?',   sub: 'Último paso · 30 segundos', label: 'Preferencias' },
  ];

  const canNext = () => {
    if (step === 0) return firstName.trim() && lastName.trim() && email.includes('@');
    return true;
  };

  const handleSubmit = async () => {
    if (!companyId) { setError('Error de configuración. Recarga la página.'); return; }
    setSubmitting(true); setError('');
    try {
      const payload: Record<string, unknown> = {
        company_id: companyId,
        first_name: firstName.trim(), last_name: lastName.trim(),
        email: email.trim() || undefined,
        phone: phone ? (phone.startsWith('+') ? phone : `+1 ${phone}`) : undefined,
        employer: employer.trim() || undefined,
        income_type: incomeType || undefined,
        tenure_months: tenureMonths ? parseInt(tenureMonths) : undefined,
        monthly_income: monthlyIncome ? parseFloat(monthlyIncome) : undefined,
        desired_move_in: moveIn || undefined,
        stay_duration_months: stayMonths ? parseInt(stayMonths) : undefined,
        visit_arrival_time: arrival === 'EVENING_REGULAR_LATE' ? 'EVENING_REGULAR' : (arrival || undefined),
        occupancy_type: occupancy, pets, smoker, children, source: 'ONLINE_FORM',
      };
      Object.keys(payload).forEach(k => payload[k] === undefined && delete payload[k]);
      const res  = await fetch(`${API}/apply`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message[0] : data.message);
      setResult(data);
      if (data.qualified && !data.auto_discard) {
        setConfetti(true); setTimeout(() => setConfetti(false), 4500);
        const slotRes = await fetch(`${API}/visit-slots/public?company_id=${companyId}`);
        if (slotRes.ok) setSlots(await slotRes.json());
      }
    } catch (e) { setError((e as Error).message || 'Error de conexión. Intenta de nuevo.'); }
    finally { setSubmitting(false); }
  };

  const prospectName = `${firstName} ${lastName}`.trim();

  const renderResult = () => {
    if (!result) return null;
    if (confirmedSlotLabel) return <ConfirmedScreen slotLabel={confirmedSlotLabel} email={email} />;
    if (result.qualified && !result.auto_discard) {
      return (
        <QualifiedScreen
          result={result} slots={slots}
          prospectName={prospectName} prospectEmail={email}
          onConfirmed={label => setConfirmedSlotLabel(label)}
        />
      );
    }
    return <RejectedScreen autoDiscard={result.auto_discard} />;
  };

  return (
    <div style={{ minHeight: '100vh', background: BEIGE, display: 'flex', flexDirection: 'column' }}>
      <Confetti active={confetti} />

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 24px 20px' }}>
        <LoloLogoWink width={160} bg={BEIGE} />
      </div>

      {/* ── Card ── */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '0 16px 48px', alignItems: 'flex-start' }}>
        <div style={{
          width: '100%', maxWidth: 560,
          background: '#fff', borderRadius: 24,
          boxShadow: '0 2px 8px rgba(0,0,0,.05), 0 24px 64px rgba(0,0,0,.09)',
          overflow: 'hidden',
        }}>

          {result ? (
            <div style={{ padding: '40px 36px' }}>
              {renderResult()}
            </div>
          ) : (
            <>
              {/* ── Card header: progress + step title ── */}
              <div style={{ padding: '28px 32px 22px', borderBottom: '1px solid rgba(0,0,0,.055)' }}>
                {/* Back button */}
                {step > 0 && (
                  <button
                    type="button" onClick={() => setStep(s => s - 1)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: TEAL, fontSize: 15, fontWeight: 500,
                      padding: 0, fontFamily: 'inherit', marginBottom: 18,
                    }}
                  >
                    <ChevronLeft size={18} strokeWidth={2.2} />
                    Atrás
                  </button>
                )}

                <StepBar current={step} labels={STEPS.map(s => s.label)} />

                <p style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '.09em', textTransform: 'uppercase', color: TEAL, margin: '0 0 6px' }}>
                  Paso {step + 1} de {STEPS.length} — {STEPS[step].sub}
                </p>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: NAVY, margin: 0, letterSpacing: '-.3px' }}>
                  {STEPS[step].title}
                </h1>
              </div>

              {/* ── Form body ── */}
              <div style={{ padding: '28px 32px 36px', display: 'flex', flexDirection: 'column', gap: 18 }}>

                <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16, transition: { duration: 0.12, ease: 'easeIn' } }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
                >

                {/* ── Step 0: Contacto ── */}
                {step === 0 && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <Field label="Nombre" required>
                        <AppleInput
                          autoComplete="given-name" value={firstName}
                          onChange={e => setFirstName(e.target.value)} placeholder="Juan"
                        />
                      </Field>
                      <Field label="Apellido" required>
                        <AppleInput
                          autoComplete="family-name" value={lastName}
                          onChange={e => setLastName(e.target.value)} placeholder="García"
                        />
                      </Field>
                    </div>

                    <Field label="Correo electrónico" required>
                      <AppleInput
                        type="email" autoComplete="email" inputMode="email"
                        value={email} onChange={e => setEmail(e.target.value)}
                        placeholder="juan@gmail.com"
                      />
                      {email.length > 1 && !email.includes('@') && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                          {['@gmail.com','@yahoo.com','@hotmail.com','@outlook.com','@icloud.com'].map(d => (
                            <button key={d} type="button" onClick={() => setEmail(email + d)} style={{
                              padding: '5px 11px', borderRadius: 999,
                              border: `1.5px solid rgba(91,170,157,.3)`,
                              background: 'rgba(91,170,157,.07)', fontSize: 12.5, fontWeight: 600,
                              color: TEAL, cursor: 'pointer', fontFamily: 'inherit',
                            }}>
                              {email}{d}
                            </button>
                          ))}
                        </div>
                      )}
                    </Field>

                    <Field label="Teléfono / WhatsApp" required>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: 7,
                          padding: '0 14px', borderRadius: 14,
                          border: '1.5px solid rgba(0,0,0,.1)', background: '#FAFAF9',
                          height: 52, flexShrink: 0, color: NAVY, fontWeight: 600,
                          fontSize: 15, whiteSpace: 'nowrap',
                        }}>
                          🇺🇸 +1
                        </div>
                        <AppleInput
                          style={{ flex: 1 }}
                          type="tel" autoComplete="tel-national" inputMode="numeric"
                          value={phone}
                          onChange={e => setPhone(e.target.value.replace(/[^0-9\s()\-]/g, ''))}
                          placeholder="(615) 000-0000"
                          maxLength={14}
                        />
                      </div>
                    </Field>

                    {/* SMS consent — required for Twilio toll-free verification */}
                    <div style={{ borderRadius: 12, background: 'rgba(0,113,227,.04)', border: '1px solid rgba(0,113,227,.12)', padding: '12px 14px' }}>
                      <p style={{ fontSize: 11.5, color: '#5A7A9A', margin: 0, lineHeight: 1.6 }}>
                        Al proporcionar tu número, autorizas a <strong>LoLô Co-Living</strong> a enviarte
                        mensajes SMS sobre el estado de tu solicitud y confirmaciones de cita de visita
                        (máx. 4 mensajes/mes). Pueden aplicar tarifas de mensajes y datos.{' '}
                        Responde <strong>STOP</strong> para cancelar en cualquier momento.
                        Responde <strong>HELP</strong> para obtener ayuda.
                      </p>
                    </div>
                  </>
                )}

                {/* ── Step 1: Empleo ── */}
                {step === 1 && (
                  <>
                    <Field label="Tipo de empleo">
                      <RadioGroup name="income_type" value={incomeType} onChange={setIncomeType} options={[
                        { value: 'EMPLOYED',      label: 'Empleado',              sub: 'Trabajo con nómina / W-2' },
                        { value: 'SELF_EMPLOYED', label: 'Independiente / Freelance', sub: 'Self-employed, 1099' },
                        { value: 'OTHER',         label: 'Otro',                  sub: 'Estudiante, retirado, etc.' },
                      ]} />
                    </Field>

                    <Field label="Empleador / empresa">
                      <AppleInput
                        value={employer} onChange={e => setEmployer(e.target.value)}
                        placeholder="Nombre de la empresa o cliente"
                      />
                    </Field>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <Field label="Antigüedad laboral">
                        <AppleSelect value={tenureMonths} onChange={e => setTenureMonths(e.target.value)}>
                          <option value="">Seleccionar</option>
                          <option value="1">Menos de 3 meses</option>
                          <option value="3">3–6 meses</option>
                          <option value="6">6–12 meses</option>
                          <option value="12">1–3 años</option>
                          <option value="36">Más de 3 años</option>
                        </AppleSelect>
                      </Field>
                      <Field label="Ingreso mensual (USD)">
                        <AppleSelect value={monthlyIncome} onChange={e => setMonthlyIncome(e.target.value)}>
                          <option value="">Seleccionar</option>
                          <option value="1200">Menos de $1,600</option>
                          <option value="1600">$1,600 – $2,100</option>
                          <option value="2100">$2,100 – $2,600</option>
                          <option value="2600">$2,600 – $3,100</option>
                          <option value="3100">Más de $3,100</option>
                        </AppleSelect>
                      </Field>
                    </div>
                  </>
                )}

                {/* ── Step 2: Preferencias ── */}
                {step === 2 && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <Field label="¿Cuándo te mudas?">
                        <AppleSelect value={moveIn} onChange={e => setMoveIn(e.target.value)}>
                          <option value="">Lo antes posible</option>
                          <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+1); return d.toISOString().slice(0,10); })()}>En 1 mes</option>
                          <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+2); return d.toISOString().slice(0,10); })()}>En 2 meses</option>
                          <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+3); return d.toISOString().slice(0,10); })()}>En 3 meses</option>
                        </AppleSelect>
                      </Field>
                      <Field label="¿Por cuánto tiempo?">
                        <AppleSelect value={stayMonths} onChange={e => setStayMonths(e.target.value)}>
                          <option value="3">3 meses</option>
                          <option value="6">6 meses</option>
                          <option value="12">1 año</option>
                          <option value="24">2 años o más</option>
                        </AppleSelect>
                      </Field>
                    </div>

                    <Field label="¿Cómo es tu día a día?">
                      <RadioGroup name="arrival" value={arrival} onChange={setArrival} options={[
                        { value: 'EVENING_REGULAR',      label: 'Turno de día (6am – 5pm)',       sub: 'Salgo temprano, regreso en la tarde' },
                        { value: 'EVENING_REGULAR_LATE', label: 'Regreso en la noche (6pm+)',     sub: 'Turno tarde o trabajo de oficina' },
                        { value: 'DAYTIME',              label: 'Trabajo desde casa',             sub: 'Remoto, freelance o estudiante' },
                        { value: 'VARIES',               label: 'Horario variable',               sub: 'Turnos rotativos o irregular' },
                      ]} />
                    </Field>

                    <Field label="¿Quién se mudará?">
                      <div style={{ display: 'flex', gap: 10 }}>
                        <OccupancyPill label="Solo yo" active={occupancy === 'SINGLE'} onClick={() => setOccupancy('SINGLE')} />
                        <OccupancyPill label="Pareja" active={occupancy === 'COUPLE'} onClick={() => setOccupancy('COUPLE')} />
                      </div>
                    </Field>

                    <Field label="Estilo de vida">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <Toggle label="Tengo mascotas" sub="Perros, gatos u otras mascotas" value={pets} onChange={setPets} />
                        <Toggle label="Soy fumador/a" sub="Incluye vaporizadores" value={smoker} onChange={setSmoker} />
                        <Toggle label="Tengo hijos" sub="Menores de edad" value={children} onChange={setChildren} />
                      </div>
                    </Field>
                  </>
                )}

                </motion.div>
                </AnimatePresence>

                {/* Error */}
                {error && (
                  <div style={{ padding: '12px 16px', borderRadius: 12, background: 'rgba(224,122,95,.08)', border: '1.5px solid rgba(224,122,95,.22)', fontSize: 13, color: '#c05030', lineHeight: 1.5 }}>
                    {error}
                  </div>
                )}

                {/* CTA */}
                <div style={{ marginTop: 6 }}>
                  {step < STEPS.length - 1 ? (
                    <motion.button
                      type="button" onClick={() => canNext() && setStep(s => s + 1)}
                      disabled={!canNext()}
                      whileTap={canNext() ? { scale: 0.96 } : undefined}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      style={{
                        width: '100%', height: 50, borderRadius: 999, border: 'none',
                        background: canNext() ? BLUE : 'rgba(91,138,232,.18)',
                        color: canNext() ? '#fff' : 'rgba(91,138,232,.4)',
                        fontSize: 15, fontWeight: 600,
                        cursor: canNext() ? 'pointer' : 'default', fontFamily: 'inherit',
                        boxShadow: canNext() ? '0 6px 20px rgba(91,138,232,.32)' : 'none',
                        transition: 'background .2s ease, box-shadow .2s ease, color .2s ease',
                      }}
                    >
                      Continuar
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button" onClick={handleSubmit} disabled={submitting}
                      whileTap={!submitting ? { scale: 0.96 } : undefined}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      style={{
                        width: '100%', height: 50, borderRadius: 999, border: 'none',
                        background: submitting ? 'rgba(91,138,232,.3)' : BLUE,
                        color: '#fff', fontSize: 15, fontWeight: 600,
                        cursor: submitting ? 'default' : 'pointer', fontFamily: 'inherit',
                        boxShadow: submitting ? 'none' : '0 6px 20px rgba(91,138,232,.32)',
                        transition: 'background .2s ease, box-shadow .2s ease',
                      }}
                    >
                      {submitting ? 'Enviando…' : 'Enviar solicitud'}
                    </motion.button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '0 24px 32px', textAlign: 'center' }}>
        <p style={{ fontSize: 11.5, color: 'rgba(0,0,0,.3)', margin: 0 }}>
          © 2025 LoLô Co-Living · 116 Raspberry Lane, Smyrna TN
        </p>
      </div>
    </div>
  );
}
