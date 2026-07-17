'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, Calendar, Building2, UserCircle, Trash2, RotateCcw, Loader2, AlertTriangle, Clock } from 'lucide-react';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { useProspects, useRestoreProspect, usePurgeTestData } from '@/features/prospects/hooks';
import type { Prospect, ProspectStatus } from '@/types/domain';

// ── Tokens ──────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const T      = '#0071E3';
const TBG    = 'rgba(0,113,227,.10)';
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const RED    = '#FF3B30';
const REDBG  = 'rgba(255,59,48,.10)';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.09)';

type ColDef = { status: ProspectStatus; label: string; accent: string; accentBg: string };

const COLUMNS: ColDef[] = [
  { status: 'NEW',                label: 'Nuevos',          accent: N,          accentBg: 'rgba(0,0,0,.08)'          },
  { status: 'WAITLIST',           label: 'En espera',       accent: T,          accentBg: TBG                        },
  { status: 'APPROVED_FOR_VISIT', label: 'Visita aprobada', accent: OR,         accentBg: ORBG                       },
  { status: 'VISITED',            label: 'Visitó',          accent: '#9B6DCA',  accentBg: 'rgba(155,109,202,.10)'    },
  { status: 'APPROVED',           label: 'Aprobados',       accent: G,          accentBg: GBG                        },
  { status: 'REJECTED',           label: 'Rechazados',      accent: RED,        accentBg: REDBG                      },
];

function scoreColor(s: number) {
  if (s >= 70) return { text: G,   bg: GBG,   label: 'Alto'  };
  if (s >= 50) return { text: OR,  bg: ORBG,  label: 'Medio' };
  return             { text: RED,  bg: REDBG, label: 'Bajo'  };
}

function initials(p: Prospect) {
  const a = p.first_name?.[0] ?? '';
  const b = p.last_name?.[0]  ?? '';
  return (a + b).toUpperCase() || '?';
}

function fmtMoveIn(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtApplied(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ProspectCard({ prospect, accent, accentBg }: { prospect: Prospect; accent: string; accentBg: string }) {
  const name    = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Sin nombre';
  const sc      = scoreColor(prospect.score ?? 0);
  const moveIn  = fmtMoveIn(prospect.desired_move_in);
  const applied = fmtApplied(prospect.created_at);

  return (
    <Link href={`/admin/prospects/${prospect.id}`} style={{ textDecoration: 'none' }}>
      <motion.div
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
        style={{ background:'#fff', border:`1px solid ${BORDER}`, borderRadius:14, padding:'12px 14px', boxShadow:'0 2px 12px rgba(0,0,0,.06)', cursor:'pointer' }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow='0 4px 16px rgba(0,0,0,.10)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow='0 2px 12px rgba(0,0,0,.06)'; }}
      >
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:accentBg, border:`1.5px solid ${accent}30`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:accent, flexShrink:0 }}>
            {initials(prospect)}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ fontSize:13, fontWeight:700, color:N, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{name}</p>
            {prospect.job_title && (
              <p style={{ fontSize:10, color:G3, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{prospect.job_title}</p>
            )}
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'3px 8px', borderRadius:8, background:sc.bg, flexShrink:0 }}>
            <span style={{ fontSize:14, fontWeight:800, color:sc.text, lineHeight:1 }}>{prospect.score ?? '—'}</span>
            <span style={{ fontSize:8, fontWeight:700, color:sc.text, letterSpacing:'.03em' }}>{sc.label.toUpperCase()}</span>
          </div>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
          {prospect.email && (
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <Mail size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize:11, color:G3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{prospect.email}</span>
            </div>
          )}
          {prospect.phone && (
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <Phone size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize:11, color:G3 }}>{prospect.phone}</span>
            </div>
          )}
          {moveIn && (
            <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:2 }}>
              <Calendar size={11} color={T} strokeWidth={1.75} />
              <span style={{ fontSize:11, color:T, fontWeight:600 }}>Mudanza: {moveIn}</span>
            </div>
          )}
          {prospect.employer && (
            <div style={{ display:'flex', alignItems:'center', gap:5 }}>
              <Building2 size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize:11, color:G3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{prospect.employer}</span>
            </div>
          )}
          {applied && (
            <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:4, paddingTop:6, borderTop:`1px solid ${BORDER}` }}>
              <Clock size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize:10.5, color:G3 }}>Aplicó: {applied}</span>
            </div>
          )}
        </div>
      </motion.div>
    </Link>
  );
}

