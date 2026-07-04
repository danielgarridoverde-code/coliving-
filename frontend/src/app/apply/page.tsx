'use client';

import { useEffect, useState } from 'react';

const API = '/api/v1';

const NAVY = '#1F3A5F';
const TEAL = '#5BAA9D';
const TERRA = '#E07A5F';
const BEIGE = '#F7F3EF';

type Slot = { id: string; slot_datetime: string; duration_min: number; room_name?: string };
type Result = { qualified: boolean; auto_discard: boolean; score: number; message: string };

function formatSlot(dt: string) {
  const d = new Date(dt);
  return d.toLocaleString('es-ES', {
    timeZone: 'America/Chicago',
    weekday: 'long', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

// ─── Step indicator ─────────────────────────────────────────────────────────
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

// ─── Field component ─────────────────────────────────────────────────────────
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

const selectStyle: React.CSSProperties = { ...inputStyle };

// ─── Radio group ─────────────────────────────────────────────────────────────
function RadioGroup({ name, value, onChange, options }: { name: string; value: string; onChange: (v: string) => void; options: { value: string; label: string; sub?: string }[] }) {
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
            width: 18, height: 18, borderRadius: '50', flexShrink: 0,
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

// ─── Toggle pill ─────────────────────────────────────────────────────────────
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

// ─── Result screen ───────────────────────────────────────────────────────────
function ResultScreen({ result, slots }: { result: Result; slots: Slot[] }) {
  const qualified = result.qualified && !result.auto_discard;
  return (
    <div style={{ textAlign: 'center', padding: '8px 0 24px' }}>
      <div style={{
        width: 72, height: 72, borderRadius: '50%', margin: '0 auto 20px',
        background: qualified ? 'rgba(91,170,157,.12)' : result.auto_discard ? 'rgba(224,122,95,.12)' : 'rgba(31,58,95,.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 32,
      }}>
        {qualified ? '🎉' : result.auto_discard ? '💛' : '📋'}
      </div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>
        {qualified ? '¡Tu perfil encaja con LoLô!' : result.auto_discard ? 'Gracias por tu interés' : 'Solicitud recibida'}
      </h2>
      <p style={{ fontSize: 14, color: 'rgba(31,58,95,.5)', margin: '0 0 24px', lineHeight: 1.6 }}>
        {qualified
          ? 'Hemos enviado un email con los horarios disponibles para visitar la propiedad. ¡Revisa tu bandeja de entrada!'
          : result.auto_discard
            ? 'Actualmente nuestros espacios están diseñados para un perfil específico. Te deseamos mucho éxito.'
            : 'Guardamos tu solicitud. Te contactaremos cuando tengamos disponibilidad que se ajuste a tu perfil.'}
      </p>

      {qualified && slots.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: 8 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(31,58,95,.5)', marginBottom: 10, letterSpacing: '.3px', textTransform: 'uppercase' }}>
            Horarios disponibles
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {slots.map(s => (
              <div key={s.id} style={{
                padding: '12px 16px', borderRadius: 12,
                border: '1.5px solid rgba(91,170,157,.25)', background: 'rgba(91,170,157,.05)',
                fontSize: 14, color: NAVY, fontWeight: 500,
              }}>
                📅 {formatSlot(s.slot_datetime)}
                <span style={{ fontSize: 12, color: 'rgba(31,58,95,.4)', fontWeight: 400, marginLeft: 8 }}>
                  {s.duration_min} min{s.room_name ? ` · ${s.room_name}` : ''}
                </span>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'rgba(31,58,95,.4)', marginTop: 10, lineHeight: 1.6 }}>
            Responde el email que recibiste indicando qué horario prefieres y lo confirmamos.
          </p>
        </div>
      )}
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
    { title: 'Información personal', sub: 'Cuéntanos sobre ti' },
    { title: 'Empleo e ingresos', sub: 'Nos ayuda a evaluar tu perfil' },
    { title: 'Mudanza y preferencias', sub: 'Casi listo' },
  ];

  const canNext = () => {
    if (step === 0) return firstName.trim() && lastName.trim() && email.includes('@');
    if (step === 1) return true;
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
        visit_arrival_time: arrival || undefined,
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

      // Fetch available slots
      const slotRes = await fetch(`${API}/visit-slots/public?company_id=${companyId}`);
      if (slotRes.ok) setSlots(await slotRes.json());
    } catch (e) {
      setError((e as Error).message || 'Error de conexión. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Layout shell ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: BEIGE, fontFamily: "'Poppins', sans-serif", display: 'flex', flexDirection: 'column' }}>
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
            <ResultScreen result={result} slots={slots} />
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

              {/* ── Step 0: Personal ── */}
              {step === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Nombre" required>
                      <input style={inputStyle} value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Juan" />
                    </Field>
                    <Field label="Apellido" required>
                      <input style={inputStyle} value={lastName} onChange={e => setLastName(e.target.value)} placeholder="García" />
                    </Field>
                  </div>
                  <Field label="Correo electrónico" required>
                    <input style={inputStyle} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="juan@email.com" />
                  </Field>
                  <Field label="Teléfono / WhatsApp">
                    <div style={{ display: 'flex', gap: 8 }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px',
                        borderRadius: 11, border: '1.5px solid rgba(31,58,95,.12)', background: '#FAFAF9',
                        height: 46, flexShrink: 0, color: NAVY, fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap',
                      }}>
                        🇺🇸 +1
                      </div>
                      <input
                        style={{ ...inputStyle, flex: 1 }}
                        type="tel"
                        inputMode="numeric"
                        value={phone}
                        onChange={e => setPhone(e.target.value.replace(/[^0-9\s()\-]/g, ''))}
                        placeholder="(615) 000-0000"
                        maxLength={14}
                      />
                    </div>
                  </Field>
                </div>
              )}

              {/* ── Step 1: Employment ── */}
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Field label="Tipo de empleo">
                    <RadioGroup
                      name="income_type"
                      value={incomeType}
                      onChange={setIncomeType}
                      options={[
                        { value: 'EMPLOYED', label: 'Empleado', sub: 'Trabajo con nómina / W-2' },
                        { value: 'SELF_EMPLOYED', label: 'Independiente / Freelance', sub: 'Self-employed, 1099' },
                        { value: 'OTHER', label: 'Otro', sub: 'Estudiante, retirado, etc.' },
                      ]}
                    />
                  </Field>
                  <Field label="Empleador / empresa">
                    <input style={inputStyle} value={employer} onChange={e => setEmployer(e.target.value)} placeholder="Nombre de la empresa" />
                  </Field>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Antigüedad laboral">
                      <select style={selectStyle} value={tenureMonths} onChange={e => setTenureMonths(e.target.value)}>
                        <option value="">Seleccionar</option>
                        <option value="1">Menos de 3 meses</option>
                        <option value="3">3–6 meses</option>
                        <option value="6">6–12 meses</option>
                        <option value="12">1–3 años</option>
                        <option value="36">Más de 3 años</option>
                      </select>
                    </Field>
                    <Field label="Ingreso mensual (USD)">
                      <select style={selectStyle} value={monthlyIncome} onChange={e => setMonthlyIncome(e.target.value)}>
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

              {/* ── Step 2: Move-in & lifestyle ── */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <Field label="Fecha de llegada">
                      <input style={inputStyle} type="date" value={moveIn} onChange={e => setMoveIn(e.target.value)} />
                    </Field>
                    <Field label="Duración de estadía">
                      <select style={selectStyle} value={stayMonths} onChange={e => setStayMonths(e.target.value)}>
                        <option value="3">3 meses</option>
                        <option value="6">6 meses</option>
                        <option value="12">12 meses</option>
                        <option value="24">24+ meses</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="¿A qué hora sueles llegar a casa?">
                    <RadioGroup
                      name="arrival"
                      value={arrival}
                      onChange={setArrival}
                      options={[
                        { value: 'EVENING_REGULAR', label: 'Tarde / noche (6pm – 11pm)', sub: 'Trabajo de oficina, turno de día' },
                        { value: 'DAYTIME', label: 'Trabajo desde casa', sub: 'Remoto, freelance, estudiante' },
                        { value: 'VARIES', label: 'Varía', sub: 'Horario flexible o irregular' },
                      ]}
                    />
                  </Field>
                  <Field label="Ocupación">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[{ v: 'SINGLE', l: 'Solo yo' }, { v: 'COUPLE', l: 'Pareja' }].map(o => (
                        <button key={o.v} type="button" onClick={() => setOccupancy(o.v)} style={{
                          padding: '11px 14px', borderRadius: 11, border: `1.5px solid ${occupancy === o.v ? TEAL : 'rgba(31,58,95,.12)'}`,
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

              {/* Navigation */}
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
                    color: '#fff', fontSize: 14, fontWeight: 600, cursor: canNext() ? 'pointer' : 'default',
                    fontFamily: 'inherit', boxShadow: canNext() ? `0 4px 16px rgba(31,58,95,.25)` : 'none',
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

      {/* Footer */}
      <div style={{ padding: '16px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 11, color: 'rgba(31,58,95,.35)', margin: 0 }}>
          © 2025 LoLô Co-Living Smyrna · 116 Raspberry Lane, Smyrna TN
        </p>
      </div>
    </div>
  );
}
