'use client';

import React from 'react';
import Link from 'next/link';
import {
  CreditCard, Ticket, LayoutGrid, User, ChevronRight, AlertTriangle,
  RefreshCw, ArrowRight, DollarSign, PenLine, Users2, PiggyBank,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { formatMoney, formatDate } from '@/lib/utils';
import { useOwnProfile, useResidentVisits } from '@/features/residents/hooks';
import { useMyDeposit } from '@/features/finance-ops/hooks';
import { useWarnings, useStrikeCount } from '@/features/compliance/hooks';
import { useRespondToRenewal, useSignContract } from '@/features/contracts/hooks';
import type { RenewalProcess, Contract } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

// ── helpers ──────────────────────────────────────────────────────────────────

type TFn = (key: string, params?: Record<string, string | number>) => string;

function timeGreeting(t: TFn) {
  const h = new Date().getHours();
  if (h < 12) return t('portal.dashboard.greetingMorning');
  if (h < 18) return t('portal.dashboard.greetingAfternoon');
  return t('portal.dashboard.greetingEvening');
}

function timeAgo(dateStr: string, t: TFn): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000);
  if (d > 0) return t('portal.dashboard.daysAgo', { n: d });
  if (h > 0) return t('portal.dashboard.hoursAgo', { n: h });
  return t('portal.dashboard.justNow');
}

const OPEN_TICKET_STATUSES = new Set(['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS']);
const PENDING_STATUSES = new Set(['PENDING', 'PARTIAL', 'OVERDUE']);

// ── Design tokens ─────────────────────────────────────────────────────────────

const T = {
  navy:       '#1F3A5F',
  text2:      '#5A6A7A',
  text3:      '#8FA0B0',
  teal:       '#5BAA9D',
  tealBg:     '#EBF5F3',
  green:      '#3DAA6E',
  greenBg:    '#E6F7EE',
  red:        '#D94F3D',
  redBg:      '#FDECEA',
  terra:      '#E07A5F',
  terraBg:    '#FDF0EC',
  cardBorder: 'rgba(31,58,95,0.08)',
  cardShadow: '0px 1px 3px rgba(21,58,95,0.06)',
};

