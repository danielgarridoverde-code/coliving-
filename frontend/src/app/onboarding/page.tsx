'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Home, DollarSign, CalendarDays, ShieldCheck, Car, Phone, User, CreditCard,
  Camera, FileText, Check, CheckCircle2, Loader2, PenLine, Clock, MailCheck,
} from 'lucide-react';
import { formatVisitDateTime, PROPERTY_TZ_LABEL } from '@/lib/property-tz';
import { resizeToDataUrl } from '@/lib/image-to-dataurl';
import { ContractView } from '@/components/ui/contract-view';

const T = '#0071E3';
const N = '#1D1D1F';
const G = '#6E6E73';
const GREEN = '#3DAA6E';
const RED = '#FF3B30';
const BORDER = 'rgba(0,0,0,.10)';
const FILL = '#F5F5F7';

type Slot = { id: string; slot_datetime: string };
type Offer = {
  firstName?: string; email?: string; phone?: string; emailMasked?: string;
  offer?: {
    roomName?: string; roomLetter?: string; rent?: number | null; paymentWindow?: string | null;
    deposit?: number | null; depositReserva?: number | null; depositSaldo?: number | null;
    durationUnit?: string | null; durationQty?: number | null; startDate?: string | null; endDate?: string | null;
    areas?: string[] | null; notes?: string | null;
  };
  slots?: Slot[]; alreadySubmitted?: boolean; contractStatus?: string | null; contractHtml?: string | null;
  error?: string;
};

const money = (n?: number | null) => (n == null ? null : `$${Number(n).toLocaleString('en-US')}`);
const field: React.CSSProperties = { width: '100%', height: 46, borderRadius: 12, border: `1px solid ${BORDER}`, padding: '0 14px', fontSize: 16, color: N, background: '#fff', outline: 'none', boxSizing: 'border-box' };

