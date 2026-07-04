'use client';

import { useEffect, useRef, useState } from 'react';

const API = '/api/v1';

const NAVY = '#1F3A5F';
const TEAL = '#5BAA9D';
const TERRA = '#E07A5F';
const BEIGE = '#F7F3EF';

type Slot = { id: string; slot_datetime: string; duration_min: number; room_name?: string };
type Result = { id: string; qualified: boolean; auto_discard: boolean; score: number; message: string };

function formatSlot(dt: string) {
  const d = new Date(dt);
  return d.toLocaleString('es-ES', {
    timeZone: 'America/Chicago',
    weekday: 'long', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

// ─── Confetti canvas ─────────────────────────────────────────────────────────
function Confetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const COLORS = [TEAL, TERRA, NAVY, '#F9C74F', '#90BE6D', '#F8961E'];
    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: 6 + Math.random() * 8,
      h: 4 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      speed: 2 + Math.random() * 3,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.15,
      drift: (Math.random() - 0.5) * 1.5,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of particles) {
        p.y += p.speed;
        p.x += p.drift;
        p.angle += p.spin;
        if (p.y < canvas.height + 20) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  if (!active) return null;
  return (
    <canvas ref={canvasRef} style={{
      position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999,
    }} />
  );
}

// ─── Step indicator ──────────────────────────────────────────────────────────
function Steps({ current, total }: { current: number; total: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: i <= current ? TEAL : 'rgba(31,58,95,.1)',
            color: i <= current ? '#fff' : 'rgba(31,58,95,.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, transition: 'all .3s',
          }}>
            {i < current ? '✓' : i + 1}
          </div>
          {i < total - 1 && (
            <div style={{ width: 40, height: 2, background: i < current ? TEAL : 'rgba(31,58,95,.1)', transition: 'all .3s' }} />
          )}
        </div>
      ))}
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: 'rgba(31,58,95,.55)', letterSpacing: '.4px', textTransform: 'uppercase' }}>
        {label}{required && <span style={{ color: TERRA, marginLeft: 2 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 46, borderRadius: 11,
  border: '1.5px solid rgba(31,58,95,.12)', background: '#FAFAF9',
  padding: '0 14px', fontSize: 14, fontFamily: 'inherit', color: NAVY,
  outline: 'none', boxSizing: 'border-box',
};

function RadioGroup({ name, value, onChange, options }: {
  name: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string; sub?: string }[];
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {options.map(o => (
        <label key={o.value} style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 14px', borderRadius: 11,
          border: `1.5px solid ${value === o.value ? TEAL : 'rgba(31,58,95,.12)'}`,
          background: value === o.value ? 'rgba(91,170,157,.06)' : '#FAFAF9',
          cursor: 'pointer', transition: 'all .15s',
        }}>
          <div style={{
            width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
            border: `2px solid ${value === o.value ? TEAL : 'rgba(31,58,95,.25)'}`,
            background: value === o.value ? TEAL : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {value === o.value && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#fff' }} />}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: NAVY }}>{o.label}</div>
            {o.sub && <div style={{ fontSize: 12, color: 'rgba(31,58,95,.45)', marginTop: 1 }}>{o.sub}</div>}
          </div>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} style={{ display: 'none' }} />
        </label>
      ))}
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
      borderRadius: 11, border: `1.5px solid ${value ? TERRA : 'rgba(31,58,95,.12)'}`,
      background: value ? 'rgba(224,122,95,.07)' : '#FAFAF9',
      cursor: 'pointer', width: '100%', textAlign: 'left',
      fontFamily: 'inherit', transition: 'all .15s',
    }}>
      <div style={{
        width: 36, height: 20, borderRadius: 10,
        background: value ? TERRA : 'rgba(31,58,95,.15)',
        position: 'relative', flexShrink: 0, transition: 'background .2s',
      }}>
        <div style={{
          position: 'absolute', top: 2, left: value ? 18 : 2,
          width: 16, height: 16, borderRadius: '50%', background: '#fff',
          transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.2)',
        }} />
      </div>
      <span style={{ fontSize: 14, fontWeight: 500, color: NAVY }}>{label}</span>
    </button>
  );
}