function PipelineColumn({ status, label, accent, accentBg }: ColDef) {
  const { data, isLoading, isError, error, refetch } = useProspects(status);
  const count = data?.length ?? 0;

  return (
    <div className="pipeline-col" style={{ display:'flex', flexDirection:'column', gap:0 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 2px 10px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:7 }}>
          <div style={{ width:8, height:8, borderRadius:'50%', background:accent }} />
          <span style={{ fontSize:12, fontWeight:700, color:N }}>{label}</span>
        </div>
        <span style={{ fontSize:11, fontWeight:700, color:accent, background:accentBg, borderRadius:999, padding:'1px 8px' }}>{count}</span>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {isLoading && <ListSkeleton rows={2} />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isLoading && !isError && count === 0 && (
          <div style={{ border:`1px dashed ${BORDER}`, borderRadius:12, padding:'12px 8px', textAlign:'center' }}>
            <UserCircle size={16} color={G3} style={{ margin:'0 auto 3px' }} />
            <p style={{ fontSize:10, color:G3, margin:0 }}>Sin prospectos</p>
          </div>
        )}
        {!isLoading && !isError && (
          <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
            {data?.map(p => (
              <motion.div key={p.id} variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } } }}>
                <ProspectCard prospect={p} accent={accent} accentBg={accentBg} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}

// ── Deleted prospect row ─────────────────────────────────────────────────────
function DeletedRow({ prospect }: { prospect: Prospect }) {
  const name    = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Sin nombre';
  const restore = useRestoreProspect();
  const [done, setDone] = useState(false);

  if (done) return null;

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, background:'#fff', borderRadius:12, border:`1px solid ${BORDER}`, padding:'10px 14px', boxShadow:'0 1px 6px rgba(0,0,0,.04)' }}>
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ fontSize:13, fontWeight:600, color:N, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{name}</p>
        {prospect.email && <p style={{ fontSize:11, color:G3, margin:'1px 0 0' }}>{prospect.email}</p>}
      </div>
      <button
        disabled={restore.isPending}
        onClick={() => restore.mutate(prospect.id, { onSuccess: () => setDone(true) })}
        style={{ display:'flex', alignItems:'center', gap:5, height:30, padding:'0 12px', borderRadius:8, border:'none', background:'rgba(61,170,110,.1)', color:G, fontSize:12, fontWeight:600, cursor:'pointer', flexShrink:0 }}
      >
        {restore.isPending ? <Loader2 size={12} strokeWidth={2} className="animate-spin" /> : <RotateCcw size={12} strokeWidth={2} />}
        Restaurar
      </button>
    </div>
  );
}

