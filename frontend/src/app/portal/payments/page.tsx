'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Clock, ChevronRight, X, Send, Landmark, Banknote, CreditCard, MoreHorizontal, Lock, FileText } from 'lucide-react';
import { DownloadReceiptButton } from '@/components/receipts/download-receipt-button';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatMoney } from '@/lib/utils';
import { useOwnProfile } from '@/features/residents/hooks';
import { useAuthStore } from '@/lib/auth-store';
import { apiClient, ApiError } from '@/lib/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

// ── Design tokens (LoLô brand) ────────────────────────────────────────────────
const N  = '#1D1D1F';
const T  = '#0071E3';
const G2 = '#5A6A7A';
const G3 = '#8FA0B0';
const B  = '#F8F6F2';
const GN = '#3DAA6E';
const RD = '#FF3B30';
const OR = '#E07A5F';

// Solo meta (color/ícono); label y desc se traducen vía t() → portal.payments.method.*
const METHOD_META: { value: string; icon: LucideIcon; color: string }[] = [
  { value: 'ZELLE',    icon: Send,           color: '#6E2FBF' },
  { value: 'TRANSFER', icon: Landmark,       color: '#1D1D1F' },
  { value: 'CASH',     icon: Banknote,       color: '#3DAA6E' },
  { value: 'CARD',     icon: CreditCard,     color: '#0071E3' },
  { value: 'OTHER',    icon: MoreHorizontal, color: '#5F7488' },
];

// ── Hook: resident self-reports payment ───────────────────────────────────────
function useSelfReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: { obligation_id: string; method: string; reference?: string }) =>
      apiClient.post('/payments/self-report', dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['residents', 'me'] }),
  });
}