// ── Skeleton ─────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="px-5 pt-6 space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-44 rounded-xl animate-shimmer" />
        <div className="h-4 w-56 rounded-lg animate-shimmer" />
      </div>
      <div className="h-24 rounded-2xl animate-shimmer" />
      <div className="grid grid-cols-3 gap-3">
        {[0,1,2].map(i => <div key={i} className="h-[76px] rounded-2xl animate-shimmer" />)}
      </div>
      <div className="space-y-2">
        <div className="h-3 w-24 rounded animate-shimmer mb-3" />
        {[0,1,2].map(i => <div key={i} className="h-14 rounded-2xl animate-shimmer" />)}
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
      className="mx-5 mb-5 rounded-2xl border p-4"
      style={{ background: T.terraBg, borderColor: 'rgba(224,122,95,0.25)', boxShadow: T.cardShadow }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'rgba(224,122,95,0.15)', border: '1px solid rgba(224,122,95,0.3)' }}
        >
          <RefreshCw className="h-4 w-4" style={{ color: T.terra }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold" style={{ fontSize: '15px', color: T.navy }}>
            {renewal.resident_response ? t('portal.dashboard.responseSent') : t('portal.dashboard.contractExpiring')}
          </p>
          {contract && (
            <p className="mt-0.5" style={{ fontSize: '13px', color: T.text2 }}>
              {t('portal.dashboard.renewalActiveUntil', { date: formatDate(contract.end_date) })}
              {renewal.resident_response && ` ${t('portal.dashboard.yourResponse')} ${renewal.resident_response === 'RENEW' ? t('portal.dashboard.renew') : t('portal.dashboard.notRenew')}.`}
            </p>
          )}
          {!renewal.resident_response && (
            <div className="mt-3 flex gap-2">
              <button
                disabled={respond.isPending}
                onClick={() => respond.mutate('RENEW', { onSuccess: onResponded })}
                className="rounded-xl px-5 py-2 text-[13px] font-semibold text-white"
                style={{ background: T.terra }}
              >
                {respond.isPending ? '…' : t('portal.dashboard.renew')}
              </button>
              <button
                disabled={respond.isPending}
                onClick={() => respond.mutate('NOT_RENEW', { onSuccess: onResponded })}
                className="rounded-xl border px-5 py-2 text-[13px] font-semibold"
                style={{ borderColor: 'rgba(224,122,95,0.4)', color: T.terra, background: 'transparent' }}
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
      className="mx-5 mb-5 rounded-2xl border p-4"
      style={{ background: T.tealBg, borderColor: 'rgba(91,170,157,0.25)', boxShadow: T.cardShadow }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: 'rgba(91,170,157,0.15)', border: '1px solid rgba(91,170,157,0.3)' }}
        >
          <PenLine className="h-4 w-4" style={{ color: T.teal }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold" style={{ fontSize: '15px', color: T.navy }}>
            {t('portal.dashboard.signContractTitle')}
          </p>
          <p className="mt-0.5" style={{ fontSize: '13px', color: T.text2 }}>
            {t('portal.dashboard.signContractReady')}{' '}
            {t('portal.dashboard.signContractValidity')} {formatDate(contract.start_date)} – {formatDate(contract.end_date)}.
          </p>
          <button
            disabled={sign.isPending}
            onClick={() => sign.mutate(signerName, { onSuccess: () => { setSigned(true); onSigned(); } })}
            className="mt-3 rounded-xl px-5 py-2 text-[13px] font-semibold text-white"
            style={{ background: sign.isPending ? T.text3 : T.teal }}
          >
            {sign.isPending ? t('portal.dashboard.signing') : t('portal.dashboard.signContract')}
          </button>
          {sign.isError && (
            <p className="mt-1.5 text-[12px]" style={{ color: T.red }}>{t('portal.dashboard.signContractError')}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ── Quick Action Button ────────────────────────────────────────────────────────

function QuickAction({ label, href, iconBg, iconColor, icon, delay = 0 }: {
  label: string; href: string; iconBg: string; iconColor: string; icon: React.ReactNode; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28, delay }}
    >
      <Link href={href}>
        <motion.div
          whileTap={{ scale: 0.91 }}
          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
          className="flex flex-col items-center rounded-2xl border bg-white p-3 gap-2 select-none"
          style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: iconBg, color: iconColor }}>
            {icon}
          </div>
          <span className="text-center leading-tight" style={{ fontSize: '12px', fontWeight: 500, color: T.navy }}>
            {label}
          </span>
        </motion.div>
      </Link>
    </motion.div>
  );
}

// ── Activity Row ───────────────────────────────────────────────────────────────

function ActivityRow({ iconBg, iconColor, icon, title, subtitle, time }: {
  iconBg: string; iconColor: string; icon: React.ReactNode;
  title: string; subtitle: string; time: string;
}) {
  return (
    <div className="lolo-row-sep flex items-center gap-3 px-5 py-3" style={{ minHeight: '52px' }}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: iconBg, color: iconColor }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate" style={{ fontSize: '15px', color: T.navy }}>{title}</p>
        <p className="truncate" style={{ fontSize: '13px', color: T.text2 }}>{subtitle}</p>
      </div>
      <span className="shrink-0" style={{ fontSize: '12px', color: T.text3 }}>{time}</span>
    </div>
  );
}

