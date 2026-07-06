'use client';

import Link from 'next/link';
import { Mail, Phone, Calendar, Building2, UserCircle } from 'lucide-react';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { useProspects } from '@/features/prospects/hooks';
import type { Prospect, ProspectStatus } from '@/types/domain';

// ── Tokens ──────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';   // LoLô navy
const T      = '#0071E3';   // LoLô teal
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const RED    = '#D94F3D';
const REDBG  = 'rgba(217,79,61,.10)';
const G3     = '#8FA0B0';   // LoLô gray
const BORDER = 'rgba(0,0,0,.09)';

type ColDef = { status: ProspectStatus; label: string; accent: string; accentBg: string };

const COLUMNS: ColDef[] = [
  { status: 'NEW',               label: 'Nuevos',          accent: N,   accentBg: 'rgba(0,0,0,.08)' },
  { status: 'APPROVED_FOR_VISIT',label: 'Visita aprobada', accent: OR,  accentBg: ORBG        },
  { status: 'VISITED',           label: 'Visitó',          accent: '#9B6DCA', accentBg: 'rgba(155,109,202,.10)' },
  { status: 'APPROVED',          label: 'Aprobados',       accent: G,   accentBg: GBG         },
  { status: 'REJECTED',          label: 'Rechazados',      accent: RED, accentBg: REDBG       },
];

function scoreColor(s: number) {
  if (s >= 70) return { text: G,   bg: GBG,   label: 'Alto'   };
  if (s >= 50) return { text: OR,  bg: ORBG,  label: 'Medio'  };
  return             { text: RED,  bg: REDBG, label: 'Bajo'   };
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

function ProspectCard({ prospect, accent, accentBg }: { prospect: Prospect; accent: string; accentBg: string }) {
  const name   = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || 'Sin nombre';
  const sc     = scoreColor(prospect.score ?? 0);
  const moveIn = fmtMoveIn(prospect.desired_move_in);

  return (
    <Link href={`/admin/prospects/${prospect.id}`} style={{ textDecoration: 'none' }}>
      <div style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 14,
        padding: '12px 14px',
        boxShadow: '0 2px 12px rgba(0,0,0,.06)',
        transition: 'transform .12s, box-shadow .12s',
        cursor: 'pointer',
      }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement;
          el.style.transform   = 'translateY(-1px)';
          el.style.boxShadow   = '0 4px 16px rgba(0,0,0,.10)';
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement;
          el.style.transform   = 'none';
          el.style.boxShadow   = '0 1px 4px rgba(0,0,0,.04)';
        }}
      >
        {/* Row 1: avatar + name + score */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: accentBg, border: `1.5px solid ${accent}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: accent, flexShrink: 0,
          }}>
            {initials(prospect)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontSize: 13, fontWeight: 700, color: N, margin: 0,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{name}</p>
            {prospect.job_title && (
              <p style={{ fontSize: 10, color: G3, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {prospect.job_title}
              </p>
            )}
          </div>
          {/* Score pill */}
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            padding: '3px 8px', borderRadius: 8,
            background: sc.bg, flexShrink: 0,
          }}>
            <span style={{ fontSize: 14, fontWeight: 800, color: sc.text, lineHeight: 1 }}>
              {prospect.score ?? '—'}
            </span>
            <span style={{ fontSize: 8, fontWeight: 700, color: sc.text, letterSpacing: '.03em' }}>
              {sc.label.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Row 2: contact + move-in */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {prospect.email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Mail size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize: 11, color: G3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {prospect.email}
              </span>
            </div>
          )}
          {prospect.phone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Phone size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize: 11, color: G3 }}>{prospect.phone}</span>
            </div>
          )}
          {moveIn && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <Calendar size={11} color={T} strokeWidth={1.75} />
              <span style={{ fontSize: 11, color: T, fontWeight: 600 }}>Mudanza: {moveIn}</span>
            </div>
          )}
          {prospect.employer && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={11} color={G3} strokeWidth={1.75} />
              <span style={{ fontSize: 11, color: G3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {prospect.employer}
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

function PipelineColumn({ status, label, accent, accentBg }: ColDef) {
  const { data, isLoading, isError, error, refetch } = useProspects(status);
  const count = data?.length ?? 0;

  return (
    <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* Column header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 2px 10px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: accent }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: N }}>
            {label}
          </span>
        </div>
        <span style={{
          fontSize: 11, fontWeight: 700, color: accent,
          background: accentBg, borderRadius: 999, padding: '1px 8px',
        }}>
          {count}
        </span>
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {isLoading && <ListSkeleton rows={2} />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isLoading && !isError && count === 0 && (
          <div style={{
            border: `1.5px dashed ${BORDER}`, borderRadius: 14,
            padding: '20px 12px', textAlign: 'center',
          }}>
            <UserCircle size={22} color={G3} style={{ margin: '0 auto 6px' }} />
            <p style={{ fontSize: 11, color: G3, margin: 0 }}>Sin prospectos</p>
          </div>
        )}
        {!isLoading && !isError && data?.map(p => (
          <ProspectCard key={p.id} prospect={p} accent={accent} accentBg={accentBg} />
        ))}
      </div>
    </div>
  );
}

export default function ProspectsPage() {
  return (
    <div style={{  }}>
      {/* Header */}
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.5px', lineHeight: 1.15 }}>
          Pipeline de Prospectos
        </h1>
        <p style={{ fontSize: 13, color: G3, margin: '4px 0 0' }}>
          Estado de cada aplicante desde primer contacto hasta aprobación
        </p>
      </div>

      {/* Kanban */}
      <div style={{
        display: 'flex', gap: 14,
        overflowX: 'auto', paddingBottom: 20,
        alignItems: 'flex-start',
      }}>
        {COLUMNS.map(col => (
          <PipelineColumn key={col.status} {...col} />
        ))}
      </div>
    </div>
  );
}
