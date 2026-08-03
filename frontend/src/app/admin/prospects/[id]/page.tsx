'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft, ArrowRight, Mail, Phone, Briefcase, Calendar, Star,
  MapPin, Car, UserCheck, Trash2, X, Loader2,
  CalendarDays, Home, KeyRound, CreditCard, PenLine, FileText, Plus, Clock,
} from 'lucide-react';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import { datetimeLocalToISO, PROPERTY_TZ_LABEL, formatVisitDateTime } from '@/lib/property-tz';
import { useProspect, useSetProspectStatus, useScheduleVisit, useDeleteProspect, useApproveWithOffer, useOnboardingData, useApproveContract, useVerifyIdentity } from '@/features/prospects/hooks';
import { ContractView } from '@/components/ui/contract-view';
import { useAvailableRooms } from '@/features/properties/hooks';
import { useCreateResident } from '@/features/residents/hooks';
import { ApiError } from '@/lib/api-client';
import type { Prospect } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

// ── Score label translations ──────────────────────────────────────────
const SCORE_ES: Record<string, string> = {
  Income: 'Ingresos', Arrival: 'Llegada', Duration: 'Duración',
  Referral: 'Referido', Occupancy: 'Ocupación', Employment: 'Empleo',
};

// ── Tokens ──────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const T      = '#0071E3';
const G      = '#3DAA6E';
const R      = '#FF3B30';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.07)';
const FILL   = '#F5F5F7';

const field: React.CSSProperties = {
  width: '100%', height: 40, borderRadius: 10,
  border: `1.5px solid ${BORDER}`, padding: '0 12px',
  fontSize: 13, color: N, background: FILL, outline: 'none',
  boxSizing: 'border-box',
};

const lbl: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 600, color: G3,
  marginBottom: 5, textTransform: 'uppercase', letterSpacing: '.05em',
};