// ─── Slot selector ───────────────────────────────────────────────────────────
function SlotPicker({ slots, selected, onSelect }: {
  slots: Slot[]; selected: string; onSelect: (id: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {slots.map(s => {
        const active = selected === s.id;
        return (
          <button key={s.id} type="button" onClick={() => onSelect(s.id)} style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '14px 18px', borderRadius: 13, textAlign: 'left',
            border: `2px solid ${active ? TEAL : 'rgba(31,58,95,.12)'}`,
            background: active ? 'rgba(91,170,157,.07)' : '#FAFAF9',
            cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
            boxShadow: active ? `0 0 0 3px rgba(91,170,157,.15)` : 'none',
          }}>
            <div style={{
              width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${active ? TEAL : 'rgba(31,58,95,.2)'}`,
              background: active ? TEAL : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all .15s',
            }}>
              {active && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }} />}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: NAVY }}>
                📅 {formatSlot(s.slot_datetime)}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(31,58,95,.45)', marginTop: 2 }}>
                {s.duration_min} min{s.room_name ? ` · ${s.room_name}` : ''}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─── Result / booking screens ─────────────────────────────────────────────────
function QualifiedScreen({ result, slots, prospectName, prospectEmail, onConfirmed }: {
  result: Result;
  slots: Slot[];
  prospectName: string;
  prospectEmail: string;
  onConfirmed: (slotLabel: string) => void;
}) {
  const [selectedSlot, setSelectedSlot] = useState('');
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setBooking(true);
    setError('');
    try {
      const res = await fetch(`${API}/visit-slots/${selectedSlot}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect_id: result.id,
          prospect_name: prospectName,
          prospect_email: prospectEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al confirmar');
      onConfirmed(data.slot_label);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div style={{ textAlign: 'center', padding: '8px 0 8px' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%', margin: '0 auto 16px',
        background: 'rgba(91,170,157,.12)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32,
      }}>✅</div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>
        ¡Tu perfil encaja con LoLô!
      </h2>
      <p style={{ fontSize: 13, color: 'rgba(31,58,95,.5)', margin: '0 0 24px', lineHeight: 1.6 }}>
        Pasaste el primer filtro. Elige una fecha para visitar la propiedad:
      </p>

      {slots.length > 0 ? (
        <>
          <div style={{ textAlign: 'left', marginBottom: 20 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'rgba(31,58,95,.4)', letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 12 }}>
              Elige una fecha para tu visita
            </p>
            <SlotPicker slots={slots} selected={selectedSlot} onSelect={setSelectedSlot} />
          </div>

          {error && (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(224,122,95,.08)', border: '1.5px solid rgba(224,122,95,.2)', fontSize: 13, color: '#c05030', marginBottom: 14, textAlign: 'left' }}>
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedSlot || booking}
            style={{
              width: '100%', height: 50, borderRadius: 13, border: 'none',
              background: selectedSlot && !booking
                ? `linear-gradient(135deg, ${TEAL}, #3d8c80)`
                : 'rgba(31,58,95,.15)',
              color: selectedSlot ? '#fff' : 'rgba(31,58,95,.4)',
              fontSize: 15, fontWeight: 600, cursor: selectedSlot && !booking ? 'pointer' : 'default',
              fontFamily: 'inherit',
              boxShadow: selectedSlot && !booking ? '0 4px 16px rgba(91,170,157,.35)' : 'none',
              transition: 'all .2s',
            }}
          >
            {booking ? 'Confirmando...' : selectedSlot ? 'Confirmar esta fecha ✓' : 'Selecciona un horario'}
          </button>
        </>
      ) : (
        <div style={{ padding: '16px 20px', borderRadius: 12, background: 'rgba(91,170,157,.07)', border: '1.5px solid rgba(91,170,157,.2)', textAlign: 'left' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: NAVY, margin: '0 0 4px' }}>Próximo paso: coordinar tu visita</p>
          <p style={{ fontSize: 13, color: 'rgba(31,58,95,.5)', margin: 0 }}>Te contactaremos pronto con fechas disponibles.</p>
        </div>
      )}
    </div>
  );
}

function ConfirmedScreen({ slotLabel, email }: { slotLabel: string; email: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '16px 0 24px' }}>
      <div style={{
        width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
        background: `linear-gradient(135deg, rgba(91,170,157,.15), rgba(91,170,157,.05))`,
        border: `2px solid rgba(91,170,157,.3)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36,
      }}>🎉</div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>
        ¡Visita confirmada!
      </h2>
      <div style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(91,170,157,.07)', border: '1.5px solid rgba(91,170,157,.25)', margin: '16px 0', textAlign: 'left' }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: NAVY }}>📅 {slotLabel}</div>
        <div style={{ fontSize: 12, color: 'rgba(31,58,95,.45)', marginTop: 4 }}>116 Raspberry Lane, Smyrna, TN</div>
      </div>
      <p style={{ fontSize: 13, color: 'rgba(31,58,95,.5)', lineHeight: 1.7, margin: 0 }}>
        Enviamos la confirmación a <strong>{email}</strong>.<br />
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
    <div style={{ textAlign: 'center', padding: '16px 0 24px' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%', margin: '0 auto 16px',
        background: 'rgba(224,122,95,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32,
      }}>💛</div>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: NAVY, margin: '0 0 10px' }}>
        {autoDiscard ? 'Gracias por tu interés' : 'Solicitud recibida'}
      </h2>
      <p style={{ fontSize: 13, color: 'rgba(31,58,95,.5)', lineHeight: 1.7, margin: 0 }}>
        {autoDiscard
          ? 'Nuestros espacios están diseñados para un perfil específico en este momento. Te deseamos mucho éxito.'
          : 'Guardamos tu solicitud. Te contactaremos cuando tengamos disponibilidad que se ajuste a tu perfil.'}
      </p>
    </div>
  );
}

// ─── Main form ───────────────────────────────────────────────────────────────
export default function ApplyPage() {
  const [companyId, setCompanyId] = useState('');
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [confetti, setConfetti] = useState(false);
  const [confirmedSlotLabel, setConfirmedSlotLabel] = useState('');

  // Personal
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Employment
  const [employer, setEmployer] = useState('');
  const [incomeType, setIncomeType] = useState('EMPLOYED');
  const [tenureMonths, setTenureMonths] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');

  // Move-in
  const [moveIn, setMoveIn] = useState('');
  const [stayMonths, setStayMonths] = useState('12');
  const [arrival, setArrival] = useState('EVENING_REGULAR');
  const [occupancy, setOccupancy] = useState('SINGLE');

  // Lifestyle
  const [pets, setPets] = useState(false);
  const [smoker, setSmoker] = useState(false);
  const [children, setChildren] = useState(false);

  useEffect(() => {
    fetch(`${API}/company/default`)
      .then(r => r.json())
      .then(d => { if (d?.id) setCompanyId(d.id); })
      .catch(() => {});
  }, []);

  const STEPS = [
    { title: '¿Quién eres?', sub: 'Datos de contacto básicos' },
    { title: '¿En qué trabajas?', sub: 'Verificamos estabilidad económica' },
    { title: '¿Cuándo y cómo?', sub: 'Último paso — 30 segundos' },
  ];

  const canNext = () => {
    if (step === 0) return firstName.trim() && lastName.trim() && email.includes('@');
    return true;
  };

  const handleSubmit = async () => {
    if (!companyId) { setError('Error de configuración. Recarga la página.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        company_id: companyId,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim() || undefined,
        phone: phone ? (phone.startsWith('+') ? phone : `+1 ${phone}`) : undefined,
        employer: employer.trim() || undefined,
        income_type: incomeType || undefined,
        tenure_months: tenureMonths ? parseInt(tenureMonths) : undefined,
        monthly_income: monthlyIncome ? parseFloat(monthlyIncome) : undefined,
        desired_move_in: moveIn || undefined,
        stay_duration_months: stayMonths ? parseInt(stayMonths) : undefined,
        visit_arrival_time: arrival === 'EVENING_REGULAR_LATE' ? 'EVENING_REGULAR' : (arrival || undefined),
        occupancy_type: occupancy,
        pets, smoker, children,
        source: 'ONLINE_FORM',
      };
      Object.keys(payload).forEach(k => payload[k] === undefined && delete payload[k]);

      const res = await fetch(`${API}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message[0] : data.message);

      setResult(data);

      if (data.qualified && !data.auto_discard) {
        setConfetti(true);
        setTimeout(() => setConfetti(false), 4500);

        const slotRes = await fetch(`${API}/visit-slots/public?company_id=${companyId}`);
        if (slotRes.ok) setSlots(await slotRes.json());
      }
    } catch (e) {
      setError((e as Error).message || 'Error de conexión. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  const prospectName = `${firstName} ${lastName}`.trim();

  const renderResult = () => {
    if (!result) return null;
    if (confirmedSlotLabel) return <ConfirmedScreen slotLabel={confirmedSlotLabel} email={email} />;
    if (result.qualified && !result.auto_discard) {
      return (
        <QualifiedScreen
          result={result}
          slots={slots}
          prospectName={prospectName}
          prospectEmail={email}
          onConfirmed={(label) => setConfirmedSlotLabel(label)}
        />
      );
    }
    return <RejectedScreen autoDiscard={result.auto_discard} />;
  };

  return (
    <div style={{ minHeight: '100vh', background: BEIGE, fontFamily: "'Poppins', sans-serif", display: 'flex', flexDirection: 'column' }}>
      <Confetti active={confetti} />

      {/* Top bar */}
      <div style={{ background: NAVY, padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: TEAL }} />
        <span style={{ color: '#fff', fontWeight: 700, fontSize: 15, letterSpacing: '.3px' }}>LoLô Co-Living</span>
        <span style={{ color: 'rgba(255,255,255,.35)', fontSize: 13, marginLeft: 4 }}>· Smyrna, TN</span>
      </div>

      {/* Card */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '32px 16px' }}>
        <div style={{
          background: '#fff', borderRadius: 20, padding: '36px 32px',
          width: '100%', maxWidth: 520,
          boxShadow: '0 8px 40px rgba(31,58,95,.1)',
        }}>
          {result ? (
            renderResult()
          ) : (
            <>
              <h1 style={{ fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 4px', letterSpacing: '-.3px' }}>
                Solicitud de habitación
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(31,58,95,.45)', margin: '0 0 24px' }}>
                {STEPS[step].sub} · Paso {step + 1} de {STEPS.length}
              </p>

              <Steps current={step} total={STEPS.length} />

              <h2 style={{ fontSize: 17, fontWeight: 600, color: NAVY, margin: '0 0 20px' }}>{STEPS[step].title}</h2>

              {/* Step 0 */}
              {step === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Nombre" required>
                      <input style={inputStyle} autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Juan" />
                    </Field>
                    <Field label="Apellido" required>
                      <input style={inputStyle} autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="García" />
                    </Field>
                  </div>
                  <Field label="Correo electrónico" required>
                    <input
                      style={inputStyle}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="juan@gmail.com"
                    />
                    {email.length > 1 && !email.includes('@') && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {['@gmail.com','@yahoo.com','@hotmail.com','@outlook.com','@icloud.com'].map(d => (
                          <button key={d} type="button"
                            onClick={() => setEmail(email + d)}
                            style={{ padding: '4px 10px', borderRadius: 20, border: `1.5px solid rgba(91,170,157,.3)`, background: 'rgba(91,170,157,.07)', fontSize: 12, fontWeight: 600, color: TEAL, cursor: 'pointer', fontFamily: 'inherit' }}>
                            {email}{d}
                          </button>
                        ))}
                      </div>
                    )}
                  </Field>
                  <Field label="Teléfono / WhatsApp">
                    <div style={{ display: 'flex', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px', borderRadius: 11, border: '1.5px solid rgba(31,58,95,.12)', background: '#FAFAF9', height: 46, flexShrink: 0, color: NAVY, fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}>
                        🇺🇸 +1
                      </div>
                      <input style={{ ...inputStyle, flex: 1 }} type="tel" autoComplete="tel-national" inputMode="numeric" value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9\s()\-]/g, ''))} placeholder="(615) 000-0000" maxLength={14} />
                    </div>
                  </Field>
                </div>
              )}

              {/* Step 1 */}
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Field label="Tipo de empleo">
                    <RadioGroup name="income_type" value={incomeType} onChange={setIncomeType} options={[
                      { value: 'EMPLOYED', label: 'Empleado', sub: 'Trabajo con nómina / W-2' },
                      { value: 'SELF_EMPLOYED', label: 'Independiente / Freelance', sub: 'Self-employed, 1099' },
                      { value: 'OTHER', label: 'Otro', sub: 'Estudiante, retirado, etc.' },
                    ]} />
                  </Field>
                  <Field label="Empleador / empresa">
                    <input style={inputStyle} value={employer} onChange={e => setEmployer(e.target.value)} placeholder="Nombre de la empresa" />
                  </Field>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Antigüedad laboral">
                      <select style={inputStyle} value={tenureMonths} onChange={e => setTenureMonths(e.target.value)}>
                        <option value="">Seleccionar</option>
                        <option value="1">Menos de 3 meses</option>
                        <option value="3">3–6 meses</option>
                        <option value="6">6–12 meses</option>
                        <option value="12">1–3 años</option>
                        <option value="36">Más de 3 años</option>
                      </select>
                    </Field>
                    <Field label="Ingreso mensual (USD)">
                      <select style={inputStyle} value={monthlyIncome} onChange={e => setMonthlyIncome(e.target.value)}>
                        <option value="">Seleccionar</option>
                        <option value="1200">Menos de $1,600</option>
                        <option value="1600">$1,600 – $2,100</option>
                        <option value="2100">$2,100 – $2,600</option>
                        <option value="2600">$2,600 – $3,100</option>
                        <option value="3100">Más de $3,100</option>
                      </select>
                    </Field>
                  </div>
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="¿Cuándo quieres mudarte?">
                      <select style={inputStyle} value={moveIn} onChange={e => setMoveIn(e.target.value)}>
                        <option value="">Lo antes posible</option>
                        <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+1); return d.toISOString().slice(0,10); })()}>En 1 mes</option>
                        <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+2); return d.toISOString().slice(0,10); })()}>En 2 meses</option>
                        <option value={(() => { const d = new Date(); d.setMonth(d.getMonth()+3); return d.toISOString().slice(0,10); })()}>En 3 meses</option>
                      </select>
                    </Field>
                    <Field label="¿Por cuánto tiempo?">
                      <select style={inputStyle} value={stayMonths} onChange={e => setStayMonths(e.target.value)}>
                        <option value="3">3 meses</option>
                        <option value="6">6 meses</option>
                        <option value="12">1 año</option>
                        <option value="24">2 años o más</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="¿Cuál describe mejor tu día a día?">
                    <RadioGroup name="arrival" value={arrival} onChange={setArrival} options={[
                      { value: 'EVENING_REGULAR', label: 'Turno de día (6am – 5pm)', sub: 'Salgo temprano, regreso en la tarde' },
                      { value: 'EVENING_REGULAR_LATE', label: 'Regreso en la noche (después de 6pm)', sub: 'Turno tarde o trabajo de oficina' },
                      { value: 'DAYTIME', label: 'Trabajo desde casa', sub: 'Remoto, freelance o estudiante' },
                      { value: 'VARIES', label: 'Horario variable', sub: 'Turnos rotativos o irregular' },
                    ]} />
                  </Field>
                  <Field label="Ocupación">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[{ v: 'SINGLE', l: 'Solo yo' }, { v: 'COUPLE', l: 'Pareja' }].map(o => (
                        <button key={o.v} type="button" onClick={() => setOccupancy(o.v)} style={{
                          padding: '11px 14px', borderRadius: 11,
                          border: `1.5px solid ${occupancy === o.v ? TEAL : 'rgba(31,58,95,.12)'}`,
                          background: occupancy === o.v ? 'rgba(91,170,157,.08)' : '#FAFAF9',
                          color: occupancy === o.v ? TEAL : NAVY, fontWeight: 600, fontSize: 14,
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
                        }}>{o.l}</button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Estilo de vida">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <Toggle label="Tengo mascotas" value={pets} onChange={setPets} />
                      <Toggle label="Soy fumador/a" value={smoker} onChange={setSmoker} />
                      <Toggle label="Tengo hijos" value={children} onChange={setChildren} />
                    </div>
                  </Field>
                </div>
              )}

              {error && (
                <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 10, background: 'rgba(224,122,95,.08)', border: '1.5px solid rgba(224,122,95,.2)', fontSize: 13, color: '#c05030' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, gap: 10 }}>
                {step > 0 ? (
                  <button type="button" onClick={() => setStep(s => s - 1)} style={{
                    height: 48, padding: '0 20px', borderRadius: 12,
                    border: '1.5px solid rgba(31,58,95,.15)', background: 'transparent',
                    color: NAVY, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                  }}>← Atrás</button>
                ) : <div />}
                {step < STEPS.length - 1 ? (
                  <button type="button" onClick={() => canNext() && setStep(s => s + 1)} style={{
                    height: 48, padding: '0 28px', borderRadius: 12, border: 'none',
                    background: canNext() ? `linear-gradient(135deg, ${NAVY}, #254d60)` : 'rgba(31,58,95,.2)',
                    color: '#fff', fontSize: 14, fontWeight: 600,
                    cursor: canNext() ? 'pointer' : 'default', fontFamily: 'inherit',
                    boxShadow: canNext() ? `0 4px 16px rgba(31,58,95,.25)` : 'none',
                    transition: 'all .15s',
                  }}>Siguiente →</button>
                ) : (
                  <button type="button" onClick={handleSubmit} disabled={submitting} style={{
                    height: 48, padding: '0 28px', borderRadius: 12, border: 'none',
                    background: submitting ? 'rgba(31,58,95,.3)' : `linear-gradient(135deg, ${TEAL}, #3d8c80)`,
                    color: '#fff', fontSize: 14, fontWeight: 600,
                    cursor: submitting ? 'default' : 'pointer', fontFamily: 'inherit',
                    boxShadow: submitting ? 'none' : '0 4px 16px rgba(91,170,157,.35)',
                    transition: 'all .15s',
                  }}>
                    {submitting ? 'Enviando...' : 'Enviar solicitud ✓'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ padding: '16px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 11, color: 'rgba(31,58,95,.35)', margin: 0 }}>
          © 2025 LoLô Co-Living Smyrna · 116 Raspberry Lane, Smyrna TN
        </p>
      </div>
    </div>
  );
}
