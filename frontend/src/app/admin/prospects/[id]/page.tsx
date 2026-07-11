'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft, Mail, Phone, Briefcase, Calendar, Star,
  MapPin, Car, UserCheck, Trash2, X, Loader2,
} from 'lucide-react';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import { useProspect, useSetProspectStatus, useScheduleVisit, useDeleteProspect } from '@/features/prospects/hooks';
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
  NEW:               [{ labelKey:'admin.prospects.approveForVisit', label:'Aprobar visita',  status:'APPROVED_FOR_VISIT' }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  APPROVED_FOR_VISIT:[{ labelKey:'admin.prospects.markVisited',     label:'Marcar visitado', status:'VISITED'           }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  VISITED:           [{ labelKey:'admin.prospects.approve',         label:'Aprobar',         status:'APPROVED'          }, { labelKey:'admin.prospects.reject', label:'Rechazar', status:'REJECTED', destructive:true }],
  APPROVED:          [],
  REJECTED:          [{ labelKey:'admin.prospects.resetToNew', label:'Restaurar a Nuevo', status:'NEW' }],
};

// ── ConvertToResidentDialog ──────────────────────────────────────────
function ConvertToResidentDialog({ prospect }: { prospect: Prospect }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const createResident = useCreateResident();

  const schema = z.object({
    first_name: z.string().min(1, t('common.required')),
    last_name:  z.string().min(1, t('common.required')),
    email:      z.string().optional(),
    phone:      z.string().optional(),
    birthday:   z.string().optional(),
    pin:        z.string().min(4, t('admin.prospects.pinError')),
  });
  type F = z.infer<typeof schema>;

  const { register, handleSubmit, formState: { errors } } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: prospect.first_name, last_name: prospect.last_name,
      email: prospect.email ?? '', phone: prospect.phone ?? '', birthday: prospect.dob ?? '',
    },
  });

  const onSubmit = (v: F) => {
    createResident.mutate(
      { first_name:v.first_name, last_name:v.last_name, pin:v.pin, email:v.email||undefined, phone:v.phone||undefined, birthday:v.birthday||undefined },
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
      { scheduled_at: new Date(v.scheduled_at).toISOString() },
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
            <label style={lbl}>Fecha y hora</label>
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
          {prospect.status === 'APPROVED' && <ConvertToResidentDialog prospect={prospect} />}
          <ScheduleVisitDialog prospectId={prospect.id} />
          {transitions.map(tr => (
            <button
              key={tr.status}
              disabled={setStatus.isPending}
              onClick={() => setStatus.mutate({ status: tr.status })}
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
