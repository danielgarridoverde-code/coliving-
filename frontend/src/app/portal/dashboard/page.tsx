'use client';

import React from 'react';
import Link from 'next/link';
import {
  ChevronRight, AlertTriangle, Users2, UtensilsCrossed, WashingMachine,
  Star, CheckCircle, Clock, PenLine, RefreshCw, PiggyBank, Ticket,
  DollarSign, CreditCard, LayoutGrid, User, ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { formatMoney, formatDate } from '@/lib/utils';
import { useOwnProfile, useResidentVisits } from '@/features/residents/hooks';
import { useMyDeposit } from '@/features/finance-ops/hooks';
import { useWarnings, useStrikeCount } from '@/features/compliance/hooks';
import { useRespondToRenewal, useSignContract } from '@/features/contracts/hooks';
import { useResourceBookings } from '@/features/shared-resources/hooks';
import { KITCHEN_BLOCKS, LAUNDRY_BLOCKS } from '@/features/shared-resources/api';
import type { RenewalProcess, Contract } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

// ── Design tokens ─────────────────────────────────────────────────────────────

const T = {
  navy:       '#1D1D1F',
  navyLight:  '#1D1D1F',
  text2:      '#5A6A7A',
  text3:      '#8FA0B0',
  teal:       '#0071E3',
  tealBg:     '#EBF3FF',
  green:      '#3DAA6E',
  greenBg:    '#E6F7EE',
  red:        '#FF3B30',
  redBg:      '#FDECEA',
  terra:      '#E07A5F',
  terraBg:    '#FDF0EC',
  cardBorder: 'rgba(0,0,0,0.07)',
  cardShadow: '0px 2px 8px rgba(0,0,0,0.07), 0px 0px 1px rgba(0,0,0,0.05)',
};

type TFn = (key: string, params?: Record<string, string | number>) => string;

function timeGreeting(t: TFn) {
  const h = new Date().getHours();
  if (h < 12) return t('portal.dashboard.greetingMorning');
  if (h < 18) return t('portal.dashboard.greetingAfternoon');
  return t('portal.dashboard.greetingEvening');
}

function daysUntil(dateStr: string): number {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr); d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - today.getTime()) / 86400000);
}

function initials(first?: string | null, last?: string | null): string {
  return `${(first?.[0] ?? '').toUpperCase()}${(last?.[0] ?? '').toUpperCase()}`;
}

function monthsFromDate(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const start = new Date(dateStr);
  const now = new Date();
  return Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()));
}

const OPEN_TICKET_STATUSES = new Set(['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS']);
const PENDING_STATUSES = new Set(['PENDING', 'PARTIAL', 'OVERDUE']);

// ── Skeleton ─────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div>
      <div style={{ background: '#1D1D1F', height: '320px', padding: '24px 20px' }}>
        <div className="animate-shimmer rounded-full" style={{ height: '14px', width: '100px', opacity: 0.2, marginBottom: '8px' }} />
        <div className="animate-shimmer rounded-xl" style={{ height: '34px', width: '180px', opacity: 0.25 }} />
        <div className="animate-shimmer rounded-lg" style={{ height: '12px', width: '140px', opacity: 0.2, marginTop: '8px' }} />
      </div>
      <div style={{ background: 'white', borderRadius: '24px 24px 0 0', marginTop: '-40px', padding: '24px 20px' }}>
        <div className="animate-shimmer rounded-lg" style={{ height: '12px', width: '80px', marginBottom: '8px' }} />
        <div className="animate-shimmer rounded-xl" style={{ height: '40px', width: '150px', marginBottom: '6px' }} />
        <div className="animate-shimmer rounded-xl" style={{ height: '44px', marginTop: '16px' }} />
        <div className="animate-shimmer rounded-xl" style={{ height: '44px', marginTop: '10px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '24px' }}>
          <div className="animate-shimmer rounded-[18px]" style={{ height: '100px' }} />
          <div className="animate-shimmer rounded-[18px]" style={{ height: '100px' }} />
        </div>
      </div>
    </div>
  );
}