// ── Section label ──────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: '13px', fontWeight: 600, color: T.text3, marginBottom: '10px' }}>
      {children}
    </p>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function PortalDashboardPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useOwnProfile();
  const residentId = data?.resident.id ?? '';
  const visitsQuery      = useResidentVisits(residentId);
  const depositQuery     = useMyDeposit();
  const warningsQuery    = useWarnings(residentId);
  const strikeCountQuery = useStrikeCount(residentId);
  const warningCount = warningsQuery.data?.length ?? 0;
  const strikeCount  = strikeCountQuery.data?.count ?? 0;

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center px-5 pt-20 gap-4">
        <p className="text-center" style={{ fontSize: '15px', color: T.text2 }}>{t('portal.dashboard.loadError')}</p>
        <button
          onClick={() => refetch()}
          className="rounded-xl px-6 py-2.5 text-[15px] font-semibold text-white"
          style={{ background: T.teal }}
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const { resident, contracts, payment_obligations, tickets, penalties, renewal_processes } = data;
  const firstName = resident.first_name || t('portal.dashboard.defaultName');

  const activeContract  = contracts.find(c => c.status === 'ACTIVE') ?? contracts[0];
  const sentContract    = contracts.find(c => c.status === 'SENT');
  const activeRenewal   = renewal_processes?.find(r => r.stage !== 'CLOSED' && r.stage !== 'APPROVED');
  const nextObligation  = [...payment_obligations]
    .filter(o => PENDING_STATUSES.has(o.status))
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];
  const openTicketsCount = tickets.filter(tk => OPEN_TICKET_STATUSES.has(tk.status)).length;

  const nextVisit = [...(visitsQuery.data ?? [])]
    .filter(v => v.status === 'REGISTERED' && new Date(v.scheduled_at) >= new Date())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0] ?? null;
  const depositNeedsSignature = depositQuery.data?.deposit.status === 'SETTLED';

  type ActivityItem = { id: string; title: string; subtitle: string; time: string; type: 'payment' | 'ticket' | 'penalty' };
  const activity: ActivityItem[] = [
    ...payment_obligations.slice(0, 3).map(o => ({
      id: o.id,
      title: o.status === 'PAID'
        ? t('portal.dashboard.paymentReceived')
        : o.status === 'OVERDUE'
          ? t('portal.dashboard.paymentOverdue')
          : t('portal.dashboard.paymentPending'),
      subtitle: `${formatMoney(o.amount_due)} · ${t('portal.dashboard.dueOn', { date: formatDate(o.due_date) })}`,
      time: timeAgo(o.due_date, t),
      type: 'payment' as const,
    })),
    ...tickets.slice(0, 2).map(tk => ({
      id: tk.id,
      title: tk.status === 'RESOLVED' ? t('portal.dashboard.ticketResolved') : t('portal.dashboard.ticketOpen'),
      subtitle: (tk.description ?? tk.category ?? t('portal.dashboard.noDescription')).slice(0, 50),
      time: timeAgo(tk.created_at as string, t),
      type: 'ticket' as const,
    })),
    ...penalties.slice(0, 2).map(p => ({
      id: p.id,
      title: t('portal.dashboard.penaltyRegistered'),
      subtitle: `${p.type} · ${formatMoney(p.amount)}`,
      time: timeAgo(p.created_at as string, t),
      type: 'penalty' as const,
    })),
  ].slice(0, 5);

  const activityIcons = {
    payment: { bg: T.greenBg,  color: T.green, icon: <DollarSign className="h-4 w-4" /> },
    ticket:  { bg: T.redBg,    color: T.red,   icon: <Ticket className="h-4 w-4" /> },
    penalty: { bg: T.terraBg,  color: T.terra, icon: <AlertTriangle className="h-4 w-4" /> },
  };

  const isOverdue = nextObligation?.status === 'OVERDUE';

  return (
    <div className="ios-scroll pb-6">

      {/* ── Greeting ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-0"
      >
        <h1 style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.3px', color: T.navy, lineHeight: '32px' }}>
          {timeGreeting(t)}, {firstName} 👋
        </h1>
        <p style={{ fontSize: '14px', color: T.text2, marginTop: '4px' }}>
          {resident.property_name
            ? `${resident.property_name}${resident.room_name ? ` · Hab. ${resident.room_name}` : ''}`
            : t('portal.dashboard.tagline')}
        </p>
      </motion.div>

      {/* ── Sign contract banner ────────────────────────────── */}
      {sentContract && (
        <div className="mt-5">
          <SignContractBanner
            contract={sentContract}
            signerName={`${resident.first_name ?? ''} ${resident.last_name ?? ''}`.trim() || t('portal.dashboard.defaultName')}
            onSigned={() => refetch()}
          />
        </div>
      )}

      {/* ── Renewal banner ──────────────────────────────────── */}
      {activeRenewal && (
        <div className="mt-5">
          <RenewalBanner
            renewal={activeRenewal}
            contract={contracts.find(c => c.id === activeRenewal.contract_id)}
            onResponded={() => refetch()}
          />
        </div>
      )}

      {/* ── Next payment card ─────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.06 }}
        className="mx-5 mt-5"
      >
        <Link href="/portal/payments">
          <motion.div
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="rounded-2xl border bg-white p-5"
            style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}
          >
            <p className="text-[11px] font-[600] uppercase tracking-[0.06em]" style={{ color: T.text3 }}>
              {t('portal.dashboard.nextPayment')}
            </p>
            <div className="flex items-end justify-between mt-2 gap-3">
              <div>
                {nextObligation ? (
                  <>
                    <p style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.5px', color: isOverdue ? T.red : T.navy, lineHeight: '32px' }}>
                      {formatMoney(nextObligation.amount_due)}
                    </p>
                    <p style={{ fontSize: '13px', color: T.text2, marginTop: '3px' }}>
                      {t('portal.dashboard.dueOn', { date: formatDate(nextObligation.due_date) })}
                      {isOverdue && (
                        <span style={{ color: T.red, fontWeight: 600 }}> · {t('portal.dashboard.overdueLabel')}</span>
                      )}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: '18px', fontWeight: 600, color: T.green, marginTop: '4px' }}>
                    {t('portal.dashboard.noPendingPayments')} ✓
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                {activeContract && (
                  <span
                    className="rounded-full px-3 py-1"
                    style={{ background: T.greenBg, color: T.green, fontSize: '11px', fontWeight: 700 }}
                  >
                    {t('portal.dashboard.activeContract')}
                  </span>
                )}
                <ChevronRight className="h-4 w-4" style={{ color: T.text3 }} />
              </div>
            </div>
          </motion.div>
        </Link>
      </motion.div>

      {/* ── Next visit card ───────────────────────────────── */}
      {nextVisit && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.09 }}
          className="mx-5 mt-3"
        >
          <Link href="/portal/visits">
            <motion.div
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex items-center rounded-2xl border bg-white p-4 gap-3"
              style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: T.tealBg }}>
                <Users2 className="h-5 w-5" style={{ color: T.teal }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-[600] uppercase tracking-[0.06em]" style={{ color: T.text3 }}>
                  Próxima visita
                </p>
                <p className="font-semibold truncate" style={{ fontSize: '15px', color: T.navy, marginTop: '1px' }}>
                  {nextVisit.visitor_name}
                </p>
                <p style={{ fontSize: '13px', color: T.text2 }}>{formatDate(nextVisit.scheduled_at)}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: T.text3 }} />
            </motion.div>
          </Link>
        </motion.div>
      )}

      {/* ── Deposit alert ─────────────────────────────────── */}
      {depositNeedsSignature && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.11 }}
          className="mx-5 mt-3"
        >
          <Link href="/portal/deposito">
            <motion.div
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex items-center gap-3 rounded-2xl border px-4 py-3.5"
              style={{ background: T.terraBg, borderColor: 'rgba(224,122,95,0.25)', boxShadow: T.cardShadow }}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: 'rgba(224,122,95,0.15)' }}>
                <PiggyBank className="h-4 w-4" style={{ color: T.terra }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold" style={{ fontSize: '15px', color: T.navy }}>Estado de cuenta disponible</p>
                <p style={{ fontSize: '13px', color: T.terra }}>Firma digitalmente tu estado de depósito</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: T.terra }} />
            </motion.div>
          </Link>
        </motion.div>
      )}

      {/* ── Quick access ──────────────────────────────────── */}
      <div className="mx-5 mt-7">
        <SectionLabel>{t('portal.dashboard.quickAccess')}</SectionLabel>
        <div className="grid grid-cols-3 gap-2.5">
          <QuickAction label={t('portal.dashboard.myPayments')} href="/portal/payments"  iconBg={T.greenBg}  iconColor={T.green} icon={<CreditCard className="h-5 w-5" />} delay={0.10} />
          <QuickAction label={t('nav.portal.tickets')}          href="/portal/tickets"   iconBg={T.redBg}    iconColor={T.red}   icon={<Ticket className="h-5 w-5" />}     delay={0.14} />
          <QuickAction label={t('portal.dashboard.areas')}      href="/portal/amenities" iconBg={T.tealBg}   iconColor={T.teal}  icon={<LayoutGrid className="h-5 w-5" />}  delay={0.18} />
          <QuickAction label="Mis visitas"                       href="/portal/visits"    iconBg={T.tealBg}   iconColor={T.teal}  icon={<Users2 className="h-5 w-5" />}      delay={0.22} />
          <QuickAction label="Mi depósito"                       href="/portal/deposito"  iconBg={T.terraBg}  iconColor={T.terra} icon={<PiggyBank className="h-5 w-5" />}   delay={0.26} />
          <QuickAction label={t('portal.dashboard.myProfile')}  href="/portal/profile"   iconBg="rgba(31,58,95,0.07)" iconColor={T.navy} icon={<User className="h-5 w-5" />} delay={0.30} />
        </div>
      </div>

      {/* ── Normas link ───────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.34 }}
        className="mx-5 mt-3"
      >
        <Link href="/portal/normas">
          <motion.div
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="flex items-center justify-between rounded-2xl border bg-white px-5 py-3.5"
            style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: 'rgba(31,58,95,0.06)' }}>
                <span style={{ fontSize: '18px', lineHeight: 1 }}>📋</span>
              </div>
              <span style={{ fontSize: '15px', fontWeight: 500, color: T.navy }}>{t('portal.dashboard.rules')}</span>
            </div>
            <ChevronRight className="h-4 w-4" style={{ color: T.text3 }} />
          </motion.div>
        </Link>
      </motion.div>

      {/* ── Compliance standing ───────────────────────────── */}
      {(warningCount > 0 || strikeCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.36 }}
          className="mx-5 mt-3"
        >
          <Link href="/portal/normas">
            <motion.div
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex items-center gap-3 rounded-2xl border px-4 py-3.5"
              style={{
                background:   strikeCount >= 3 ? T.redBg  : T.terraBg,
                borderColor:  strikeCount >= 3 ? 'rgba(217,79,61,0.25)'  : 'rgba(224,122,95,0.25)',
                boxShadow: T.cardShadow,
              }}
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: strikeCount >= 3 ? 'rgba(217,79,61,0.15)' : 'rgba(224,122,95,0.15)',
                  border:     strikeCount >= 3 ? '1px solid rgba(217,79,61,0.3)' : '1px solid rgba(224,122,95,0.3)',
                }}
              >
                <AlertTriangle className="h-4 w-4" style={{ color: strikeCount >= 3 ? T.red : T.terra }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold" style={{ fontSize: '15px', color: T.navy }}>
                  {strikeCount >= 3 ? 'Posible rescisión de contrato' : 'Avisos de cumplimiento'}
                </p>
                <p style={{ fontSize: '13px', color: strikeCount >= 3 ? T.red : T.terra }}>
                  {strikeCount > 0 && warningCount > 0
                    ? `${strikeCount} strike${strikeCount > 1 ? 's' : ''} · ${warningCount} advertencia${warningCount > 1 ? 's' : ''}`
                    : strikeCount > 0
                      ? `${strikeCount} strike${strikeCount > 1 ? 's' : ''} registrado${strikeCount > 1 ? 's' : ''}`
                      : `${warningCount} advertencia${warningCount > 1 ? 's' : ''} registrada${warningCount > 1 ? 's' : ''}`}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: strikeCount >= 3 ? T.red : T.terra }} />
            </motion.div>
          </Link>
        </motion.div>
      )}

      {/* ── Active contract ───────────────────────────────── */}
      {activeContract && (() => {
        const today = new Date(); today.setHours(0,0,0,0);
        const endDate = new Date(activeContract.end_date); endDate.setHours(0,0,0,0);
        const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / 86400000);
        const noticeDeadline = new Date(endDate); noticeDeadline.setDate(noticeDeadline.getDate() - 30);
        const isUrgent  = daysLeft <= 30 && daysLeft > 0;
        const isExpired = daysLeft <= 0;
        const stripBg     = isExpired ? T.redBg   : isUrgent ? T.terraBg  : T.tealBg;
        const stripBorder = isExpired ? 'rgba(217,79,61,0.2)' : isUrgent ? 'rgba(224,122,95,0.2)' : 'rgba(91,170,157,0.2)';
        const stripColor  = isExpired ? T.red  : isUrgent ? T.terra  : T.teal;
        const urgentText  = isExpired
          ? 'Contrato vencido'
          : isUrgent ? `Vence en ${daysLeft} día${daysLeft !== 1 ? 's' : ''}`
          : `${daysLeft} días restantes`;
        return (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.20 }}
            className="mx-5 mt-7"
          >
            <SectionLabel>{t('portal.dashboard.yourContract')}</SectionLabel>
            <Link href="/portal/contrato">
              <motion.div
                whileTap={{ scale: 0.97 }}
                className="rounded-2xl border bg-white overflow-hidden"
                style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}
              >
                <div className="flex items-center justify-between px-5 py-4 gap-3">
                  <div>
                    <p style={{ fontSize: '20px', fontWeight: 700, color: T.navy }}>
                      {formatMoney(activeContract.monthly_rent)}
                      <span style={{ fontWeight: 400, fontSize: '13px', color: T.text2 }}>{t('portal.dashboard.perMonth')}</span>
                    </p>
                    <p style={{ fontSize: '13px', color: T.text2, marginTop: '2px' }}>
                      {formatDate(activeContract.start_date)} – {formatDate(activeContract.end_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {openTicketsCount > 0 && (
                      <span
                        className="flex items-center gap-1 rounded-full px-2.5 py-1"
                        style={{ background: T.redBg, fontSize: '12px', fontWeight: 700, color: T.red }}
                      >
                        <Ticket className="h-3 w-3" /> {openTicketsCount}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4" style={{ color: T.text3 }} />
                  </div>
                </div>
                <div
                  className="flex items-center justify-between px-5 py-2.5 gap-2"
                  style={{ background: stripBg, borderTop: `1px solid ${stripBorder}` }}
                >
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: '12px', fontWeight: 700, color: stripColor }}>{urgentText}</span>
                    {!isExpired && (
                      <span style={{ fontSize: '12px', color: T.text2 }}>· Hasta {formatDate(activeContract.end_date)}</span>
                    )}
                  </div>
                  {!isExpired && daysLeft > 0 && (
                    <span style={{ fontSize: '11px', color: T.text3 }}>
                      Avisa antes del {formatDate(noticeDeadline.toISOString())}
                    </span>
                  )}
                </div>
              </motion.div>
            </Link>
          </motion.div>
        );
      })()}

      {/* ── Recent activity ───────────────────────────────── */}
      {activity.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.26 }}
          className="mx-5 mt-7"
        >
          <div className="flex items-center justify-between mb-3">
            <SectionLabel>{t('portal.dashboard.recentActivity')}</SectionLabel>
            <Link href="/portal/payments" className="flex items-center gap-0.5" style={{ fontSize: '13px', color: T.teal }}>
              {t('portal.dashboard.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: T.cardBorder, boxShadow: T.cardShadow }}>
            {activity.map(item => {
              const { bg, color, icon } = activityIcons[item.type];
              return (
                <ActivityRow key={item.id} iconBg={bg} iconColor={color} icon={icon}
                  title={item.title} subtitle={item.subtitle} time={item.time} />
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