function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void;
  children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div style={{ position:'fixed', inset:0, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,.45)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:460, borderRadius:20, background:'#fff', boxShadow:'0 24px 80px rgba(0,0,0,.22)', overflow:'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:`1px solid ${BORDER}` }}>
          <p style={{ fontSize:16, fontWeight:700, color:N, margin:0 }}>{title}</p>
          <button onClick={onClose} style={{ width:28, height:28, borderRadius:999, border:'none', background:'rgba(0,0,0,.07)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
            <X size={14} strokeWidth={2.5} color={N} />
          </button>
        </div>
        <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
          {children}
        </div>
        <div style={{ display:'flex', gap:10, padding:'14px 20px', borderTop:`1px solid ${BORDER}` }}>
          {footer}
        </div>
      </div>
    </div>
  );
}

// ── Status transitions ───────────────────────────────────────────────
const STATUS_TRANSITIONS: Record<string, { label: string; labelKey: string; status: string; destructive?: boolean }[]> = {
  NEW:               [{ labelKey:'admin.prospects.approveForVisit', label:'Aprobar visita',  status:'APPROVED_FOR_VISIT' }, { labelKey:'admin.prospects.approve', label:'Aprobar', status:'APPROVED' }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  APPROVED_FOR_VISIT:[{ labelKey:'admin.prospects.markVisited',     label:'Marcar visitado', status:'VISITED'           }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  VISITED:           [{ labelKey:'admin.prospects.approve',         label:'Aprobar',         status:'APPROVED'          }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  WAITLIST:          [{ labelKey:'admin.prospects.approve',         label:'Aprobar y ofertar', status:'APPROVED'        }, { labelKey:'admin.prospects.approveForVisit', label:'Aprobar visita', status:'APPROVED_FOR_VISIT' }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  APPROVED:          [],
  REJECTED:          [{ labelKey:'admin.prospects.resetToNew', label:'Restaurar a Nuevo', status:'NEW' }],
};

function OnbRow({ icon: Icon, label, value, strong }: { icon: typeof Home; label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <Icon size={14} strokeWidth={1.9} color="#8E8E93" style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 12.5, color: '#6E6E73', minWidth: 92 }}>{label}</span>
      <span style={{ fontSize: 12.5, color: N, fontWeight: strong ? 700 : 500, marginLeft: 'auto', textAlign: 'right' }}>{value}</span>
    </div>
  );
}

// ── NextStepBanner — guía al admin hacia "residente en habitación" ────
function NextStepBanner({ status, onb }: { status: string; onb?: { contract_status?: string | null; onboarding_submitted_at?: string | null; offer_room_id?: string | null } }) {
  const cs = onb?.contract_status;
  let text = '';
  let tone: 'blue' | 'amber' | 'green' = 'blue';

  if (status === 'REJECTED') return null;
  if (cs === 'SIGNED') { text = 'Contrato firmado. Si el residente aún no aparece con habitación, usa “Convertir a residente” y asígnale su cuarto.'; tone = 'green'; }
  else if (cs === 'PENDING_REVIEW') { text = 'Siguiente paso: revisa el contrato, verifica la identidad y apruébalo para que el prospecto firme.'; tone = 'amber'; }
  else if (cs === 'APPROVED') { text = 'Contrato aprobado. El prospecto debe firmar con su código (OTP); al firmar se crea el residente. También puedes “Convertir a residente” manualmente.'; tone = 'blue'; }
  else if (status === 'APPROVED') { text = 'Aprobado. Envía la oferta de mudanza (onboarding) o usa “Convertir a residente” para crear la cuenta y asignarle habitación.'; tone = 'blue'; }
  else if (status === 'WAITLIST') { text = 'En lista de espera. Cuando haya habitación disponible, usa “Aprobar y ofertar” para avanzarlo hacia su ingreso.'; tone = 'amber'; }
  else if (status === 'VISITED') { text = 'Ya visitó. Siguiente paso: “Aprobar” y ofrecerle una habitación.'; tone = 'blue'; }
  else if (status === 'APPROVED_FOR_VISIT') { text = 'Aprobado para visita. Marca “Visitado” cuando asista, o aprueba directamente.'; tone = 'blue'; }
  else if (status === 'NEW') { text = 'Nuevo prospecto. Aprueba para visita, o aprueba directo y ofrécele una habitación.'; tone = 'blue'; }
  else return null;

  const c = tone === 'green' ? { bg:'rgba(52,199,89,.08)', bd:'rgba(52,199,89,.3)', fg:'#1A7A35' }
          : tone === 'amber' ? { bg:'rgba(255,149,0,.08)', bd:'rgba(255,149,0,.3)', fg:'#B86A00' }
          : { bg:'rgba(0,113,227,.07)', bd:'rgba(0,113,227,.25)', fg:'#0057B8' };

  return (
    <div style={{ display:'flex', alignItems:'flex-start', gap:9, borderRadius:12, background:c.bg, border:`1px solid ${c.bd}`, padding:'11px 14px', marginBottom:16 }}>
      <ArrowRight size={15} strokeWidth={2.2} color={c.fg} style={{ marginTop:1, flexShrink:0 }} />
      <p style={{ fontSize:12.5, color:c.fg, margin:0, lineHeight:1.45, fontWeight:500 }}>{text}</p>
    </div>
  );
}

// ── ConvertToResidentDialog ──────────────────────────────────────────
function ConvertToResidentDialog({ prospect }: { prospect: Prospect }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const createResident = useCreateResident();
  const { data: onb } = useOnboardingData(prospect.id, open);
  const { data: availableRooms } = useAvailableRooms();
  const [roomId, setRoomId] = useState('');
  const [moveInDate, setMoveInDate] = useState('');

  // Prefill: la habitación de la oferta (si sigue disponible) + la fecha de mudanza elegida.
  useEffect(() => {
    if (!onb || !availableRooms) return;
    if (onb.offer_room_id && availableRooms.some(r => r.id === onb.offer_room_id)) {
      setRoomId(prev => prev || onb.offer_room_id!);
    }
    if (onb.move_in_datetime) {
      setMoveInDate(prev => prev || String(onb.move_in_datetime).slice(0, 10));
    }
  }, [onb, availableRooms]);

  const schema = z.object({
    first_name: z.string().min(1, t('common.required')),
    last_name:  z.string().min(1, t('common.required')),
    email:      z.string().optional(),
    phone:      z.string().optional(),
    birthday:   z.string().optional(),
    pin:        z.string().min(4, t('admin.prospects.pinError')),
  });
  type F = z.infer<typeof schema>;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: prospect.first_name, last_name: prospect.last_name,
      email: prospect.email ?? '', phone: prospect.phone ?? '', birthday: prospect.dob ?? '',
    },
  });

  // Prefill from what the prospect submitted during onboarding (birthday, PIN).
  useEffect(() => {
    if (!onb) return;
    reset({
      first_name: onb.first_name ?? prospect.first_name,
      last_name: onb.last_name ?? prospect.last_name,
      email: onb.email ?? prospect.email ?? '',
      phone: onb.phone ?? prospect.phone ?? '',
      birthday: (onb.dob as string | undefined) ?? prospect.dob ?? '',
      pin: onb.onboarding_pin ?? '',
    });
  }, [onb, prospect, reset]);

  const onSubmit = (v: F) => {
    createResident.mutate(
      {
        first_name:v.first_name, last_name:v.last_name, pin:v.pin,
        email:v.email||undefined, phone:v.phone||undefined, birthday:v.birthday||undefined,
        room_id: roomId || undefined,
        move_in_date: roomId && moveInDate ? moveInDate : undefined,
      },
      { onSuccess: (res) => { setOpen(false); router.push(`/admin/residents/${res.resident.id}`); } },
    );
  };

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:'none', background:G, fontSize:12.5, fontWeight:600, color:'#fff', cursor:'pointer' }}>
        <UserCheck size={14} strokeWidth={2} /> Convertir a residente
      </button>
      {open && (
        <Modal title="Crear cuenta de residente" onClose={() => setOpen(false)} footer={
          <>
            <button onClick={() => setOpen(false)} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>Cancelar</button>
            <button onClick={handleSubmit(onSubmit)} disabled={createResident.isPending} style={{ flex:1, height:42, borderRadius:12, border:'none', background:G, fontSize:14, fontWeight:700, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
              {createResident.isPending ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Creando…</> : 'Crear residente'}
            </button>
          </>
        }>
          {onb?.onboarding_submitted_at && (
            <div style={{ borderRadius:12, background:'rgba(61,170,110,.07)', border:'1px solid rgba(61,170,110,.22)', padding:'14px 16px', marginBottom:14 }}>
              <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:10 }}>
                <UserCheck size={15} strokeWidth={2} color={G} />
                <span style={{ fontSize:11, fontWeight:700, color:G, textTransform:'uppercase', letterSpacing:'.04em' }}>Datos enviados por el prospecto</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {onb.move_in_datetime && <OnbRow icon={CalendarDays} label="Mudanza" value={formatVisitDateTime(onb.move_in_datetime)} strong />}
                {onb.offer_room_name && <OnbRow icon={Home} label="Habitación" value={`${onb.offer_room_name}${onb.offer_rent ? ` · $${Number(onb.offer_rent).toLocaleString('en-US')}/mes` : ''}`} />}

                {/* Cruce de identidad */}
                <div style={{ borderRadius:10, background:'#fff', border:`1px solid ${BORDER}`, padding:'10px 12px', display:'flex', flexDirection:'column', gap:7 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}><CreditCard size={14} strokeWidth={2} color={T} /><span style={{ fontSize:11, fontWeight:700, color:T }}>VERIFICAR IDENTIDAD</span></div>
                  <OnbRow icon={CreditCard} label="Nombre legal" value={onb.legal_name || '—'} strong />
                  <OnbRow icon={FileText} label="N° documento" value={onb.id_number || '—'} strong />
                  {onb.id_document_url && (
                    /\.pdf(\?|$)/i.test(onb.id_document_url) || onb.id_document_url.startsWith('data:application/pdf')
                      ? <a href={onb.id_document_url} target="_blank" rel="noreferrer" style={{ fontSize:12.5, color:T, fontWeight:600, textDecoration:'none' }}>📄 Abrir documento (PDF) →</a>
                      : <a href={onb.id_document_url} target="_blank" rel="noreferrer" style={{ display:'inline-block', marginTop:4 }}><img src={onb.id_document_url} alt="Documento" style={{ maxWidth:'100%', maxHeight:180, borderRadius:8, border:`1px solid ${BORDER}`, objectFit:'contain' }} /></a>
                  )}
                  <p style={{ fontSize:11, color:G, margin:0 }}>Confirma que el nombre y número coincidan con el documento antes de crear al residente.</p>
                </div>

                {(onb.vehicle || onb.plate) && <OnbRow icon={Car} label="Auto" value={[onb.vehicle, onb.vehicle_color, onb.plate].filter(Boolean).join(' · ')} />}
                {onb.emergency_name && <OnbRow icon={Phone} label="Emergencia" value={`${onb.emergency_name}${onb.emergency_phone ? ` · ${onb.emergency_phone}` : ''}`} />}
                {onb.onboarding_pin && <OnbRow icon={KeyRound} label="PIN elegido" value={onb.onboarding_pin} strong />}
                {onb.photo_url && <a href={onb.photo_url} target="_blank" rel="noreferrer" style={{ display:'inline-block' }}><img src={onb.photo_url} alt="Foto de perfil" style={{ width:64, height:64, borderRadius:'50%', objectFit:'cover', border:`1px solid ${BORDER}` }} /></a>}
                <OnbRow icon={PenLine} label="Contrato" value={onb.contract_signed_at ? `Firmado: ${onb.contract_signature}` : 'Sin firmar'} strong />
              </div>
            </div>
          )}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div><label style={lbl}>Nombre *</label><input style={field} {...register('first_name')} />{errors.first_name && <p style={{ fontSize:10, color:R, margin:'3px 0 0' }}>{errors.first_name.message}</p>}</div>
            <div><label style={lbl}>Apellido *</label><input style={field} {...register('last_name')} />{errors.last_name && <p style={{ fontSize:10, color:R, margin:'3px 0 0' }}>{errors.last_name.message}</p>}</div>
          </div>
          <div><label style={lbl}>Email</label><input style={field} type="email" {...register('email')} /></div>
          <div><label style={lbl}>Teléfono</label><input style={field} {...register('phone')} /></div>
          <div><label style={lbl}>Fecha de nacimiento</label><input style={{ ...field }} type="date" {...register('birthday')} /></div>
          <div>
            <label style={lbl}>PIN (mín. 4 dígitos) *</label>
            <input style={field} type="password" {...register('pin')} />
            {errors.pin && <p style={{ fontSize:10, color:R, margin:'3px 0 0' }}>{errors.pin.message}</p>}
          </div>

          {/* Colocación en habitación — el paso que deja al residente EN su cuarto */}
          <div style={{ borderRadius:12, border:`1px solid ${BORDER}`, background:FILL, padding:'12px 14px', display:'flex', flexDirection:'column', gap:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:7 }}>
              <Home size={15} strokeWidth={2} color={T} />
              <span style={{ fontSize:11.5, fontWeight:700, color:T, textTransform:'uppercase', letterSpacing:'.04em' }}>Colocación en habitación</span>
            </div>
            {availableRooms && availableRooms.length > 0 ? (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <label style={lbl}>Habitación</label>
                    <select style={{ ...field }} value={roomId} onChange={e => setRoomId(e.target.value)}>
                      <option value="">Asignar después</option>
                      {availableRooms.map(r => (
                        <option key={r.id} value={r.id}>{r.name}{r.monthly_rent ? ` · $${Number(r.monthly_rent).toLocaleString('en-US')}/mes` : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Fecha de mudanza</label>
                    <input style={{ ...field, opacity: roomId ? 1 : .5 }} type="date" disabled={!roomId} value={moveInDate} onChange={e => setMoveInDate(e.target.value)} />
                  </div>
                </div>
                <p style={{ fontSize:11, color: roomId ? G : G3, margin:0 }}>
                  {roomId
                    ? '✓ El residente quedará ACTIVO y colocado en esta habitación.'
                    : 'Sin habitación, la cuenta se crea pero el residente quedará sin cuarto (podrás asignarlo después).'}
                </p>
              </>
            ) : (
              <p style={{ fontSize:12, color:'#B86A00', margin:0 }}>
                No hay habitaciones disponibles. Publica una habitación (márcala como disponible) para colocar al residente; por ahora se creará sin cuarto.
              </p>
            )}
          </div>

          {createResident.isError && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:R, margin:0 }}>
                {createResident.error instanceof ApiError ? createResident.error.message : 'Error al crear residente'}
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

// ── ScheduleVisitDialog ──────────────────────────────────────────────
function ScheduleVisitDialog({ prospectId }: { prospectId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const scheduleVisit = useScheduleVisit(prospectId);

  const schema = z.object({ scheduled_at: z.string().min(1, t('admin.prospects.visitDateRequired')) });
  type F = z.infer<typeof schema>;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });

  const onSubmit = (v: F) => {
    scheduleVisit.mutate(
      { scheduled_at: datetimeLocalToISO(v.scheduled_at) },
      { onSuccess: () => { reset(); setOpen(false); } },
    );
  };

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:`1.5px solid ${BORDER}`, background:'#fff', fontSize:12.5, fontWeight:600, color:N, cursor:'pointer' }}>
        <Calendar size={14} strokeWidth={2} /> Agendar visita
      </button>
      {open && (
        <Modal title="Agendar visita" onClose={() => { setOpen(false); scheduleVisit.reset(); }} footer={
          <>
            <button onClick={() => setOpen(false)} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>Cancelar</button>
            <button onClick={handleSubmit(onSubmit)} disabled={scheduleVisit.isPending} style={{ flex:1, height:42, borderRadius:12, border:'none', background:T, fontSize:14, fontWeight:700, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
              {scheduleVisit.isPending ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Agendando…</> : 'Confirmar'}
            </button>
          </>
        }>
          <div>
            <label style={lbl}>Fecha y hora · {PROPERTY_TZ_LABEL}</label>
            <input style={{ ...field }} type="datetime-local" {...register('scheduled_at')} />
            {errors.scheduled_at && <p style={{ fontSize:10, color:R, margin:'3px 0 0' }}>{errors.scheduled_at.message}</p>}
          </div>
          {scheduleVisit.isError && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:R, margin:0 }}>
                {scheduleVisit.error instanceof ApiError ? scheduleVisit.error.message : 'Error al agendar'}
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

const TIME_OPTIONS: { v: string; label: string }[] = (() => {
  const out: { v: string; label: string }[] = [];
  for (let h = 8; h <= 21; h++) {
    for (const m of [0, 30]) {
      const v = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const ap = h >= 12 ? 'PM' : 'AM';
      out.push({ v, label: `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}` });
    }
  }
  return out;
})();

// ── ApproveWithOfferDialog ───────────────────────────────────────────
const DEFAULT_AREAS = ['Baño asignado', 'Cocina', 'Lavandería', 'Estacionamiento'];
const DEFAULT_ROOM_INV = ['Puerta en buen estado', 'Ventana en buen estado', 'Cama tamaño queen', 'Colchón tamaño queen', 'Almohadas', 'Juego de sábanas', 'Mesas de noche', 'Televisor', 'Ventilador de techo', 'Lámparas', 'Closet', 'Cerradura funcional', 'Refrigerador personal (Nevera)', 'Piso en buen estado', 'Paredes sin daños', 'Limpieza general adecuada'];
const DEFAULT_KITCHEN_INV = ['2 platos llanos', '2 platos hondos', '2 vasos', '2 tazas', '2 tenedores', '2 cuchillos', '2 cucharas', '2 cucharillas'];

function clientEndDate(start: string, unit: string, qty: number): string {
  if (!start || !qty) return '';
  const d = new Date(start + 'T00:00:00Z');
  if (isNaN(d.getTime())) return '';
  if (unit === 'DAYS') d.setUTCDate(d.getUTCDate() + qty);
  else if (unit === 'YEARS') d.setUTCFullYear(d.getUTCFullYear() + qty);
  else d.setUTCMonth(d.getUTCMonth() + qty);
  return d.toISOString().slice(0, 10);
}

function ApproveWithOfferDialog({ prospect, onClose }: { prospect: Prospect; onClose: () => void }) {
  const approve = useApproveWithOffer(prospect.id);
  const { data: rooms } = useAvailableRooms();
  const [roomId, setRoomId] = useState('');
  const [roomLetter, setRoomLetter] = useState('');
  const [rent, setRent] = useState('');
  const [paymentWindow, setPaymentWindow] = useState('28 al 30');
  const [durUnit, setDurUnit] = useState('MONTHS');
  const [durQty, setDurQty] = useState('6');
  const [startDate, setStartDate] = useState('');
  const [deposit, setDeposit] = useState('');
  const [depReserva, setDepReserva] = useState('');
  const [depSaldo, setDepSaldo] = useState('');
  const [notes, setNotes] = useState('');
  const [areas, setAreas] = useState<string[]>(DEFAULT_AREAS);
  const [roomInv, setRoomInv] = useState(DEFAULT_ROOM_INV.map(item => ({ item, checked: true, qty: '' })));
  const [kitchenInv, setKitchenInv] = useState(DEFAULT_KITCHEN_INV.map(item => ({ item, checked: true, qty: '' })));
  const [slots, setSlots] = useState<{ date: string; time: string }[]>([{ date: '', time: '' }]);

  const endDate = clientEndDate(startDate, durUnit, Number(durQty) || 0);
  const pickRoom = (id: string) => {
    setRoomId(id);
    const r = rooms?.find(x => x.id === id);
    if (r) { setRent(String(r.monthly_rent ?? '')); setDeposit(String(r.deposit_amount ?? '')); }
  };
  const toggleArea = (a: string) => setAreas(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a]);
  const toggleInv = (list: typeof roomInv, set: typeof setRoomInv, i: number) => set(list.map((x, k) => k === i ? { ...x, checked: !x.checked } : x));
  const setQty = (list: typeof roomInv, set: typeof setRoomInv, i: number, q: string) => set(list.map((x, k) => k === i ? { ...x, qty: q } : x));
  const setSlot = (i: number, patch: Partial<{ date: string; time: string }>) => setSlots(s => s.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const addSlot = () => setSlots(s => [...s, { date: '', time: '' }]);
  const removeSlot = (i: number) => setSlots(s => s.filter((_, k) => k !== i));

  const submit = () => {
    const isoSlots = slots.filter(s => s.date && s.time).map(s => datetimeLocalToISO(`${s.date}T${s.time}`));
    approve.mutate(
      {
        room_id: roomId || null, room_letter: roomLetter || null,
        rent: rent ? Number(rent) : null, payment_window: paymentWindow || null,
        payment_day: paymentWindow ? Number(paymentWindow.replace(/\D/g, '').slice(-2)) || null : null,
        deposit: deposit ? Number(deposit) : null,
        deposit_reserva: depReserva ? Number(depReserva) : null,
        deposit_saldo: depSaldo ? Number(depSaldo) : null,
        deposit_method: 'AT_MOVEIN_CASH_OR_TRANSFER',
        duration_unit: durUnit, duration_qty: Number(durQty) || null, start_date: startDate || null,
        areas, room_inventory: roomInv.filter(x => x.checked), kitchen_inventory: kitchenInv.filter(x => x.checked),
        notes: notes || null, move_in_slots: isoSlots,
      },
      { onSuccess: onClose },
    );
  };

  const sub: React.CSSProperties = { fontSize: 12.5, fontWeight: 700, color: N, margin: '4px 0 2px' };
  return (
    <Modal title="Aprobar y enviar oferta" onClose={onClose} footer={
      <>
        <button onClick={onClose} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>Cancelar</button>
        <button onClick={submit} disabled={approve.isPending} style={{ flex:2, height:42, borderRadius:12, border:'none', background:T, fontSize:14, fontWeight:700, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
          {approve.isPending ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Enviando…</> : 'Aprobar y enviar'}
        </button>
      </>
    }>
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        <div style={{ display:'flex', gap:10 }}>
          <div style={{ flex:2 }}>
            <label style={lbl}>Habitación</label>
            <select style={{ ...field }} value={roomId} onChange={e => pickRoom(e.target.value)}>
              <option value="">— Selecciona —</option>
              {(rooms ?? []).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div style={{ width:90 }}>
            <label style={lbl}>Letra</label>
            <input style={{ ...field }} value={roomLetter} onChange={e => setRoomLetter(e.target.value.toUpperCase())} placeholder="C" maxLength={2} />
          </div>
        </div>

        <div>
          <p style={sub}>Duración del contrato</p>
          <div style={{ display:'flex', gap:8, alignItems:'flex-end' }}>
            <div style={{ flex:1 }}><label style={lbl}>Inicio</label><input style={{ ...field }} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div style={{ width:80 }}><label style={lbl}>Cantidad</label><input style={{ ...field }} type="number" min={1} value={durQty} onChange={e => setDurQty(e.target.value)} /></div>
            <div style={{ width:100 }}><label style={lbl}>Unidad</label><select style={{ ...field, appearance:'none' as const }} value={durUnit} onChange={e => setDurUnit(e.target.value)}><option value="DAYS">Días</option><option value="MONTHS">Meses</option><option value="YEARS">Años</option></select></div>
          </div>
          {endDate && <p style={{ fontSize:12, color:G, fontWeight:600, margin:'6px 0 0' }}>Termina automáticamente el {endDate}</p>}
        </div>

        <div style={{ display:'flex', gap:10 }}>
          <div style={{ flex:1 }}><label style={lbl}>Renta (USD/mes)</label><input style={{ ...field }} type="number" value={rent} onChange={e => setRent(e.target.value)} placeholder="760" /></div>
          <div style={{ flex:1 }}><label style={lbl}>Días de pago</label><input style={{ ...field }} value={paymentWindow} onChange={e => setPaymentWindow(e.target.value)} placeholder="28 al 30" /></div>
        </div>

        <div>
          <p style={sub}>Depósito (se paga al mudarse · efectivo o transferencia)</p>
          <div style={{ display:'flex', gap:8 }}>
            <div style={{ flex:1 }}><label style={lbl}>Total</label><input style={{ ...field }} type="number" value={deposit} onChange={e => setDeposit(e.target.value)} placeholder="760" /></div>
            <div style={{ flex:1 }}><label style={lbl}>Reserva</label><input style={{ ...field }} type="number" value={depReserva} onChange={e => setDepReserva(e.target.value)} placeholder="380" /></div>
            <div style={{ flex:1 }}><label style={lbl}>Saldo</label><input style={{ ...field }} type="number" value={depSaldo} onChange={e => setDepSaldo(e.target.value)} placeholder="380" /></div>
          </div>
        </div>

        <div>
          <p style={sub}>Áreas de acceso</p>
          <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
            {DEFAULT_AREAS.map(a => (
              <button key={a} onClick={() => toggleArea(a)} style={{ height:32, padding:'0 12px', borderRadius:999, fontSize:12.5, fontWeight:600, cursor:'pointer', border:`1.5px solid ${areas.includes(a) ? T : BORDER}`, background:areas.includes(a) ? 'rgba(0,113,227,.08)' : '#fff', color:areas.includes(a) ? T : N }}>{a}</button>
            ))}
          </div>
        </div>

        <details>
          <summary style={{ ...sub, cursor:'pointer' }}>Inventario del cuarto ({roomInv.filter(x => x.checked).length})</summary>
          <div style={{ display:'flex', flexDirection:'column', gap:5, marginTop:6 }}>
            {roomInv.map((x, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                <input type="checkbox" checked={x.checked} onChange={() => toggleInv(roomInv, setRoomInv, i)} style={{ width:18, height:18, accentColor:T }} />
                <span style={{ fontSize:12.5, color:N, flex:1 }}>{x.item}</span>
                <input style={{ ...field, width:70, height:32, fontSize:12 }} value={x.qty} onChange={e => setQty(roomInv, setRoomInv, i, e.target.value)} placeholder="cant." />
              </div>
            ))}
          </div>
        </details>
        <details>
          <summary style={{ ...sub, cursor:'pointer' }}>Utensilios de cocina ({kitchenInv.filter(x => x.checked).length})</summary>
          <div style={{ display:'flex', flexDirection:'column', gap:5, marginTop:6 }}>
            {kitchenInv.map((x, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                <input type="checkbox" checked={x.checked} onChange={() => toggleInv(kitchenInv, setKitchenInv, i)} style={{ width:18, height:18, accentColor:T }} />
                <span style={{ fontSize:12.5, color:N }}>{x.item}</span>
              </div>
            ))}
          </div>
        </details>

        <div>
          <label style={lbl}>Fechas de mudanza · {PROPERTY_TZ_LABEL}</label>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {slots.map((s, i) => (
              <div key={i} style={{ display:'flex', gap:8, alignItems:'center' }}>
                <input style={{ ...field, flex:1 }} type="date" value={s.date} onChange={e => setSlot(i, { date: e.target.value })} />
                <select style={{ ...field, width:120, appearance:'none' as const }} value={s.time} onChange={e => setSlot(i, { time: e.target.value })}>
                  <option value="">Hora</option>
                  {TIME_OPTIONS.map(t => <option key={t.v} value={t.v}>{t.label}</option>)}
                </select>
                {slots.length > 1 && <button onClick={() => removeSlot(i)} style={{ width:38, height:38, borderRadius:10, border:`1px solid ${BORDER}`, background:'#fff', color:R, cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}><X size={15} /></button>}
              </div>
            ))}
            <button onClick={addSlot} style={{ alignSelf:'flex-start', display:'flex', alignItems:'center', gap:5, height:34, padding:'0 12px', borderRadius:10, border:`1.5px solid ${BORDER}`, background:'#fff', fontSize:13, fontWeight:600, color:T, cursor:'pointer' }}><Plus size={14} strokeWidth={2.2} /> Agregar</button>
          </div>
        </div>

        {approve.isError && (
          <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
            <p style={{ fontSize:12, color:R, margin:0 }}>{approve.error instanceof ApiError ? approve.error.message : 'Error al aprobar'}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── ContractReviewDialog ─────────────────────────────────────────────
function ContractReviewDialog({ prospectId }: { prospectId: string }) {
  const [open, setOpen] = useState(false);
  const { data: onb } = useOnboardingData(prospectId, open);
  const approve = useApproveContract(prospectId);
  const verify = useVerifyIdentity(prospectId);
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => { if (onb?.contract_html) setText(onb.contract_html); }, [onb?.contract_html]);

  const verified = !!onb?.identity_verified;

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:'none', background:'#E07A5F', fontSize:12.5, fontWeight:700, color:'#fff', cursor:'pointer' }}>
        <FileText size={14} strokeWidth={2} /> Revisar contrato
      </button>
      {open && (
        <Modal title="Revisar contrato" onClose={() => setOpen(false)} footer={
          <>
            <button onClick={() => setEdit(e => !e)} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:13.5, fontWeight:600, color:N, cursor:'pointer' }}>{edit ? 'Ver' : 'Editar texto'}</button>
            <button
              onClick={() => approve.mutate(edit ? text : undefined, { onSuccess: () => setOpen(false) })}
              disabled={approve.isPending || !verified}
              title={!verified ? 'Primero confirma la identidad del prospecto' : undefined}
              style={{ flex:2, height:42, borderRadius:12, border:'none', background: verified ? G : '#C7C7CC', fontSize:13.5, fontWeight:700, color:'#fff', cursor: verified ? 'pointer' : 'not-allowed', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
              {approve.isPending ? <><Loader2 size={15} className="animate-spin" /> Aprobando…</> : 'Aprobar y enviar a firmar'}
            </button>
          </>
        }>
          <div style={{ maxHeight:'64vh', overflowY:'auto', margin:'-4px' }}>
            {/* Candado de identidad — obligatorio antes de aprobar */}
            <div style={{ margin:'0 0 14px', borderRadius:12, border:`1.5px solid ${verified ? 'rgba(52,199,89,.4)' : 'rgba(255,149,0,.4)'}`, background: verified ? 'rgba(52,199,89,.06)' : 'rgba(255,149,0,.06)', padding:'12px 14px' }}>
              <p style={{ fontSize:12.5, fontWeight:700, color:N, margin:'0 0 6px' }}>Verificación de identidad</p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:12, alignItems:'center', marginBottom:8 }}>
                <span style={{ fontSize:12.5, color:N }}>Documento: <strong>{onb?.id_type || '—'}</strong> · N° <strong>{onb?.id_number || '—'}</strong></span>
                {!onb?.id_document_url && <span style={{ fontSize:12, color:R }}>Sin documento</span>}
              </div>
              {onb?.id_document_url && (
                <div style={{ marginBottom:10 }}>
                  {/\.pdf(\?|$)/i.test(onb.id_document_url) || onb.id_document_url.startsWith('data:application/pdf') ? (
                    <a href={onb.id_document_url} target="_blank" rel="noreferrer" style={{ fontSize:12.5, color:'#0071E3', fontWeight:600, textDecoration:'none' }}>📄 Abrir documento (PDF) →</a>
                  ) : (
                    <a href={onb.id_document_url} target="_blank" rel="noreferrer" style={{ display:'inline-block' }}>
                      <img src={onb.id_document_url} alt="Documento de identidad" style={{ maxWidth:'100%', maxHeight:220, borderRadius:10, border:`1px solid ${BORDER}`, objectFit:'contain' }} />
                    </a>
                  )}
                </div>
              )}
              {verified ? (
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span style={{ fontSize:12.5, fontWeight:700, color:'#1A7A35' }}>✓ Identidad verificada</span>
                  <button onClick={() => verify.mutate({ verified: false })} disabled={verify.isPending} style={{ fontSize:11.5, color:G3, background:'none', border:'none', textDecoration:'underline', cursor:'pointer' }}>deshacer</button>
                </div>
              ) : (
                <label style={{ display:'flex', alignItems:'flex-start', gap:8, cursor:'pointer' }}>
                  <input type="checkbox" checked={false} disabled={verify.isPending} onChange={() => verify.mutate({ verified: true })} style={{ marginTop:2, width:16, height:16, cursor:'pointer' }} />
                  <span style={{ fontSize:12.5, color:N, lineHeight:1.45 }}>Confirmo que abrí el documento y es una identificación válida cuyos datos (nombre, dirección, N° de documento) coinciden con lo declarado.</span>
                </label>
              )}
              {!verified && <p style={{ fontSize:11.5, color:'#B86A00', margin:'8px 0 0' }}>No podrás aprobar el contrato hasta confirmar la identidad.</p>}
            </div>
            {edit
              ? <textarea value={text} onChange={e => setText(e.target.value)} style={{ ...field, width:'100%', minHeight:'52vh', fontFamily:'monospace', fontSize:12, lineHeight:1.5, padding:12 }} />
              : <ContractView text={onb?.contract_html || 'Generando…'} />}
          </div>
        </Modal>
      )}
    </>
  );
}

// ── DeleteConfirmDialog ──────────────────────────────────────────────
function DeleteConfirmDialog({ prospectId, prospectName }: { prospectId: string; prospectName: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const del = useDeleteProspect();

  const handleDelete = () => {
    del.mutate(prospectId, {
      onSuccess: () => { setOpen(false); router.push('/admin/prospects'); },
    });
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:`1.5px solid rgba(255,59,48,.3)`, background:'rgba(255,59,48,.06)', fontSize:12.5, fontWeight:600, color:R, cursor:'pointer' }}
      >
        <Trash2 size={14} strokeWidth={2} /> Eliminar
      </button>
      {open && (
        <Modal title="Eliminar prospecto" onClose={() => setOpen(false)} footer={
          <>
            <button onClick={() => setOpen(false)} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>Cancelar</button>
            <button onClick={handleDelete} disabled={del.isPending} style={{ flex:1, height:42, borderRadius:12, border:'none', background:R, fontSize:14, fontWeight:700, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
              {del.isPending ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Eliminando…</> : 'Eliminar'}
            </button>
          </>
        }>
          <p style={{ fontSize:13.5, color:N, margin:0 }}>
            ¿Eliminar a <strong>{prospectName}</strong>? El prospecto pasará a la vista de eliminados.
          </p>
          <p style={{ fontSize:12, color:G3, margin:0 }}>Puedes restaurarlo desde &ldquo;Ver eliminados&rdquo; en la vista de pipeline.</p>
          {del.isError && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:R, margin:0 }}>
                {del.error instanceof ApiError ? del.error.message : 'Error al eliminar'}
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

// ── InfoRow ──────────────────────────────────────────────────────────
function InfoRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ display:'flex', alignItems:'flex-start', gap:8 }}>
      <span style={{ flexShrink:0, marginTop:1, color:G3 }}>{icon}</span>
      <span style={{ fontSize:13, color:N, lineHeight:1.5 }}>{children}</span>
    </div>
  );
}

// ── Section card ─────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, overflow:'hidden', boxShadow:'0 1px 8px rgba(0,0,0,.05)' }}>
      <div style={{ padding:'12px 18px', borderBottom:`1px solid ${BORDER}` }}>
        <p style={{ fontSize:11, fontWeight:700, color:G3, margin:0, textTransform:'uppercase', letterSpacing:'.07em' }}>{title}</p>
      </div>
      <div style={{ padding:'14px 18px', display:'flex', flexDirection:'column', gap:10 }}>
        {children}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────
export default function ProspectDetailPage() {
  const { t } = useI18n();
  const params   = useParams<{ id: string }>();
  const { data: prospect, isLoading, isError, error, refetch } = useProspect(params.id);
  const setStatus = useSetProspectStatus(params.id);
  const [showOffer, setShowOffer] = useState(false);
  const { data: onbTop } = useOnboardingData(params.id);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !prospect) return <ErrorState error={error} onRetry={() => refetch()} />;

  const name        = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Sin nombre';
  const transitions = STATUS_TRANSITIONS[prospect.status] ?? [];

  return (
    <div style={{ maxWidth: 840 }}>
      {/* Back link */}
      <Link href="/admin/prospects" style={{ display:'inline-flex', alignItems:'center', gap:5, fontSize:13, color:G3, textDecoration:'none', marginBottom:14 }}>
        <ArrowLeft size={14} strokeWidth={2} /> Prospectos
      </Link>

      {/* Page header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:700, color:N, margin:0, letterSpacing:'-.5px' }}>{name}</h1>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:6 }}>
            <StatusBadge status={prospect.status} />
            <div style={{ display:'flex', alignItems:'center', gap:5, background:FILL, borderRadius:8, padding:'3px 9px' }}>
              <Star size={12} strokeWidth={2} color={T} />
              <span style={{ fontSize:12, fontWeight:700, color:T }}>Score {prospect.score ?? '—'}</span>
            </div>
          </div>
        </div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:8, alignItems:'center' }}>
          {onbTop?.contract_status === 'PENDING_REVIEW' && <ContractReviewDialog prospectId={prospect.id} />}
          {prospect.status === 'APPROVED' && onbTop?.contract_status !== 'SIGNED' && <ConvertToResidentDialog prospect={prospect} />}
          <ScheduleVisitDialog prospectId={prospect.id} />
          {transitions.map(tr => (
            <button
              key={tr.status}
              disabled={setStatus.isPending}
              onClick={() => (tr.status === 'APPROVED' ? setShowOffer(true) : setStatus.mutate({ status: tr.status }))}
              style={tr.destructive ? {
                height:34, padding:'0 14px', borderRadius:10,
                border:'1.5px solid rgba(255,59,48,.25)',
                background:'rgba(255,59,48,.1)', color:R,
                fontSize:12.5, fontWeight:600, cursor:'pointer',
              } : {
                height:34, padding:'0 14px', borderRadius:10,
                border:'none', background:T, color:'#fff',
                fontSize:12.5, fontWeight:600, cursor:'pointer',
              }}
            >
              {setStatus.isPending ? '…' : tr.label}
            </button>
          ))}
          <DeleteConfirmDialog prospectId={prospect.id} prospectName={name} />
        </div>
      </div>

      <NextStepBanner status={prospect.status} onb={onbTop} />

      {showOffer && <ApproveWithOfferDialog prospect={prospect} onClose={() => setShowOffer(false)} />}

      {setStatus.isError && (
        <div style={{ borderRadius:12, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px', marginBottom:14 }}>
          <p style={{ fontSize:12, color:R, margin:0 }}>
            {setStatus.error instanceof ApiError ? setStatus.error.message : 'Error al cambiar estado'}
          </p>
        </div>
      )}

      {/* Contact bar */}
      <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, padding:'12px 18px', marginBottom:16, display:'flex', flexWrap:'wrap', gap:16, boxShadow:'0 1px 8px rgba(0,0,0,.05)' }}>
        {prospect.email && (
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <Mail size={13} strokeWidth={1.75} color={G3} />
            <span style={{ fontSize:13, color:N }}>{prospect.email}</span>
          </div>
        )}
        {prospect.phone && (
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <Phone size={13} strokeWidth={1.75} color={G3} />
            <span style={{ fontSize:13, color:N }}>{prospect.phone}</span>
          </div>
        )}
        {prospect.dob && (
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <Calendar size={13} strokeWidth={1.75} color={G3} />
            <span style={{ fontSize:13, color:N }}>{formatDate(prospect.dob)}</span>
          </div>
        )}
      </div>

      {/* Two-column sections */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <Section title="Solicitud">
          {prospect.desired_move_in && (
            <InfoRow icon={<Calendar size={14} strokeWidth={1.75} />}>
              <span style={{ color:G3, fontSize:12 }}>Mudanza prevista</span><br />
              {formatDate(prospect.desired_move_in)}
              {prospect.stay_duration_months != null && ` · ${prospect.stay_duration_months} meses`}
            </InfoRow>
          )}
          {prospect.address && (
            <InfoRow icon={<MapPin size={14} strokeWidth={1.75} />}>
              <span style={{ color:G3, fontSize:12 }}>Dirección actual</span><br />
              {prospect.address}
            </InfoRow>
          )}
          {prospect.move_reason && (
            <InfoRow icon={<Star size={14} strokeWidth={1.75} />}>
              <span style={{ color:G3, fontSize:12 }}>Motivo de mudanza</span><br />
              {prospect.move_reason}
            </InfoRow>
          )}
          {prospect.source && (
            <p style={{ fontSize:12, color:G3, margin:0 }}>Fuente: {prospect.source}</p>
          )}
          <p style={{ fontSize:12, color:G3, margin:0 }}>Aplicó: {formatDate(prospect.created_at)}</p>
        </Section>

        <Section title="Empleo e ingresos">
          {prospect.employer && (
            <InfoRow icon={<Briefcase size={14} strokeWidth={1.75} />}>
              <span style={{ color:G3, fontSize:12 }}>Empleador</span><br />
              {prospect.job_title ? `${prospect.job_title} — ` : ''}{prospect.employer}
              {prospect.tenure_months != null && ` · ${prospect.tenure_months} meses`}
            </InfoRow>
          )}
          {prospect.monthly_income != null && (
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontSize:12, color:G3 }}>Ingreso mensual</span>
              <span style={{ fontSize:14, fontWeight:700, color:N }}>{formatMoney(prospect.monthly_income)}</span>
            </div>
          )}
          {!prospect.employer && !prospect.monthly_income && (
            <p style={{ fontSize:12, color:G3, margin:0 }}>Sin información de empleo</p>
          )}
        </Section>

        <Section title="Datos personales">
          <div style={{ display:'flex', gap:24 }}>
            <div>
              <p style={{ fontSize:11, color:G3, margin:'0 0 2px', textTransform:'uppercase', letterSpacing:'.05em' }}>Mascotas</p>
              <p style={{ fontSize:13, fontWeight:600, color:N, margin:0 }}>{prospect.pets ? 'Sí' : 'No'}</p>
            </div>
            <div>
              <p style={{ fontSize:11, color:G3, margin:'0 0 2px', textTransform:'uppercase', letterSpacing:'.05em' }}>Fumador</p>
              <p style={{ fontSize:13, fontWeight:600, color:N, margin:0 }}>{prospect.smoker ? 'Sí' : 'No'}</p>
            </div>
            {(prospect as any).children !== undefined && (
              <div>
                <p style={{ fontSize:11, color:G3, margin:'0 0 2px', textTransform:'uppercase', letterSpacing:'.05em' }}>Hijos</p>
                <p style={{ fontSize:13, fontWeight:600, color:N, margin:0 }}>{(prospect as any).children ? 'Sí' : 'No'}</p>
              </div>
            )}
          </div>
          {prospect.vehicle && (
            <InfoRow icon={<Car size={14} strokeWidth={1.75} />}>
              {prospect.vehicle}{prospect.plate ? ` · Placa: ${prospect.plate}` : ''}
            </InfoRow>
          )}
        </Section>

        <Section title="Score de calificación">
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontSize:12, color:G3 }}>Score total</span>
              <span style={{ fontSize:22, fontWeight:800, color: (prospect.score ?? 0) >= 65 ? G : R }}>{prospect.score ?? '—'}</span>
            </div>
            {(prospect as any).score_breakdown && (
              Object.entries((prospect as any).score_breakdown as Record<string, number>).map(([k, v]) => (
                <div key={k} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:12, color:G3 }}>{SCORE_ES[k] ?? k}</span>
                  <span style={{ fontSize:12, fontWeight:700, color: v > 0 ? G : G3 }}>{v > 0 ? `+${v}` : '0'}</span>
                </div>
              ))
            )}
            {(prospect as any).discard_reason && (
              <div style={{ borderRadius:8, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'8px 12px' }}>
                <p style={{ fontSize:12, color:R, margin:0 }}>Auto-descartado: {(prospect as any).discard_reason}</p>
              </div>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}