function Section({ icon: Icon, title, children }: { icon: typeof Home; title: string; children: React.ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={18} strokeWidth={1.9} color={T} />
        <h2 style={{ fontSize: 15, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.2px' }}>{title}</h2>
      </div>
      {children}
    </section>
  );
}
function Lbl({ children }: { children: React.ReactNode }) {
  return <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: G, margin: '0 0 6px' }}>{children}</label>;
}
function ImagePicker({ label, icon: Icon, value, onChange, maxPx }: { label: string; icon: typeof Camera; value: string; onChange: (v: string) => void; maxPx: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (f?: File) => {
    if (!f) return;
    setErr(''); setBusy(true);
    try { onChange(await resizeToDataUrl(f, maxPx, 0.8)); } catch { setErr('No se pudo procesar la imagen.'); } finally { setBusy(false); }
  };
  return (
    <div>
      <Lbl>{label}</Lbl>
      <input ref={ref} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => pick(e.target.files?.[0])} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy}
        style={{ width: '100%', minHeight: 92, borderRadius: 14, cursor: 'pointer', border: value ? `1.5px solid ${GREEN}` : `1.5px dashed ${BORDER}`, background: value ? 'rgba(61,170,110,.06)' : FILL, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}>
        {busy ? <Loader2 size={22} className="animate-spin" color={G} />
          : value ? (<>{maxPx <= 600 ? <img src={value} alt="" style={{ width: 60, height: 60, borderRadius: 12, objectFit: 'cover' }} /> : <FileText size={26} strokeWidth={1.7} color={GREEN} />}<span style={{ fontSize: 13, fontWeight: 600, color: GREEN, display: 'flex', alignItems: 'center', gap: 5 }}><Check size={14} strokeWidth={2.4} /> Listo · cambiar</span></>)
          : (<><Icon size={26} strokeWidth={1.7} color={G} /><span style={{ fontSize: 13, fontWeight: 600, color: G }}>Toca para subir o tomar foto</span></>)}
      </button>
      {err && <p style={{ fontSize: 12, color: RED, margin: '5px 0 0' }}>{err}</p>}
    </div>
  );
}
function Term({ icon: Icon, label, value }: { icon: typeof Home; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Icon size={16} strokeWidth={1.9} color={G} style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 13.5, color: G, minWidth: 90 }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: N, marginLeft: 'auto', textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function shell(inner: React.ReactNode) {
  return (
    <div style={{ minHeight: '100vh', background: FILL, padding: 'clamp(12px,4vw,32px)', fontFamily: 'var(--font-app)' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', borderRadius: 20, overflow: 'hidden', boxShadow: '0 8px 40px rgba(0,0,0,.08)' }}>{inner}</div>
    </div>
  );
}

function OnboardingInner() {
  const token = useSearchParams().get('token') ?? '';
  const [offer, setOffer] = useState<Offer | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  // fill fields
  const [legalName, setLegalName] = useState(''); const [legalAddress, setLegalAddress] = useState('');
  const [phone, setPhone] = useState(''); const [dob, setDob] = useState(''); const [pin, setPin] = useState('');
  const [idType, setIdType] = useState(''); const [idNumber, setIdNumber] = useState('');
  const [iss, setIss] = useState(''); const [exp, setExp] = useState('');
  const [vehicle, setVehicle] = useState(''); const [vehicleColor, setVehicleColor] = useState(''); const [plate, setPlate] = useState('');
  const [emName, setEmName] = useState(''); const [emPhone, setEmPhone] = useState('');
  const [photo, setPhoto] = useState(''); const [idDoc, setIdDoc] = useState(''); const [slotId, setSlotId] = useState('');
  // sign fields
  const [otpSent, setOtpSent] = useState(false); const [code, setCode] = useState(''); const [signature, setSignature] = useState('');

  const load = () => fetch(`/api/v1/onboarding/offer?token=${encodeURIComponent(token)}`).then(r => r.json())
    .then((d: Offer) => { if (d.error) setErr(d.error === 'not_found' ? 'No encontramos tu información.' : 'Enlace inválido.'); else { setOffer(d); setPhone(p => p || d.phone || ''); } })
    .catch(() => setErr('No pudimos cargar tu información.')).finally(() => setLoading(false));
  useEffect(() => { if (!token) { setLoading(false); setErr('Enlace inválido.'); return; } load(); /* eslint-disable-next-line */ }, [token]);

  const phase = !offer ? 'load'
    : offer.contractStatus === 'SIGNED' ? 'done'
    : offer.contractStatus === 'APPROVED' ? 'sign'
    : offer.alreadySubmitted || offer.contractStatus === 'PENDING_REVIEW' ? 'review'
    : 'fill';

  const submit = async () => {
    setErr('');
    if (!legalName.trim()) return setErr('Escribe tu nombre legal completo.');
    if (!idNumber.trim()) return setErr('Escribe el número de tu documento.');
    if (!idDoc) return setErr('Sube la foto de tu documento de identidad.');
    if (!pin || pin.length < 6) return setErr('Elige un PIN de 6 dígitos.');
    if ((offer?.slots?.length ?? 0) > 0 && !slotId) return setErr('Elige tu fecha de mudanza.');
    setSaving(true);
    try {
      const r = await fetch(`/api/v1/onboarding/submit?token=${encodeURIComponent(token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legal_name: legalName, legal_address: legalAddress || undefined, id_type: idType || undefined,
          id_number: idNumber, id_iss_date: iss || undefined, id_exp_date: exp || undefined,
          pin, phone: phone || undefined, dob: dob || undefined,
          vehicle: vehicle || undefined, vehicle_color: vehicleColor || undefined, plate: plate || undefined,
          emergency_name: emName || undefined, emergency_phone: emPhone || undefined,
          photo_url: photo || undefined, id_document_url: idDoc || undefined, move_in_slot_id: slotId || undefined,
        }),
      });
      const d = await r.json();
      if (d.ok) await load(); else setErr('No pudimos guardar. Intenta de nuevo.');
    } catch { setErr('No pudimos guardar. Revisa tu conexión.'); } finally { setSaving(false); }
  };

  const requestOtp = async () => {
    setErr(''); setSaving(true);
    try { const r = await fetch(`/api/v1/onboarding/request-otp?token=${encodeURIComponent(token)}`, { method: 'POST' }); const d = await r.json(); if (d.ok) setOtpSent(true); else setErr('No pudimos enviar el código.'); }
    catch { setErr('Error de conexión.'); } finally { setSaving(false); }
  };
  const sign = async () => {
    setErr('');
    if (!code.trim()) return setErr('Ingresa el código que te enviamos por email.');
    if (!pin || pin.length < 4) return setErr('Crea un PIN de acceso (4 a 6 dígitos).');
    if (!signature.trim()) return setErr('Firma con tu nombre legal completo.');
    setSaving(true);
    try {
      const r = await fetch(`/api/v1/onboarding/sign?token=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, signature, pin }) });
      const d = await r.json();
      if (d.ok) await load();
      else setErr(d.error === 'bad_code' ? 'Código incorrecto.' : d.error === 'expired' ? 'El código venció, pide uno nuevo.' : d.error === 'bad_signature' ? 'La firma debe ser tu nombre legal completo.' : 'No pudimos firmar.');
    } catch { setErr('Error de conexión.'); } finally { setSaving(false); }
  };

  if (loading || phase === 'load') return shell(<div style={{ padding: 48, textAlign: 'center', color: G }}><Loader2 size={26} className="animate-spin" /></div>);
  if (err && !offer) return shell(<div style={{ padding: 40, textAlign: 'center' }}><p style={{ fontSize: 17, color: N, fontWeight: 600 }}>{err}</p><p style={{ color: G, fontSize: 14 }}>Escríbenos a info@lolocoliving.com</p></div>);

  const o = offer?.offer;
  const header = (sub: string) => (
    <header style={{ padding: 'clamp(20px,5vw,26px) clamp(20px,5vw,28px) 16px', borderBottom: `1px solid ${BORDER}` }}>
      <p style={{ fontSize: 11, color: G, letterSpacing: '.04em', margin: 0 }}>LOLÔ CO-LIVING · SMYRNA, TN</p>
      <h1 style={{ fontSize: 'clamp(22px,6vw,26px)', fontWeight: 700, color: N, margin: '6px 0 2px', letterSpacing: '-.4px' }}>Hola, {offer?.firstName}</h1>
      <p style={{ fontSize: 14, color: G, margin: 0 }}>{sub}</p>
    </header>
  );

  if (phase === 'done') return shell(
    <div style={{ padding: '48px 32px', textAlign: 'center' }}>
      <CheckCircle2 size={54} strokeWidth={1.6} color={GREEN} style={{ margin: '0 auto 12px' }} />
      <h1 style={{ fontSize: 24, fontWeight: 700, color: N, margin: '0 0 8px' }}>¡Contrato firmado, {offer?.firstName}!</h1>
      <p style={{ fontSize: 15, color: G, lineHeight: 1.6 }}>Tu ingreso está completo y ya eres parte de LoLô. Te enviaremos los detalles de acceso. ¡Bienvenido!</p>
    </div>
  );

  if (phase === 'review') return shell(
    <>
      {header('Tu información está en revisión')}
      <div style={{ padding: '32px 28px', textAlign: 'center' }}>
        <Clock size={44} strokeWidth={1.6} color={T} style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: 19, fontWeight: 700, color: N, margin: '0 0 8px' }}>Recibimos tus datos</h2>
        <p style={{ fontSize: 14.5, color: G, lineHeight: 1.6 }}>Nuestro equipo está revisando tu información y tu contrato. En cuanto lo aprobemos, <strong>te enviaremos un email</strong> para que lo leas y lo firmes. Puedes cerrar esta página.</p>
      </div>
    </>
  );

  if (phase === 'sign') return shell(
    <>
      {header('Lee y firma tu contrato')}
      <div style={{ padding: 'clamp(16px,4vw,24px) clamp(16px,4vw,28px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <ContractView text={offer?.contractHtml || ''} />
        <Section icon={PenLine} title="Firma tu contrato">
          {!otpSent ? (
            <button onClick={requestOtp} disabled={saving} style={{ height: 50, borderRadius: 14, border: 'none', background: T, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {saving ? <Loader2 size={18} className="animate-spin" /> : <MailCheck size={18} />} Enviar código a mi email
            </button>
          ) : (
            <>
              <p style={{ fontSize: 13, color: G, margin: 0 }}>Enviamos un código de 6 dígitos a {offer?.emailMasked}.</p>
              <div><Lbl>Código de verificación</Lbl><input style={{ ...field, letterSpacing: 6, fontSize: 20, textAlign: 'center' }} inputMode="numeric" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" /></div>
              <div><Lbl>Crea tu PIN de acceso (6 dígitos)</Lbl><input style={{ ...field, letterSpacing: 6, fontSize: 18, textAlign: 'center' }} type="password" inputMode="numeric" maxLength={6} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" /><p style={{ fontSize: 12, color: G, margin: '5px 0 0' }}>Con tu correo y este PIN entrarás a tu portal.</p></div>
              <div><Lbl>Firma: escribe tu nombre legal completo</Lbl><input style={{ ...field, fontSize: 17, fontWeight: 600 }} value={signature} onChange={e => setSignature(e.target.value)} placeholder="Tu nombre legal completo" /></div>
              <button onClick={sign} disabled={saving} style={{ height: 52, borderRadius: 14, border: 'none', background: GREEN, color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {saving ? <Loader2 size={18} className="animate-spin" /> : <PenLine size={18} />} Firmar contrato
              </button>
            </>
          )}
        </Section>
        {err && <div style={{ borderRadius: 12, background: 'rgba(255,59,48,.08)', border: '1px solid rgba(255,59,48,.2)', padding: '12px 14px' }}><p style={{ fontSize: 13.5, color: RED, margin: 0 }}>{err}</p></div>}
      </div>
    </>
  );

  // phase === 'fill'
  return shell(
    <>
      {header('Completa tu perfil y sube tu documento')}
      <div style={{ padding: 'clamp(16px,4vw,20px) clamp(20px,5vw,28px)', background: 'rgba(0,113,227,.045)', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}><ShieldCheck size={16} strokeWidth={2} color={T} /><span style={{ fontSize: 12, fontWeight: 700, color: T, letterSpacing: '.03em' }}>TU OFERTA</span></div>
        <div style={{ display: 'grid', gap: 8 }}>
          {o?.roomName && <Term icon={Home} label="Habitación" value={o.roomName} />}
          {money(o?.rent) && <Term icon={DollarSign} label="Renta" value={`${money(o?.rent)} / mes`} />}
          {(o?.durationQty ?? 0) > 0 && <Term icon={CalendarDays} label="Duración" value={`${o?.durationQty} ${o?.durationUnit === 'DAYS' ? 'días' : o?.durationUnit === 'YEARS' ? 'años' : 'meses'}`} />}
          {money(o?.deposit) && <Term icon={ShieldCheck} label="Depósito" value={`${money(o?.deposit)} · al mudarse`} />}
        </div>
      </div>

      <div style={{ padding: 'clamp(20px,5vw,26px) clamp(20px,5vw,28px)', display: 'flex', flexDirection: 'column', gap: 26 }}>
        {(offer?.slots?.length ?? 0) > 0 && (
          <Section icon={CalendarDays} title="Elige tu mudanza">
            <p style={{ fontSize: 12.5, color: G, margin: '-4px 0 2px' }}>Horarios en {PROPERTY_TZ_LABEL}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {offer!.slots!.map(s => { const on = slotId === s.id; return (
                <button key={s.id} type="button" onClick={() => setSlotId(s.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer', border: `1.5px solid ${on ? T : BORDER}`, background: on ? 'rgba(0,113,227,.06)' : '#fff', fontSize: 15, fontWeight: on ? 700 : 500, color: N }}>
                  <span style={{ width: 20, height: 20, borderRadius: 999, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? T : 'transparent', border: on ? 'none' : `1.5px solid ${BORDER}` }}>{on && <Check size={13} strokeWidth={3} color="#fff" />}</span>
                  {formatVisitDateTime(s.slot_datetime)}
                </button>); })}
            </div>
          </Section>
        )}

        <Section icon={CreditCard} title="Tu identidad">
          <div><Lbl>Nombre legal completo (como en tu documento)</Lbl><input style={field} value={legalName} onChange={e => setLegalName(e.target.value)} placeholder="Ej. Rodolfo J. Rojas Rondon" /></div>
          <div><Lbl>Dirección</Lbl><input style={field} value={legalAddress} onChange={e => setLegalAddress(e.target.value)} placeholder="Calle, ciudad, estado, ZIP" /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 160px' }}><Lbl>Tipo de documento</Lbl>
              <select style={{ ...field, appearance: 'auto' }} value={idType} onChange={e => setIdType(e.target.value)}>
                <option value="">Selecciona…</option>
                <option value="Licencia de conducir">Licencia de conducir</option>
                <option value="Pasaporte">Pasaporte</option>
                <option value="Green Card">Green Card / Residencia</option>
                <option value="INE">INE (México)</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div style={{ flex: '1 1 140px' }}><Lbl>Número</Lbl><input style={field} value={idNumber} onChange={e => setIdNumber(e.target.value)} placeholder="Como aparece" /></div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}><Lbl>Emisión</Lbl><input style={field} type="date" value={iss} onChange={e => setIss(e.target.value)} /></div>
            <div style={{ flex: 1 }}><Lbl>Expiración</Lbl><input style={field} type="date" value={exp} onChange={e => setExp(e.target.value)} /></div>
          </div>
          <ImagePicker label="Foto de tu documento de identidad" icon={FileText} value={idDoc} onChange={setIdDoc} maxPx={1400} />
          <p style={{ fontSize: 12, color: G, margin: '-2px 0 0' }}>Verificaremos que coincidan con tu documento.</p>
        </Section>

        <Section icon={User} title="Tus datos">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 160px' }}><Lbl>Teléfono</Lbl><input style={field} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 615…" /></div>
            <div style={{ flex: '1 1 160px' }}><Lbl>Fecha de nacimiento</Lbl><input style={field} type="date" value={dob} onChange={e => setDob(e.target.value)} /></div>
          </div>
          <div><Lbl>Crea tu PIN de acceso (6 dígitos)</Lbl><input style={field} type="password" inputMode="numeric" maxLength={6} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" /><p style={{ fontSize: 12, color: G, margin: '5px 0 0' }}>Con tu correo y este PIN entrarás a tu portal.</p></div>
          <ImagePicker label="Foto de perfil (opcional)" icon={Camera} value={photo} onChange={setPhoto} maxPx={600} />
        </Section>

        <Section icon={Car} title="Tu auto (opcional)">
          <input style={field} value={vehicle} onChange={e => setVehicle(e.target.value)} placeholder="Marca y modelo" />
          <div style={{ display: 'flex', gap: 10 }}><input style={{ ...field, flex: 1 }} value={vehicleColor} onChange={e => setVehicleColor(e.target.value)} placeholder="Color" /><input style={{ ...field, flex: 1 }} value={plate} onChange={e => setPlate(e.target.value)} placeholder="Placa" /></div>
        </Section>

        <Section icon={Phone} title="Contacto de emergencia (opcional)">
          <div style={{ display: 'flex', gap: 10 }}><input style={{ ...field, flex: 1 }} value={emName} onChange={e => setEmName(e.target.value)} placeholder="Nombre" /><input style={{ ...field, flex: 1 }} value={emPhone} onChange={e => setEmPhone(e.target.value)} placeholder="Teléfono" /></div>
        </Section>

        {err && <div style={{ borderRadius: 12, background: 'rgba(255,59,48,.08)', border: '1px solid rgba(255,59,48,.2)', padding: '12px 14px' }}><p style={{ fontSize: 13.5, color: RED, margin: 0 }}>{err}</p></div>}
        <button onClick={submit} disabled={saving} style={{ height: 52, borderRadius: 14, border: 'none', background: T, color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {saving ? <><Loader2 size={18} className="animate-spin" /> Enviando…</> : 'Enviar mi información'}
        </button>
        <p style={{ fontSize: 12, color: G, textAlign: 'center', margin: 0 }}>Después de enviar, revisaremos tu contrato y te avisaremos por email para firmarlo.</p>
      </div>
    </>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div style={{ padding: 48, textAlign: 'center', color: G }}><Loader2 size={24} className="animate-spin" /></div>}>
      <OnboardingInner />
    </Suspense>
  );
}