// ── Renewal Banner ────────────────────────────────────────────────────────────

function RenewalBanner({ renewal, contract, onResponded }: {
  renewal: RenewalProcess; contract?: Contract; onResponded: () => void;
}) {
  const { t } = useI18n();
  const respond = useRespondToRenewal(renewal.contract_id);
  if (renewal.stage === 'CLOSED' || renewal.stage === 'APPROVED') return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        background: T.terraBg,
        border: `1px solid rgba(224,122,95,0.25)`,
        borderRadius: '16px',
        padding: '14px 16px',
        marginBottom: '16px',
        boxShadow: T.cardShadow,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{
          flexShrink: 0,
          width: '36px', height: '36px',
          background: 'rgba(224,122,95,0.15)',
          border: '1px solid rgba(224,122,95,0.3)',
          borderRadius: '10px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <RefreshCw size={16} color={T.terra} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '15px', fontWeight: 600, color: T.navy }}>
            {renewal.resident_response ? t('portal.dashboard.responseSent') : t('portal.dashboard.contractExpiring')}
          </p>
          {contract && (
            <p style={{ fontSize: '13px', color: T.text2, marginTop: '2px' }}>
              {t('portal.dashboard.renewalActiveUntil', { date: formatDate(contract.end_date) })}
              {renewal.resident_response && ` ${t('portal.dashboard.yourResponse')} ${renewal.resident_response === 'RENEW' ? t('portal.dashboard.renew') : t('portal.dashboard.notRenew')}.`}
            </p>
          )}
          {!renewal.resident_response && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button
                disabled={respond.isPending}
                onClick={() => respond.mutate('RENEW', { onSuccess: onResponded })}
                style={{
                  background: T.terra, color: 'white',
                  border: 'none', borderRadius: '10px',
                  padding: '7px 18px', fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {respond.isPending ? '…' : t('portal.dashboard.renew')}
              </button>
              <button
                disabled={respond.isPending}
                onClick={() => respond.mutate('NOT_RENEW', { onSuccess: onResponded })}
                style={{
                  background: 'transparent', color: T.terra,
                  border: `1px solid rgba(224,122,95,0.4)`,
                  borderRadius: '10px',
                  padding: '7px 18px', fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('portal.dashboard.notRenew')}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ── Sign Contract Banner ───────────────────────────────────────────────────────

function SignContractBanner({ contract, signerName, onSigned }: {
  contract: Contract; signerName: string; onSigned: () => void;
}) {
  const { t } = useI18n();
  const sign = useSignContract(contract.id);
  const [signed, setSigned] = React.useState(false);
  if (signed) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        background: T.tealBg,
        border: `1px solid rgba(0,113,227,0.25)`,
        borderRadius: '16px',
        padding: '14px 16px',
        marginBottom: '16px',
        boxShadow: T.cardShadow,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{
          flexShrink: 0,
          width: '36px', height: '36px',
          background: 'rgba(0,113,227,0.15)',
          border: '1px solid rgba(0,113,227,0.3)',
          borderRadius: '10px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <PenLine size={16} color={T.teal} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '15px', fontWeight: 600, color: T.navy }}>
            {t('portal.dashboard.signContractTitle')}
          </p>
          <p style={{ fontSize: '13px', color: T.text2, marginTop: '2px' }}>
            {t('portal.dashboard.signContractReady')}{' '}
            {t('portal.dashboard.signContractValidity')} {formatDate(contract.start_date)} – {formatDate(contract.end_date)}.
          </p>
          <button
            disabled={sign.isPending}
            onClick={() => sign.mutate(signerName, { onSuccess: () => { setSigned(true); onSigned(); } })}
            style={{
              background: sign.isPending ? T.text3 : T.teal,
              color: 'white', border: 'none',
              borderRadius: '10px',
              padding: '7px 18px',
              fontSize: '13px', fontWeight: 600,
              marginTop: '12px', cursor: 'pointer',
            }}
          >
            {sign.isPending ? t('portal.dashboard.signing') : t('portal.dashboard.signContract')}
          </button>
          {sign.isError && (
            <p style={{ fontSize: '12px', color: T.red, marginTop: '6px' }}>{t('portal.dashboard.signContractError')}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ── Month Chip ────────────────────────────────────────────────────────────────

type Obligation = { id: string; due_date: string; status: string; amount_due: string | number };

function MonthChip({ ob }: { ob: Obligation }) {
  const month = new Date(ob.due_date).toLocaleString('es-ES', { month: 'short' });
  const isPaid = ob.status === 'PAID';
  const isOverdue = ob.status === 'OVERDUE';
  const isPartial = ob.status === 'PARTIAL';

  const bg    = isPaid ? T.greenBg : isOverdue ? T.redBg : isPartial ? T.terraBg : 'rgba(0,0,0,0.04)';
  const color = isPaid ? T.green   : isOverdue ? T.red   : isPartial ? T.terra   : T.text2;

  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      background: bg, borderRadius: '20px', padding: '5px 10px 5px 8px',
    }}>
      {isPaid   && <CheckCircle  size={12} color={T.green} strokeWidth={2.5} />}
      {isOverdue && <AlertTriangle size={11} color={T.red} strokeWidth={2.5} />}
      {isPartial && <Clock size={11} color={T.terra} strokeWidth={2.5} />}
      {!isPaid && !isOverdue && !isPartial && <Clock size={11} color={T.text3} strokeWidth={2.5} />}
      <span style={{ fontSize: '12px', fontWeight: 600, color, textTransform: 'capitalize' }}>
        {month}
      </span>
    </div>
  );
}

// ── Area Card ─────────────────────────────────────────────────────────────────

function AreaCard({ icon, iconBg, label }: { icon: React.ReactNode; iconBg: string; label: string }) {
  return (
    <motion.div
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      style={{
        background: 'white',
        border: `1px solid ${T.cardBorder}`,
        borderRadius: '16px',
        padding: '14px',
        boxShadow: T.cardShadow,
        display: 'flex', alignItems: 'center', gap: '12px',
      }}
    >
      <div style={{
        width: '40px', height: '40px', flexShrink: 0,
        background: iconBg,
        borderRadius: '11px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '15px', fontWeight: 600, color: T.navy, margin: 0 }}>{label}</p>
        <p style={{ fontSize: '12px', color: T.text3, marginTop: '1px' }}>Reservar</p>
      </div>
    </motion.div>
  );
}

// ── Quick Action Pill ─────────────────────────────────────────────────────────

// ── Próximos turnos de cocina/lavandería (resumen en el inicio) ───────────────
function weekStartISO(d: Date): string {
  const c = new Date(d); c.setHours(0, 0, 0, 0); c.setDate(c.getDate() - c.getDay());
  return `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`;
}
function isoDateLabel(iso: string): string {
  const [y, mo, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, mo - 1, d, 12).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
}
function blockLabel(blockId: string | null, kind: 'KITCHEN' | 'LAUNDRY', startIso: string): string {
  const blocks = kind === 'KITCHEN' ? KITCHEN_BLOCKS : LAUNDRY_BLOCKS;
  const blk = blocks.find(b => b.id === blockId);
  if (blk) return blk.shortLabel;
  const [hh, mm] = startIso.slice(11, 16).split(':').map(Number);
  const ap = hh >= 12 ? 'PM' : 'AM'; const h12 = hh === 0 ? 12 : hh > 12 ? hh - 12 : hh;
  return `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
}

function UpcomingTurns({ residentId }: { residentId: string }) {
  const ws = weekStartISO(new Date());
  const kitchen = useResourceBookings('KITCHEN', ws);
  const laundry = useResourceBookings('LAUNDRY', ws);
  const now = Date.now();
  const mine = [
    ...(kitchen.data ?? []).map(b => ({ ...b, kind: 'KITCHEN' as const, label: 'Cocina' })),
    ...(laundry.data ?? []).map(b => ({ ...b, kind: 'LAUNDRY' as const, label: 'Lavandería' })),
  ]
    .filter(b => b.resident_id === residentId && new Date(b.end_time).getTime() > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
    .slice(0, 4);

  if (mine.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.14 }}
      style={{ marginTop: 28 }}
    >
      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: T.text3, margin: '0 0 12px' }}>
        Tus próximos turnos
      </p>
      <Link href="/portal/resources" style={{ textDecoration: 'none' }}>
        <div style={{ background: '#fff', border: `1px solid ${T.cardBorder}`, borderRadius: 16, boxShadow: T.cardShadow, overflow: 'hidden' }}>
          {mine.map((b, i) => (
            <div key={b.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
              borderTop: i > 0 ? '1px solid rgba(0,0,0,.05)' : 'none',
            }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {b.kind === 'KITCHEN'
                  ? <UtensilsCrossed size={19} color={T.teal} strokeWidth={1.9} />
                  : <WashingMachine size={19} color={T.teal} strokeWidth={1.9} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 15, fontWeight: 600, color: T.navy, margin: 0 }}>{b.label}</p>
                <p style={{ fontSize: 13, color: T.text2, margin: '1px 0 0', textTransform: 'capitalize' }}>
                  {isoDateLabel(b.start_time)} · {blockLabel(b.block_id, b.kind, b.start_time)}
                </p>
              </div>
              <ChevronRight size={18} color={T.text3} strokeWidth={2} style={{ flexShrink: 0 }} />
            </div>
          ))}
        </div>
      </Link>
    </motion.div>
  );
}

function QuickPill({ label, href, iconBg, iconColor, icon }: {
  label: string; href: string; iconBg: string; iconColor: string; icon: React.ReactNode;
}) {
  return (
    <Link href={href}>
      <motion.div
        whileTap={{ scale: 0.93 }}
        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
        style={{
          background: 'white',
          border: `1px solid ${T.cardBorder}`,
          borderRadius: '14px',
          padding: '12px 10px',
          boxShadow: T.cardShadow,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
        }}
      >
        <div style={{
          width: '40px', height: '40px',
          background: iconBg, borderRadius: '12px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: iconColor,
        }}>
          {icon}
        </div>
        <span style={{ fontSize: '11px', fontWeight: 500, color: T.navy, textAlign: 'center', lineHeight: '14px' }}>
          {label}
        </span>
      </motion.div>
    </Link>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function PortalDashboardPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useOwnProfile();
  const residentId = data?.resident.id ?? '';
  const depositQuery     = useMyDeposit();
  const warningsQuery    = useWarnings(residentId);
  const strikeCountQuery = useStrikeCount(residentId);
  const warningCount = warningsQuery.data?.length ?? 0;
  const strikeCount  = strikeCountQuery.data?.count ?? 0;

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 20px 20px', gap: '16px' }}>
        <p style={{ fontSize: '15px', color: T.text2, textAlign: 'center' }}>{t('portal.dashboard.loadError')}</p>
        <button
          onClick={() => refetch()}
          style={{ background: T.teal, color: 'white', border: 'none', borderRadius: '12px', padding: '10px 24px', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const { resident, contracts, payment_obligations, tickets, penalties, renewal_processes } = data;
  const firstName = resident.first_name ?? t('portal.dashboard.defaultName');
  const userInitials = initials(resident.first_name, resident.last_name);

  const activeContract  = contracts.find(c => c.status === 'ACTIVE') ?? contracts[0];
  const sentContract    = contracts.find(c => c.status === 'SENT');
  const activeRenewal   = renewal_processes?.find(r => r.stage !== 'CLOSED' && r.stage !== 'APPROVED');

  const nextObligation  = [...payment_obligations]
    .filter(o => PENDING_STATUSES.has(o.status))
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];
  const isOverduePayment = nextObligation?.status === 'OVERDUE';

  // Month chips: last 3-4 payment obligations sorted oldest → newest
  const monthChips = [...payment_obligations]
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
    .slice(-4);

  const depositNeedsSignature = depositQuery.data?.deposit.status === 'SETTLED';
  const isGoodConduct = strikeCount === 0 && warningCount === 0;
  const conductMonths = monthsFromDate(activeContract?.start_date);

  // Contract days info
  let daysLeft = 0;
  let noticeDeadline = '';
  let isExpired = false;
  if (activeContract) {
    daysLeft = daysUntil(activeContract.end_date);
    isExpired = daysLeft <= 0;
    const nd = new Date(activeContract.end_date);
    nd.setDate(nd.getDate() - 30);
    noticeDeadline = formatDate(nd.toISOString());
  }

  // Payment days until due
  const paymentDaysLeft = nextObligation ? daysUntil(nextObligation.due_date) : null;

  // Next payment month label
  const nextPaymentMonthLabel = nextObligation
    ? new Date(nextObligation.due_date).toLocaleString('es-ES', { month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="ios-scroll" style={{ paddingBottom: '120px' }}>

      {/* ══════════════════ HERO GRADIENT ══════════════════ */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
        style={{
          background: '#1D1D1F',
          marginTop: '-56px',
          paddingTop: '70px',
          paddingBottom: '58px',
          paddingLeft: '20px',
          paddingRight: '20px',
        }}
      >
        {/* Row: greeting + avatar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '13px', fontWeight: 400, color: 'rgba(255,255,255,0.6)', marginBottom: '4px' }}>
              {timeGreeting(t)}
            </p>
            <h1 style={{ fontSize: '26px', fontWeight: 700, color: 'white', letterSpacing: '-0.4px', lineHeight: '30px', margin: 0 }}>
              {firstName}
            </h1>
            {(resident.property_name || resident.room_name) && (
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)', marginTop: '4px' }}>
                {resident.property_name ?? ''}
                {resident.room_name ? ` · ${t('portal.dashboard.roomPrefix')} ${resident.room_name}` : ''}
              </p>
            )}
          </div>

          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0, marginLeft: '12px' }}>
            <div style={{
              width: '52px', height: '52px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0A84FF 0%, #0071E3 100%)',
              border: '2.5px solid rgba(255,255,255,0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '18px', fontWeight: 700, color: 'white',
              letterSpacing: '0.5px',
            }}>
              {userInitials}
            </div>
            <div style={{
              position: 'absolute', bottom: '1px', right: '1px',
              width: '13px', height: '13px', borderRadius: '50%',
              background: '#34C759',
              border: '2px solid #1D1D1F',
            }} />
          </div>
        </div>

        {/* Conduct badge */}
        {isGoodConduct && conductMonths > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.15 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              background: 'rgba(255,255,255,0.13)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '20px',
              padding: '5px 12px',
              marginTop: '14px',
            }}
          >
            <Star size={12} color="white" fill="white" strokeWidth={0} />
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'white' }}>
              {t('portal.dashboard.goodConduct')} · {conductMonths} {conductMonths !== 1 ? t('portal.dashboard.monthsUnit') : t('portal.dashboard.monthUnit')}
            </span>
          </motion.div>
        )}

        {/* Contract card (ACTIVE) */}
        {activeContract && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
            style={{ marginTop: '14px' }}
          >
            <Link href="/portal/contrato" style={{ display: 'block', textDecoration: 'none' }}>
              <motion.div
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                style={{
                  background: 'rgba(255,255,255,0.11)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: '16px',
                  padding: '12px 14px',
                  display: 'flex', alignItems: 'center', gap: '12px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: '10px', fontWeight: 700,
                    letterSpacing: '0.07em', textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.55)', margin: '0 0 2px',
                  }}>
                    {t('portal.dashboard.contractCurrent')}
                  </p>
                  <p style={{ fontSize: '16px', fontWeight: 700, color: 'white', margin: 0, letterSpacing: '-0.2px' }}>
                    {isExpired ? t('portal.dashboard.contractExpired') : t('portal.dashboard.expiresInDays', { n: daysLeft, unit: daysLeft !== 1 ? t('portal.dashboard.daysUnit') : t('portal.dashboard.dayUnit') })}
                    <span style={{ fontSize: '12px', fontWeight: 400, color: 'rgba(255,255,255,0.5)' }}>
                      {isExpired ? '' : ` · ${t('portal.dashboard.noticeBefore', { date: noticeDeadline })}`}
                    </span>
                  </p>
                </div>
                <ChevronRight size={16} color="rgba(255,255,255,0.4)" strokeWidth={2} style={{ flexShrink: 0 }} />
              </motion.div>
            </Link>
          </motion.div>
        )}

        {/* Sign contract card (SENT, no active) */}
        {sentContract && !activeContract && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
            style={{ marginTop: '20px' }}
          >
            <Link href="/portal/contrato" style={{ display: 'block', textDecoration: 'none' }}>
              <div style={{
                background: 'rgba(0,113,227,0.22)',
                border: '1px solid rgba(0,113,227,0.42)',
                borderRadius: '16px', padding: '16px 18px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', margin: 0 }}>
                    {t('portal.dashboard.actionRequired')}
                  </p>
                  <ChevronRight size={14} color="rgba(255,255,255,0.45)" strokeWidth={2} />
                </div>
                <p style={{ fontSize: '20px', fontWeight: 700, color: 'white', marginTop: '6px' }}>
                  {t('portal.dashboard.signContractTitle')}
                </p>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginTop: '3px' }}>
                  {t('portal.dashboard.signContractTap')}
                </p>
              </div>
            </Link>
          </motion.div>
        )}
      </motion.div>

      {/* ══════════════════ WHITE CONTENT SECTION ══════════════════ */}
      <div style={{
        background: 'white',
        borderRadius: '26px 26px 0 0',
        marginTop: '-44px',
        padding: '28px 20px 0',
        minHeight: '60vh',
      }}>

        {/* Renewal banner */}
        {activeRenewal && (
          <RenewalBanner
            renewal={activeRenewal}
            contract={contracts.find(c => c.id === activeRenewal.contract_id)}
            onResponded={() => refetch()}
          />
        )}

        {/* Sign contract banner (when SENT + no active) */}
        {sentContract && !activeContract && (
          <SignContractBanner
            contract={sentContract}
            signerName={`${resident.first_name ?? ''} ${resident.last_name ?? ''}`.trim() || t('portal.dashboard.defaultName')}
            onSigned={() => refetch()}
          />
        )}

        {/* ── PAYMENT SECTION ── */}
        {nextObligation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.08 }}
          >
            <Link href="/portal/payments" style={{ display: 'block', textDecoration: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <p style={{
                    fontSize: '10px', fontWeight: 700, letterSpacing: '0.07em',
                    textTransform: 'uppercase', color: T.text3, margin: '0 0 6px',
                  }}>
                    {t('portal.dashboard.nextRent')} · {nextPaymentMonthLabel}
                  </p>
                  <p style={{
                    fontSize: '30px', fontWeight: 700, letterSpacing: '-0.6px',
                    color: isOverduePayment ? T.red : T.navy,
                    lineHeight: '34px', margin: 0,
                  }}>
                    {formatMoney(nextObligation.amount_due)}
                  </p>
                  <p style={{ fontSize: '13px', color: T.text2, marginTop: '4px' }}>
                    {t('portal.dashboard.dueOnDate', { date: formatDate(nextObligation.due_date) })}
                    {paymentDaysLeft !== null && paymentDaysLeft >= 0 && (
                      <span style={{ color: isOverduePayment ? T.red : T.text3 }}>
                        {' · '}
                        {paymentDaysLeft === 0 ? t('portal.dashboard.today') : t('portal.dashboard.inDays', { n: paymentDaysLeft, unit: paymentDaysLeft !== 1 ? t('portal.dashboard.daysUnit') : t('portal.dashboard.dayUnit') })}
                      </span>
                    )}
                    {isOverduePayment && (
                      <span style={{ color: T.red, fontWeight: 600 }}> · {t('portal.dashboard.overdue')}</span>
                    )}
                  </p>
                </div>
                <ChevronRight size={18} color={T.text3} strokeWidth={1.75} style={{ marginTop: '4px' }} />
              </div>
            </Link>

            {/* Month chips */}
            {monthChips.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                {monthChips.map(ob => <MonthChip key={ob.id} ob={ob} />)}
              </div>
            )}
          </motion.div>
        )}

        {/* No pending payment state */}
        {!nextObligation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.08 }}
          >
            <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: T.text3, margin: '0 0 6px' }}>
              {t('portal.dashboard.paymentStatus')}
            </p>
            <p style={{ fontSize: '20px', fontWeight: 600, color: T.green }}>
              {t('portal.dashboard.upToDate')}
            </p>
            <p style={{ fontSize: '13px', color: T.text2, marginTop: '2px' }}>{t('portal.dashboard.noPendingPaymentsPlain')}</p>
            {monthChips.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                {monthChips.map(ob => <MonthChip key={ob.id} ob={ob} />)}
              </div>
            )}
          </motion.div>
        )}

        {/* ── TUS PRÓXIMOS TURNOS (alto y visible) ── */}
        <UpcomingTurns residentId={residentId} />

        {/* Compliance alert */}
        {(warningCount > 0 || strikeCount > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.12 }}
            style={{ marginTop: '16px' }}
          >
            <Link href="/portal/normas" style={{ textDecoration: 'none' }}>
              <div style={{
                background: strikeCount >= 3 ? T.redBg : T.terraBg,
                border: `1px solid ${strikeCount >= 3 ? 'rgba(255,59,48,0.25)' : 'rgba(224,122,95,0.25)'}`,
                borderRadius: '14px',
                padding: '12px 14px',
                display: 'flex', alignItems: 'center', gap: '10px',
              }}>
                <AlertTriangle size={16} color={strikeCount >= 3 ? T.red : T.terra} strokeWidth={2} />
                <span style={{
                  flex: 1, fontSize: '14px', fontWeight: 500,
                  color: strikeCount >= 3 ? T.red : T.terra,
                }}>
                  {strikeCount > 0 && warningCount > 0
                    ? `${strikeCount} strike${strikeCount > 1 ? 's' : ''} · ${warningCount} advertencia${warningCount > 1 ? 's' : ''}`
                    : strikeCount > 0
                      ? `${strikeCount} strike${strikeCount > 1 ? 's' : ''} registrado${strikeCount > 1 ? 's' : ''}`
                      : `${warningCount} advertencia${warningCount > 1 ? 's' : ''} registrada${warningCount > 1 ? 's' : ''}`}
                </span>
                <ChevronRight size={14} color={strikeCount >= 3 ? T.red : T.terra} strokeWidth={2} />
              </div>
            </Link>
          </motion.div>
        )}

        {/* Deposit alert */}
        {depositNeedsSignature && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.14 }}
            style={{ marginTop: '10px' }}
          >
            <Link href="/portal/deposito" style={{ textDecoration: 'none' }}>
              <div style={{
                background: T.terraBg,
                border: '1px solid rgba(224,122,95,0.25)',
                borderRadius: '14px', padding: '12px 14px',
                display: 'flex', alignItems: 'center', gap: '10px',
              }}>
                <PiggyBank size={16} color={T.terra} strokeWidth={1.75} />
                <span style={{ flex: 1, fontSize: '14px', fontWeight: 500, color: T.navy }}>
                  Firma tu estado de depósito
                </span>
                <ChevronRight size={14} color={T.terra} strokeWidth={2} />
              </div>
            </Link>
          </motion.div>
        )}

        {/* ── VISIT CTA BUTTON ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.16 }}
          style={{ marginTop: '20px' }}
        >
          <Link href="/portal/visits" style={{ textDecoration: 'none' }}>
            <motion.div
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              style={{
                background: T.teal,
                borderRadius: '16px',
                padding: '14px 18px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '13px' }}>
                <div style={{
                  width: '38px', height: '38px', borderRadius: '11px',
                  background: 'rgba(255,255,255,0.18)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Users2 size={18} color="white" strokeWidth={1.75} />
                </div>
                <div>
                  <p style={{ fontSize: '15px', fontWeight: 600, color: 'white', margin: 0 }}>{t('portal.dashboard.scheduleVisit')}</p>
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', margin: '2px 0 0' }}>
                    {t('portal.dashboard.scheduleVisitSub')}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} color="rgba(255,255,255,0.4)" strokeWidth={2} />
            </motion.div>
          </Link>
        </motion.div>

        {/* ── MIS ÁREAS ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.20 }}
          style={{ marginTop: '28px' }}
        >
          <p style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.07em',
            textTransform: 'uppercase', color: T.text3, margin: '0 0 12px',
          }}>
            {t('portal.dashboard.myAreas')}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <Link href="/portal/resources" style={{ textDecoration: 'none' }}>
              <AreaCard
                icon={<UtensilsCrossed size={22} color={T.teal} strokeWidth={1.75} />}
                iconBg={T.tealBg}
                label={t('portal.dashboard.kitchen')}
              />
            </Link>
            <Link href="/portal/resources" style={{ textDecoration: 'none' }}>
              <AreaCard
                icon={<WashingMachine size={22} color={T.teal} strokeWidth={1.75} />}
                iconBg={T.tealBg}
                label={t('portal.dashboard.laundry')}
              />
            </Link>
          </div>
        </motion.div>

        {/* ── ACCESO RÁPIDO ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.24 }}
          style={{ marginTop: '28px' }}
        >
          <p style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.07em',
            textTransform: 'uppercase', color: T.text3, margin: '0 0 12px',
          }}>
            {t('portal.dashboard.quickAccess')}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <QuickPill label={t('portal.dashboard.qPayments')} href="/portal/payments"  iconBg="#EBF3FF" iconColor={T.teal} icon={<CreditCard   size={18} strokeWidth={1.75} />} />
            <QuickPill label={t('portal.dashboard.qTickets')}  href="/portal/tickets"   iconBg="#EBF3FF" iconColor={T.teal} icon={<Ticket       size={18} strokeWidth={1.75} />} />
            <QuickPill label={t('portal.dashboard.qContract')} href="/portal/contrato"  iconBg="#EBF3FF" iconColor={T.teal} icon={<PenLine      size={18} strokeWidth={1.75} />} />
            <QuickPill label={t('portal.dashboard.qDeposit')}  href="/portal/deposito"  iconBg="#EBF3FF" iconColor={T.teal} icon={<PiggyBank    size={18} strokeWidth={1.75} />} />
            <QuickPill label={t('portal.dashboard.qRules')}    href="/portal/normas"    iconBg="#EBF3FF" iconColor={T.teal} icon={<LayoutGrid   size={18} strokeWidth={1.75} />} />
            <QuickPill label={t('portal.dashboard.qProfile')}  href="/portal/profile"   iconBg="#EBF3FF" iconColor={T.teal} icon={<User         size={18} strokeWidth={1.75} />} />
          </div>
        </motion.div>

      </div>{/* /white section */}

    </div>
  );
}
