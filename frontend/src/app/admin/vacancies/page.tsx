'use client';

import { useState } from 'react';
import { Home, Users, DoorOpen, SendHorizontal, X, Loader2 } from 'lucide-react';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useVacancies, useInviteCandidates, useReserveRoom } from '@/features/vacancies/hooks';
import { useProspects } from '@/features/prospects/hooks';
import type { Vacancy } from '@/features/vacancies/api';
import { ApiError } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';

const N      = '#1D1D1F';
const T      = '#0071E3';
const G      = '#3DAA6E';
const R      = '#FF3B30';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.07)';
const FILL   = '#F5F5F7';

const fieldStyle: React.CSSProperties = {
  width: '100%',
  height: 40,
  borderRadius: 10,
  border: `1.5px solid ${BORDER}`,
  padding: '0 12px',
  fontSize: 13,
  color: N,
  background: FILL,
  outline: 'none',
  boxSizing: 'border-box',
  appearance: 'none',
  WebkitAppearance: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: G3,
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: '.05em',
};

function Modal({ title, onClose, children, footer }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div style={{ position:'fixed', inset:0, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,.45)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:440, borderRadius:20, background:'#fff', boxShadow:'0 24px 80px rgba(0,0,0,.22)', overflow:'hidden' }}>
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

function InviteDialog({ vacancy }: { vacancy: Vacancy }) {
  const [open, setOpen] = useState(false);
  const [topN, setTopN]   = useState('3');
  const invite = useInviteCandidates(vacancy.id);

  function handleClose() { setOpen(false); invite.reset(); }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:`1.5px solid ${BORDER}`, background:'#fff', fontSize:12.5, fontWeight:600, color:N, cursor:'pointer' }}
      >
        <Users size={14} strokeWidth={2} /> Invitar candidatos
      </button>

      {open && (
        <Modal title="Invitar candidatos" onClose={handleClose} footer={
          <>
            <button onClick={handleClose} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>
              {invite.isSuccess ? 'Cerrar' : 'Cancelar'}
            </button>
            {!invite.isSuccess && (
              <button
                disabled={invite.isPending || !topN || Number(topN) < 1}
                onClick={() => invite.mutate(Number(topN))}
                style={{ flex:1, height:42, borderRadius:12, border:'none', background: !invite.isPending && topN && Number(topN) >= 1 ? T : 'rgba(0,0,0,.15)', fontSize:14, fontWeight:700, color:'#fff', cursor: !invite.isPending ? 'pointer' : 'not-allowed', display:'flex', alignItems:'center', justifyContent:'center', gap:7, transition:'background .15s' }}
              >
                {invite.isPending
                  ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Enviando…</>
                  : <><SendHorizontal size={15} strokeWidth={2} /> Invitar</>
                }
              </button>
            )}
          </>
        }>
          <p style={{ fontSize:13, color:G3, margin:0 }}>
            Se notificará a los prospectos con mayor score (APPROVED) sobre la vacante en{' '}
            <strong style={{ color:N }}>{vacancy.property_name ?? 'propiedad'}</strong> — {vacancy.room_name ?? vacancy.room_id.slice(0, 8)}.
          </p>
          <div>
            <label style={labelStyle}>Número de candidatos a invitar</label>
            <input
              type="number" min={1} max={10}
              style={fieldStyle}
              value={topN}
              onChange={e => setTopN(e.target.value)}
            />
          </div>
          {invite.isError && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:R, margin:0 }}>
                {invite.error instanceof ApiError ? invite.error.message : 'Error al invitar candidatos'}
              </p>
            </div>
          )}
          {invite.isSuccess && (
            <div style={{ borderRadius:10, background:'rgba(61,170,110,.08)', border:'1px solid rgba(61,170,110,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:G, margin:0 }}>
                {(invite.data as { invited?: number })?.invited ?? 0} candidato(s) invitado(s) correctamente.
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

function ReserveDialog({ vacancy }: { vacancy: Vacancy }) {
  const [open, setOpen]           = useState(false);
  const [prospectId, setProspectId] = useState('');
  const reserve   = useReserveRoom(vacancy.id);
  const prospects = useProspects('APPROVED');

  const approvedProspects = prospects.data ?? [];

  function handleClose() { setOpen(false); reserve.reset(); setProspectId(''); }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:'none', background:T, fontSize:12.5, fontWeight:600, color:'#fff', cursor:'pointer' }}
      >
        <DoorOpen size={14} strokeWidth={2} /> Reservar
      </button>

      {open && (
        <Modal title="Reservar habitación" onClose={handleClose} footer={
          <>
            <button onClick={handleClose} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>
              Cancelar
            </button>
            {!reserve.isSuccess && (
              <button
                disabled={reserve.isPending || !prospectId.trim()}
                onClick={() => reserve.mutate(prospectId.trim(), { onSuccess: () => setTimeout(handleClose, 1200) })}
                style={{ flex:1, height:42, borderRadius:12, border:'none', background: !reserve.isPending && prospectId.trim() ? T : 'rgba(0,0,0,.15)', fontSize:14, fontWeight:700, color:'#fff', cursor: !reserve.isPending && prospectId.trim() ? 'pointer' : 'not-allowed', display:'flex', alignItems:'center', justifyContent:'center', gap:7, transition:'background .15s' }}
              >
                {reserve.isPending
                  ? <><Loader2 size={15} strokeWidth={2} className="animate-spin" /> Reservando…</>
                  : 'Confirmar reserva'
                }
              </button>
            )}
          </>
        }>
          <div style={{ borderRadius:12, background:FILL, padding:'12px 14px' }}>
            <p style={{ fontSize:13, fontWeight:600, color:N, margin:'0 0 2px' }}>{vacancy.room_name ?? 'Habitación'}</p>
            <p style={{ fontSize:12, color:G3, margin:0 }}>{vacancy.property_name ?? 'Propiedad'}</p>
          </div>

          <div>
            <label style={labelStyle}>Prospecto aprobado *</label>
            {prospects.isLoading ? (
              <p style={{ fontSize:12, color:G3, margin:0 }}>Cargando prospectos…</p>
            ) : approvedProspects.length === 0 ? (
              <div style={{ borderRadius:10, background:'rgba(224,122,95,.08)', border:'1px solid rgba(224,122,95,.2)', padding:'10px 14px' }}>
                <p style={{ fontSize:12, color:'#E07A5F', margin:0 }}>No hay prospectos aprobados disponibles. Aprueba un prospecto antes de reservar.</p>
              </div>
            ) : (
              <select
                style={fieldStyle}
                value={prospectId}
                onChange={e => setProspectId(e.target.value)}
              >
                <option value="">Seleccionar prospecto…</option>
                {approvedProspects.map(p => (
                  <option key={p.id} value={p.id}>
                    {[p.first_name, p.last_name].filter(Boolean).join(' ')}{p.email ? ` — ${p.email}` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <p style={{ fontSize:11.5, color:G3, margin:0 }}>
            La habitación cambiará a estado <strong>RESERVED</strong> y el prospecto a <strong>CONTRACTED</strong>.
          </p>

          {reserve.isError && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:R, margin:0 }}>
                {reserve.error instanceof ApiError ? reserve.error.message : 'Error al reservar'}
              </p>
            </div>
          )}
          {reserve.isSuccess && (
            <div style={{ borderRadius:10, background:'rgba(61,170,110,.08)', border:'1px solid rgba(61,170,110,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:G, margin:0 }}>Habitación reservada correctamente.</p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  const location = [vacancy.property_name, vacancy.room_name].filter(Boolean).join(' · ');
  return (
    <div
      style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)', transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.015)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='#fff'}
    >
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12 }}>
        <div style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,113,227,.1)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Home size={16} strokeWidth={1.75} color={T} />
          </div>
          <div>
            <p style={{ fontWeight:600, fontSize:13, color:N, margin:0 }}>{location || vacancy.room_id.slice(0, 8) + '…'}</p>
            <div style={{ marginTop:4, display:'flex', alignItems:'center', gap:8 }}>
              <StatusBadge status={vacancy.status} />
              {vacancy.type && (
                <span style={{ fontSize:11, fontWeight:600, color:G3, background:'rgba(0,0,0,.06)', borderRadius:6, padding:'2px 7px' }}>{vacancy.type}</span>
              )}
              <span style={{ fontSize:11, color:G3 }}>{formatDate(vacancy.created_at)}</span>
            </div>
          </div>
        </div>
        {vacancy.status === 'AVAILABLE' && (
          <div style={{ display:'flex', flexShrink:0, gap:8 }}>
            <InviteDialog vacancy={vacancy} />
            <ReserveDialog vacancy={vacancy} />
          </div>
        )}
      </div>
    </div>
  );
}

const STATUS_FILTERS = ['ALL', 'AVAILABLE', 'RESERVED', 'FILLED'] as const;
const FILTER_LABELS: Record<string, string> = { ALL:'Todas', AVAILABLE:'Disponibles', RESERVED:'Reservadas', FILLED:'Ocupadas' };

export default function VacanciesPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const { data, isLoading, isError, error, refetch } = useVacancies(
    statusFilter === 'ALL' ? undefined : statusFilter,
  );

  const available = data?.filter((v) => v.status === 'AVAILABLE') ?? [];

  return (
    <div>
      {/* Page header */}
      <div className="lolo-ph" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <p style={{ fontSize:24, fontWeight:700, color:N, letterSpacing:'-.5px', margin:0, lineHeight:1.15 }}>Vacantes</p>
          <p style={{ fontSize:12, color:G3, marginTop:2 }}>Habitaciones disponibles — invita candidatos o reserva para un prospecto aprobado.</p>
        </div>
      </div>

      {/* Status pills */}
      <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:16 }}>
        {STATUS_FILTERS.map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{ height:30, padding:'0 14px', borderRadius:999, fontSize:12.5, fontWeight:600, border:'none', cursor:'pointer', transition:'all .15s', background: statusFilter === s ? N : 'rgba(0,0,0,.06)', color: statusFilter === s ? '#fff' : G3 }}
          >
            {FILTER_LABELS[s] ?? s}
          </button>
        ))}
      </div>

      {/* Available alert */}
      {statusFilter === 'ALL' && !isLoading && available.length > 0 && (
        <div style={{ borderRadius:12, background:'rgba(224,122,95,.08)', border:'1px solid rgba(224,122,95,.18)', padding:'10px 14px', marginBottom:14 }}>
          <p style={{ fontSize:13, color:'#C06040', margin:0 }}>
            <strong>{available.length}</strong> habitación{available.length !== 1 ? 'es disponibles' : ' disponible'} — considera invitar candidatos de la lista de espera.
          </p>
        </div>
      )}

      {isLoading && <ListSkeleton rows={4} />}
      {isError   && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && (!data || data.length === 0) && (
        <EmptyState
          title="Sin vacantes"
          description="Las vacantes se generan automáticamente cuando un residente hace check-out o una habitación queda disponible."
        />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {data.map(v => (
            <VacancyCard key={v.id} vacancy={v} />
          ))}
        </div>
      )}
    </div>
  );
}