// ── Deleted section ──────────────────────────────────────────────────────────
function DeletedSection() {
  const { data, isLoading, isError, error, refetch } = useProspects(undefined, true);
  const count = data?.length ?? 0;

  return (
    <div style={{ marginTop:32 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
        <Trash2 size={16} strokeWidth={1.75} color={RED} />
        <h2 style={{ fontSize:15, fontWeight:700, color:N, margin:0 }}>Eliminados</h2>
        <span style={{ fontSize:11, fontWeight:700, color:RED, background:REDBG, borderRadius:999, padding:'1px 8px' }}>{count}</span>
      </div>
      {isLoading && <ListSkeleton rows={2} />}
      {isError   && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && count === 0 && (
        <p style={{ fontSize:13, color:G3, margin:0 }}>No hay prospectos eliminados.</p>
      )}
      {!isLoading && !isError && (data ?? []).length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:8, maxWidth:480 }}>
          {data!.map(p => <DeletedRow key={p.id} prospect={p} />)}
        </div>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function ProspectsPage() {
  const [showDeleted, setShowDeleted] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [purgeResult, setPurgeResult] = useState<string | null>(null);
  const purge = usePurgeTestData();

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:22, gap:12, flexWrap:'wrap' }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, color:N, margin:0, letterSpacing:'-.5px', lineHeight:1.15 }}>Pipeline de Prospectos</h1>
          <p style={{ fontSize:13, color:G3, margin:'4px 0 0' }}>Estado de cada aplicante desde primer contacto hasta aprobación</p>
        </div>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          <button
            onClick={() => setShowDeleted(v => !v)}
            style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:`1.5px solid ${showDeleted ? RED+'44' : BORDER}`, background: showDeleted ? REDBG : '#fff', fontSize:12.5, fontWeight:600, color: showDeleted ? RED : G3, cursor:'pointer', transition:'all .15s' }}
          >
            <Trash2 size={13} strokeWidth={2} />
            {showDeleted ? 'Ocultar eliminados' : 'Ver eliminados'}
          </button>
          <button
            onClick={() => { setConfirmPurge(true); setPurgeResult(null); }}
            style={{ display:'flex', alignItems:'center', gap:6, height:34, padding:'0 14px', borderRadius:10, border:`1.5px solid ${RED}44`, background:REDBG, fontSize:12.5, fontWeight:600, color:RED, cursor:'pointer', transition:'all .15s' }}
          >
            <AlertTriangle size={13} strokeWidth={2} />
            Borrar datos de prueba
          </button>
        </div>
      </div>

      {/* Confirmación de purga */}
      {confirmPurge && (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap', background:REDBG, border:`1.5px solid ${RED}44`, borderRadius:12, padding:'14px 16px', marginBottom:18 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <AlertTriangle size={18} strokeWidth={2} color={RED} />
            <div>
              <p style={{ fontSize:13.5, fontWeight:700, color:N, margin:0 }}>¿Borrar todos los prospectos de prueba?</p>
              <p style={{ fontSize:12, color:G3, margin:'2px 0 0' }}>
                {purgeResult ?? 'Elimina definitivamente los registros del email/teléfono de prueba y sus visitas. No se puede deshacer.'}
              </p>
            </div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button
              disabled={purge.isPending}
              onClick={() => setConfirmPurge(false)}
              style={{ height:32, padding:'0 14px', borderRadius:9, border:`1px solid ${BORDER}`, background:'#fff', fontSize:12.5, fontWeight:600, color:G3, cursor:'pointer' }}
            >
              Cancelar
            </button>
            <button
              disabled={purge.isPending}
              onClick={() => purge.mutate(undefined, {
                onSuccess: (r) => setPurgeResult(`✓ ${r.deleted} registros de prueba eliminados.`),
                onError:   () => setPurgeResult('No se pudo borrar. Intenta de nuevo.'),
              })}
              style={{ display:'flex', alignItems:'center', gap:6, height:32, padding:'0 16px', borderRadius:9, border:'none', background:RED, fontSize:12.5, fontWeight:700, color:'#fff', cursor:'pointer' }}
            >
              {purge.isPending ? <Loader2 size={13} strokeWidth={2} className="animate-spin" /> : <Trash2 size={13} strokeWidth={2} />}
              Borrar definitivo
            </button>
          </div>
        </div>
      )}

      {/* Kanban */}
      <div className="pipeline-kanban" style={{ display:'flex', gap:14, paddingBottom:20, alignItems:'flex-start' }}>
        {COLUMNS.map(col => (
          <PipelineColumn key={col.status} {...col} />
        ))}
      </div>

      {/* Deleted section */}
      {showDeleted && <DeletedSection />}
    </div>
  );
}
