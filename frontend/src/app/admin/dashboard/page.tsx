'use client';

import Link from 'next/link';
import { useResidents } from '@/features/residents/hooks';
import { useContracts } from '@/features/contracts/hooks';
import { useObligations, usePayments, useExpenses } from '@/features/finance-ops/hooks';
import { useTickets } from '@/features/operations/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatMoney } from '@/lib/utils';

// ─── Design tokens — idénticos al demo HTML ───────────────────
const N = '#1D1D1F';
const T = '#0071E3';
const TBG = 'rgba(0,0,0,.1)';
const TE = '#E07A5F';
const TEBG = 'rgba(224,122,95,.1)';
const G = '#3DAA6E';
const GBG = 'rgba(61,170,110,.1)';
const R = '#D94F3D';
const RBG = 'rgba(217,79,61,.08)';
const G3 = '#5F7488';
const G4 = '#B8C5D0';
const BORDER = 'rgba(0,0,0,.10)';

const card: React.CSSProperties = {
  background: '#fff',
  border: `1px solid ${BORDER}`,
  borderRadius: 14,
  boxShadow: '0 2px 8px rgba(0,0,0,.06)',
  overflow: 'hidden',
};

const OPEN = new Set(['NEW','IN_REVIEW','ASSIGNED','IN_PROGRESS']);

// ─── KPI Card ─────────────────────────────────────────────────
function Kpi({ label, value, sub, color, href }: {
  label: string; value: string | number; sub: string; color?: string; href: string;
}) {
  return (
    <Link href={href} style={{ display: 'block' }}>
      <div style={{ ...card, padding: '14px 16px', cursor: 'pointer', transition: 'box-shadow .15s' }}
        onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,.08)')}
        onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,.06)')}
      >
        <p style={{ fontSize: 11, fontWeight: 600, color: G3, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 4 }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: color ?? N, letterSpacing: '-.5px', lineHeight: 1.1 }}>{value}</p>
        <p style={{ fontSize: 11, color: G3, marginTop: 3 }}>{sub}</p>
      </div>
    </Link>
  );
}

// ─── Alert banner ─────────────────────────────────────────────
function Alert({ bg, border, iconColor, icon, title, sub, href }: {
  bg: string; border: string; iconColor: string;
  icon: React.ReactNode; title: string; sub: string; href: string;
}) {
  return (
    <Link href={href} style={{ display: 'block' }}>
      <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: iconColor + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: N }}>{title}</p>
          <p style={{ fontSize: 11, color: G3 }}>{sub}</p>
        </div>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={G4} strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
      </div>
    </Link>
  );
}

// ─── Panel (contratos / pagos / tickets) ──────────────────────
function Panel({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 15px', borderBottom: `1px solid rgba(0,0,0,.06)` }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: N }}>{title}</span>
        <Link href={href} style={{ fontSize: 11, fontWeight: 500, color: T }}>Ver todo →</Link>
      </div>
      {children}
    </div>
  );
}

function PRow({ dot, dotColor, primary, secondary, trailing, trailingColor, href }: {
  dot?: boolean; dotColor?: string; primary: string; secondary?: string;
  trailing?: string; trailingColor?: string; href: string;
}) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 15px', borderBottom: `.5px solid rgba(0,0,0,.04)`, textDecoration: 'none' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8F6F2'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
    >
      {dot && <span style={{ width: 5, height: 5, borderRadius: '50%', background: dotColor ?? T, flexShrink: 0 }} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, fontWeight: 500, color: N, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{primary}</p>
        {secondary && <p style={{ fontSize: 10.5, color: G3 }}>{secondary}</p>}
      </div>
      {trailing && <span style={{ fontSize: 11, fontWeight: 600, color: trailingColor ?? G3, flexShrink: 0 }}>{trailing}</span>}
    </Link>
  );
}