// ── Bottom sheet: "Ya pagué" ──────────────────────────────────────────────────
function PaySheet({
  obligation,
  onClose,
}: {
  obligation: { id: string; amount_due: number; due_date: string };
  onClose: () => void;
}) {
  const [method, setMethod]       = useState('');
  const [reference, setReference] = useState('');
  const [done, setDone]           = useState(false);
  const selfReport = useSelfReport();
  const { t } = useI18n();

  async function submit() {
    if (!method) return;
    await selfReport.mutateAsync({ obligation_id: obligation.id, method, reference: reference || undefined });
    setDone(true);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 60, display: 'flex', alignItems: 'flex-end' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        style={{ width: '100%', background: '#fff', borderRadius: '20px 20px 0 0', padding: '0 0 env(safe-area-inset-bottom,20px)', maxHeight: '90vh', overflowY: 'auto' }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 8, background: 'rgba(0,0,0,.12)' }} />
        </div>

        {done ? (
          /* ── Success ── */
          <div style={{ padding: '24px 24px 32px', textAlign: 'center' }}>
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              style={{ width: 72, height: 72, borderRadius: '50%', background: '#E8F8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <CheckCircle size={36} color={GN} strokeWidth={2} />
            </motion.div>
            <h3 style={{ fontSize: 17, fontWeight: 700, color: N, marginBottom: 8 }}>{t('portal.payments.doneTitle')}</h3>
            <p style={{ fontSize: 15, color: G3, lineHeight: 1.6, marginBottom: 24 }}>
              {t('portal.payments.doneDesc')}
            </p>
            <button onClick={onClose}
              style={{ width: '100%', height: 48, borderRadius: 14, background: T, color: '#fff', fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
              {t('portal.payments.gotIt')}
            </button>
          </div>
        ) : (
          /* ── Form ── */
          <div style={{ padding: '8px 20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: N }}>{t('portal.payments.howPaid')}</h3>
              <button onClick={onClose} aria-label={t('portal.payments.close')} style={{ width: 44, height: 44, marginRight: -6, flexShrink: 0, borderRadius: '50%', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={16} color={G2} />
                </span>
              </button>
            </div>

            {/* Amount summary */}
            <div style={{ background: B, borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontSize: 11, color: G3, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 2 }}>{t('portal.payments.amountToConfirm')}</p>
                <p style={{ fontSize: 20, fontWeight: 800, color: N }}>{formatMoney(obligation.amount_due)}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 11, color: G3, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 2 }}>{t('portal.payments.dueLabel')}</p>
                <p style={{ fontSize: 15, color: G2 }}>{formatDate(obligation.due_date)}</p>
              </div>
            </div>

            {/* Method grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
              {METHOD_META.map(m => {
                const IconComp = m.icon;
                const selected = method === m.value;
                return (
                  <button key={m.value} onClick={() => setMethod(m.value)}
                    style={{
                      padding: '14px 12px', borderRadius: 14, border: `2px solid ${selected ? T : 'rgba(0,0,0,.1)'}`,
                      background: selected ? 'rgba(0,113,227,.08)' : '#fff',
                      cursor: 'pointer', textAlign: 'left', transition: 'all .12s',
                    }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: selected ? 'rgba(0,113,227,.15)' : 'rgba(0,0,0,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconComp size={18} strokeWidth={1.75} color={selected ? T : m.color} />
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: '8px 0 2px' }}>{t(`portal.payments.method.${m.value}.label`)}</p>
                    <p style={{ fontSize: 11, color: G3, margin: 0 }}>{t(`portal.payments.method.${m.value}.desc`)}</p>
                  </button>
                );
              })}
            </div>

            {/* Optional reference */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
                {t('portal.payments.refLabel')}
              </label>
              <input
                type="text"
                placeholder={t('portal.payments.refPlaceholder')}
                value={reference}
                onChange={e => setReference(e.target.value)}
                style={{ width: '100%', height: 46, border: '1.5px solid rgba(0,0,0,.15)', borderRadius: 12, padding: '0 14px', fontSize: 15, color: N, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {selfReport.isError && (
              <p style={{ fontSize: 13, color: RD, marginBottom: 12, textAlign: 'center' }}>
                {selfReport.error instanceof ApiError ? selfReport.error.message : t('portal.payments.sendError')}
              </p>
            )}

            <button
              disabled={!method || selfReport.isPending}
              onClick={submit}
              style={{
                width: '100%', height: 48, borderRadius: 14,
                background: method ? N : 'rgba(0,0,0,.25)',
                color: '#fff', fontSize: 15, fontWeight: 700, border: 'none',
                cursor: method ? 'pointer' : 'not-allowed',
              }}>
              {selfReport.isPending ? t('portal.payments.sending') : t('portal.payments.confirmPay')}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
const TAB_KEYS = ['charges', 'history'] as const;
type Tab = typeof TAB_KEYS[number];

export default function PortalPaymentsPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useOwnProfile();
  const token = useAuthStore(s => s.token);
  const [tab, setTab]     = useState<Tab>('charges');
  const [paying, setPaying] = useState<{ id: string; amount_due: number; due_date: string } | null>(null);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => refetch()} />;

  const { contracts, payment_obligations, payments } = data;
  const contractNumbers = new Map(contracts.map(c => [c.id, c.contract_number]));

  const obligations = [...payment_obligations].sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
  );

  // A payment is "pending confirmation" if notes starts with [SELF_REPORTED] and status != CONFIRMED
  const history = [...payments].sort(
    (a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime(),
  );

  // Which obligations already have a pending self-report?
  const pendingObligationIds = new Set(
    payments
      .filter(p => (p as { notes?: string }).notes?.startsWith('[SELF_REPORTED]') && p.status !== 'CONFIRMED')
      .map(p => p.obligation_id)
      .filter(Boolean),
  );

  const overdueCount = obligations.filter(o => o.status === 'OVERDUE').length;
  const actionableObligations = obligations.filter(o => o.status !== 'PAID');

  return (
    <>
      <div style={{ paddingBottom: 80 }}>
        {/* Header */}
        <div style={{ padding: '28px 20px 8px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: N, letterSpacing: '-0.3px', margin: 0 }}>{t('portal.payments.title')}</h1>
          <p style={{ fontSize: 15, color: G3, marginTop: 4 }}>{t('portal.payments.subtitle')}</p>
        </div>

        {/* Overdue alert */}
        {overdueCount > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            style={{ margin: '4px 20px 0', background: '#FDF0EC', border: `1.5px solid rgba(224,122,95,.3)`, borderRadius: 14, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
            <AlertCircle size={20} color={OR} strokeWidth={2} />
            <p style={{ fontSize: 15, fontWeight: 700, color: OR, margin: 0 }}>
              {t(overdueCount > 1 ? 'portal.payments.overdueMany' : 'portal.payments.overdueOne', { n: overdueCount })}
            </p>
          </motion.div>
        )}

        {/* Deposit link */}
        <Link href="/portal/deposito" style={{ textDecoration: 'none' }}>
          <div style={{ margin: '12px 20px 0', background: '#fff', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid rgba(0,0,0,.07)', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: B, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Lock size={20} strokeWidth={1.75} color={N} /></div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 15, fontWeight: 600, color: N, margin: 0 }}>{t('portal.payments.depositTitle')}</p>
              <p style={{ fontSize: 13, color: G3, margin: 0 }}>{t('portal.payments.depositSub')}</p>
            </div>
            <ChevronRight size={16} color={G3} />
          </div>
        </Link>

        {/* Tabs */}
        <div style={{ margin: '16px 20px 0', background: 'rgba(0,0,0,.06)', borderRadius: 12, padding: 4, display: 'flex' }}>
          {TAB_KEYS.map(key => (
            <button key={key} onClick={() => setTab(key)} style={{
              flex: 1, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer',
              fontSize: 15, fontWeight: 600,
              background: tab === key ? '#fff' : 'transparent',
              color: tab === key ? N : G3,
              boxShadow: tab === key ? '0 1px 3px rgba(0,0,0,.08)' : 'none',
              transition: 'all .15s',
            }}>{key === 'charges' ? t('portal.payments.tabCharges') : t('portal.payments.tabHistory')}</button>
          ))}
        </div>

        {/* ── Cobros ── */}
        {tab === 'charges' && (
          <div style={{ margin: '16px 20px 0' }}>
            {actionableObligations.length === 0 ? (
              <div style={{ textAlign: 'center', paddingTop: 60 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#E8F8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle size={32} strokeWidth={1.75} color={GN} />
                </div>
                <p style={{ fontSize: 15, fontWeight: 700, color: N }}>{t('portal.payments.allClear')}</p>
                <p style={{ fontSize: 15, color: G3 }}>{t('portal.payments.noCharges')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {actionableObligations.map((o, i) => {
                  const overdue = o.status === 'OVERDUE';
                  const hasPendingReport = pendingObligationIds.has(o.id);
                  return (
                    <motion.div key={o.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      style={{ background: '#fff', borderRadius: 16, border: `1.5px solid ${overdue ? 'rgba(224,122,95,.2)' : 'rgba(0,0,0,.07)'}`, boxShadow: '0 2px 8px rgba(0,0,0,.06)', overflow: 'hidden' }}>

                      {/* Top: amount + status */}
                      <div style={{ padding: '16px 18px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <p style={{ fontSize: 11, fontWeight: 700, color: G3, letterSpacing: '.07em', textTransform: 'uppercase', margin: '0 0 4px' }}>{t('portal.payments.monthlyRent')}</p>
                          <p style={{ fontSize: 22, fontWeight: 800, color: N, margin: 0 }}>{formatMoney(o.amount_due)}</p>
                        </div>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 20,
                          background: overdue ? '#FDF0EC' : '#FFF5E6',
                          fontSize: 13, fontWeight: 700, color: overdue ? OR : '#CC7A00',
                        }}>
                          {overdue ? <AlertCircle size={12} color={OR} /> : <Clock size={12} color="#CC7A00" />}
                          {overdue ? t('portal.payments.statusOverdue') : t('portal.payments.statusPending')}
                        </span>
                      </div>

                      <div style={{ height: 1, background: 'rgba(0,0,0,.06)', margin: '0 18px' }} />

                      {/* Due date */}
                      <div style={{ padding: '10px 18px' }}>
                        <p style={{ fontSize: 13, color: G3, margin: 0 }}>
                          {t('portal.payments.dueOnPrefix')}<strong style={{ color: G2 }}>{formatDate(o.due_date)}</strong>
                          {contractNumbers.get(o.contract_id) && ` · ${contractNumbers.get(o.contract_id)}`}
                        </p>
                      </div>

                      {/* Action */}
                      {hasPendingReport ? (
                        <div style={{ margin: '0 18px 16px', background: '#EBF5F3', borderRadius: 12, padding: '10px 14px', display: 'flex', gap: 8, alignItems: 'center' }}>
                          <Clock size={16} color={T} />
                          <p style={{ fontSize: 13, fontWeight: 600, color: T, margin: 0 }}>{t('portal.payments.waitingConfirm')}</p>
                        </div>
                      ) : (
                        <button
                          onClick={() => setPaying({ id: o.id, amount_due: Number(o.amount_due), due_date: o.due_date })}
                          style={{
                            display: 'block', width: 'calc(100% - 36px)', margin: '0 18px 16px',
                            height: 44, borderRadius: 14, background: N,
                            color: '#fff', fontSize: 15, fontWeight: 700, border: 'none',
                            cursor: 'pointer', letterSpacing: '.01em',
                          }}>
                          {t('portal.payments.iPaid')}
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Historial ── */}
        {tab === 'history' && (
          <div style={{ margin: '16px 20px 0' }}>
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', paddingTop: 60 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(0,0,0,.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <FileText size={32} strokeWidth={1.75} color={G2} />
                </div>
                <p style={{ fontSize: 15, fontWeight: 700, color: N }}>{t('portal.payments.noHistoryTitle')}</p>
                <p style={{ fontSize: 15, color: G3 }}>{t('portal.payments.noHistoryDesc')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {history.map((p, i) => {
                  const confirmed   = p.status === 'CONFIRMED';
                  const selfReported = (p as { notes?: string }).notes?.startsWith('[SELF_REPORTED]') && !confirmed;
                  return (
                    <motion.div key={p.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      style={{ background: '#fff', borderRadius: 16, border: '1px solid rgba(0,0,0,.07)', boxShadow: '0 1px 4px rgba(0,0,0,.05)', padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: '50%', background: confirmed ? '#E8F8EC' : '#FFF5E6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {confirmed
                            ? <CheckCircle size={22} color={GN} strokeWidth={2} />
                            : <Clock size={22} color="#CC7A00" strokeWidth={2} />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: 0 }}>{formatMoney(p.amount)}</p>
                            <span style={{
                              padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                              background: confirmed ? '#E8F8EC' : '#FFF5E6',
                              color: confirmed ? '#1A7A35' : '#CC7A00',
                            }}>
                              {confirmed ? t('portal.payments.histConfirmed') : selfReported ? t('portal.payments.histPending') : t('portal.payments.histRecorded')}
                            </span>
                          </div>
                          <p style={{ fontSize: 13, color: G3, margin: '4px 0 0' }}>
                            {formatDate(p.payment_date)} · {['ZELLE','TRANSFER','CASH','CARD','OTHER'].includes(p.method) ? t(`portal.payments.method.${p.method}.label`) : p.method}
                          </p>
                          {confirmed && (
                            <div style={{ marginTop: 8 }}>
                              <DownloadReceiptButton endpoint={`/payments/${p.id}/receipt-data`} label={t('portal.payments.downloadReceipt')} compact />
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom sheet */}
      <AnimatePresence>
        {paying && (
          <PaySheet obligation={paying} onClose={() => setPaying(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