function PEmpty({ msg, color }: { msg: string; color?: string }) {
  return (
    <div style={{ padding: '12px 15px', fontSize: 12, fontWeight: 500, color: color ?? T }}>{msg}</div>
  );
}

// ─── Page ─────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data: residents } = useResidents('ACTIVE');
  const { data: contracts } = useContracts({ status: 'ACTIVE' });
  const { data: obligations } = useObligations(undefined, 'OVERDUE');
  const { data: tickets } = useTickets();
  const { data: properties } = useProperties();
  const { data: payments } = usePayments();
  const { data: expenses } = useExpenses();

  const now   = Date.now();
  const in30  = now + 30 * 86400000;
  const thisMonth = new Date().toISOString().slice(0, 7); // "2026-07"
  const monthLabel = new Date().toLocaleString('es-MX', { month: 'short' }).replace('.', '').toUpperCase(); // "JUL"

  const totalRooms    = (properties ?? []).reduce((s, p) => s + ((p as any).room_count ?? 0), 0);
  const occupiedRooms = (properties ?? []).reduce((s, p) => s + ((p as any).occupied_count ?? 0), 0);
  const occupancyPct  = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const mrr           = (contracts ?? []).reduce((s, c) => s + Number(c.monthly_rent ?? 0), 0);
  const overdueCount  = obligations?.length ?? 0;
  const openTickets   = (tickets ?? []).filter(t => OPEN.has(t.status));
  const prop          = (properties ?? [])[0] as any;

  const totalCollected    = (payments ?? []).reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const incomeThisMonth   = (payments ?? []).filter(p => p.payment_date?.startsWith(thisMonth)).reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const expensesThisMonth = (expenses ?? []).filter(e => e.expense_date?.startsWith(thisMonth)).reduce((s, e) => s + Number(e.amount ?? 0), 0);
  const netoThisMonth     = incomeThisMonth - expensesThisMonth;

  const expiring = (contracts ?? [])
    .filter(c => { const d = new Date(c.end_date).getTime(); return d >= now && d <= in30; })
    .sort((a, b) => new Date(a.end_date).getTime() - new Date(b.end_date).getTime())
    .slice(0, 6);

  const overduePays = (obligations ?? []).slice(0, 6);

  const today = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div style={{ maxWidth: 1500, margin: '0 auto' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <p style={{ fontSize: 24, fontWeight: 700, color: N, letterSpacing: '-.5px', margin: 0, lineHeight: 1.15 }}>Dashboard</p>
          <p style={{ fontSize: 12, color: G3, textTransform: 'capitalize', marginTop: 1 }}>{today} · USD</p>
        </div>
        <Link href="/admin/properties"
          style={{ display: 'flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', borderRadius: 9, background: T, color: '#fff', fontSize: 12.5, fontWeight: 600, textDecoration: 'none', border: 'none' }}>
          + Agregar propiedad
        </Link>
      </div>

      {/* ── Mi Portafolio ── */}
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: G3, marginBottom: 10 }}>Mi Portafolio</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14, marginBottom: 20 }}>

        {/* Property card */}
        {prop && (
          <div style={{ ...card, cursor: 'pointer', transition: 'box-shadow .15s, transform .1s' }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,.10)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,.06)'; e.currentTarget.style.transform = ''; }}>

            {/* Photo */}
            <div style={{ position: 'relative', height: 180, overflow: 'hidden' }}>
              {prop.photo_url
                ? <img src={prop.photo_url} alt={prop.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg,#2d4a6a 0%,#3d7a6d 50%,#c4846a 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="1.5" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                  </div>
              }
              {/* Badges */}
              <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
                <span style={{ background: 'rgba(255,255,255,.92)', color: G, fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 999 }}>
                  ● Ocupado {occupancyPct}%
                </span>
              </div>
              {overdueCount > 0 && (
                <div style={{ position: 'absolute', top: 10, right: 10 }}>
                  <span style={{ background: R, color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 999 }}>
                    {overdueCount} pagos vencidos
                  </span>
                </div>
              )}
              {/* Gradient overlay */}
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 64, background: 'linear-gradient(transparent,rgba(0,0,0,.75))', pointerEvents: 'none' }} />
              <p style={{ position: 'absolute', bottom: 10, left: 14, fontSize: 14, fontWeight: 700, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,.4)', pointerEvents: 'none' }}>{prop.name}</p>
              <p style={{ position: 'absolute', bottom: 3, right: 14, fontSize: 11, color: 'rgba(255,255,255,.8)', pointerEvents: 'none' }}>{prop.city}, {prop.state}</p>
            </div>

            {/* Metrics grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', borderTop: `.5px solid ${BORDER}` }}>
              {[
                { val: occupiedRooms, sub: `${totalRooms} hab. →`, color: N, href: `/admin/properties/${prop.id}` },
                { val: formatMoney(mrr), sub: 'MRR / mes →', color: G, href: '/admin/finance/payments' },
                { val: openTickets.length, sub: 'tickets →', color: openTickets.length > 0 ? TE : G, href: '/admin/operations/tickets' },
                { val: overdueCount, sub: overdueCount > 0 ? 'vencidos →' : 'al día ✓', color: overdueCount > 0 ? R : G, href: '/admin/finance/obligations' },
              ].map((m, i) => (
                <Link key={i} href={m.href}
                  style={{ padding: '14px 10px', textAlign: 'center', borderRight: i < 3 ? `.5px solid ${BORDER}` : 'none', textDecoration: 'none', transition: 'background .12s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F8F6F2'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}
                >
                  <p style={{ fontSize: 17, fontWeight: 700, color: m.color }}>{m.val}</p>
                  <p style={{ fontSize: 9.5, color: G3, marginTop: 2 }}>{m.sub}</p>
                </Link>
              ))}
            </div>

            {/* Footer */}
            <div style={{ padding: '10px 14px', background: 'rgba(0,0,0,.02)', borderTop: `.5px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 11, color: G3 }}>MRR mensual: <strong style={{ color: N }}>{formatMoney(mrr)}</strong></span>
              <div style={{ display: 'flex', gap: 6 }}>
                <Link href="/admin/finance/resumen"
                  style={{ fontSize: 11.5, fontWeight: 600, color: '#fff', background: T, border: 'none', cursor: 'pointer', padding: '5px 12px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                  Reporte financiero
                </Link>
                <Link href={`/admin/properties/${prop.id}`}
                  style={{ fontSize: 11.5, fontWeight: 600, color: T, border: `1px solid rgba(0,0,0,.3)`, background: '#fff', padding: '5px 12px', borderRadius: 8, textDecoration: 'none' }}>
                  Ver propiedad →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Add property card */}
        <div style={{ ...card, minHeight: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', border: `2px dashed rgba(0,0,0,.3)`, background: 'transparent', boxShadow: 'none', transition: 'border-color .15s, background .15s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.04)'; e.currentTarget.style.borderColor = 'rgba(0,0,0,.5)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(0,0,0,.3)'; }}>
          <div style={{ width: 44, height: 44, background: TBG, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T} strokeWidth="1.75" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: T }}>Agregar propiedad</p>
          <p style={{ fontSize: 11, color: G3, textAlign: 'center', padding: '0 24px' }}>Expande tu portafolio agregando más propiedades al sistema</p>
        </div>
      </div>

      {/* ── Alertas ── */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <Alert bg={TBG} border="rgba(0,0,0,.2)" iconColor={T} href="/admin/properties"
          title={`${occupancyPct}% ocupado`} sub={`${occupiedRooms}/${totalRooms} habitaciones activas`}
          icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={T} strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>}
        />
        <Alert bg={overdueCount > 0 ? RBG : GBG} border={overdueCount > 0 ? 'rgba(217,79,61,.18)' : 'rgba(61,170,110,.2)'} iconColor={overdueCount > 0 ? R : G} href="/admin/finance/obligations"
          title={overdueCount > 0 ? `${overdueCount} pagos vencidos` : '0 pagos vencidos'}
          sub={overdueCount > 0 ? 'Click para ver →' : 'Todos los pagos al día ✓'}
          icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={overdueCount > 0 ? R : G} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>}
        />
        <Alert bg={TEBG} border="rgba(224,122,95,.18)" iconColor={TE} href="/admin/operations/tickets"
          title={`${openTickets.length} tickets abiertos`} sub="Click para ver →"
          icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={TE} strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
        />
      </div>

      {/* ── Resumen consolidado ── */}
      <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: G3, marginBottom: 10 }}>Resumen consolidado</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10, marginBottom: 14 }}>
        <Kpi label="Residentes"   value={residents?.length ?? 0}  sub="activos · click para ver →"                         href="/admin/residents" />
        <Kpi label="Ocupación"    value={`${occupancyPct}%`}       sub={`${occupiedRooms}/${totalRooms} hab. →`}  color={G} href="/admin/properties" />
        <Kpi label="MRR"          value={formatMoney(mrr)}          sub="mensual · ver pagos →"                    color={G} href="/admin/finance/payments" />
        <Kpi label={`Gastos ${monthLabel}`}   value={expensesThisMonth > 0 ? formatMoney(expensesThisMonth) : '—'}  sub="este mes · ver gastos →"   color={TE} href="/admin/finance/expenses" />
        <Kpi label={`Neto ${monthLabel}`}     value={formatMoney(netoThisMonth)}                                           sub="ingresos − gastos →"       color={netoThisMonth >= 0 ? G : R} href="/admin/finance/resumen" />
        <Kpi label="Total cobrado"            value={formatMoney(totalCollected)}                                          sub="histórico · ver todo →"     href="/admin/finance/payments" />
      </div>

      {/* ── Paneles ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>

        <Panel title="Contratos por vencer" href="/admin/contracts">
          {expiring.length === 0
            ? <PEmpty msg="✓ Sin contratos por vencer este mes" />
            : expiring.map(c => (
                <PRow key={c.id}
                  dot dotColor={TE}
                  primary={(c as any).resident_name ?? 'Residente'}
                  secondary={(c as any).room_name ?? (c as any).property_name ?? '—'}
                  trailing={c.end_date}
                  trailingColor={TE}
                  href={`/admin/residents`}
                />
              ))
          }
        </Panel>

        <Panel title="Pagos vencidos" href="/admin/finance/obligations">
          {overduePays.length === 0
            ? <PEmpty msg="✓ Todos los pagos al día" />
            : overduePays.map(o => (
                <PRow key={o.id}
                  dot dotColor={R}
                  primary={(o as any).resident_name ?? 'Residente'}
                  secondary={(o as any).room_name ?? 'click para ver pagos'}
                  trailing={formatMoney(o.amount_due)}
                  trailingColor={R}
                  href="/admin/finance/obligations"
                />
              ))
          }
        </Panel>

        <Panel title="Tickets abiertos" href="/admin/operations/tickets">
          {openTickets.length === 0
            ? <PEmpty msg="✓ Sin tickets abiertos" />
            : openTickets.slice(0, 6).map(t => (
                <PRow key={t.id}
                  dot dotColor={t.priority === 'HIGH' ? R : TE}
                  primary={(t as any).title ?? 'Ticket'}
                  secondary={`Hab. ${(t as any).room_name ?? '—'} · click para ver`}
                  trailing={t.priority === 'HIGH' ? 'Alta' : t.priority === 'MEDIUM' ? 'Media' : 'Baja'}
                  trailingColor={t.priority === 'HIGH' ? R : TE}
                  href="/admin/operations/tickets"
                />
              ))
          }
        </Panel>
      </div>
    </div>
  );
}
