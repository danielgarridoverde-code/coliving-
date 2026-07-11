'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Clock, Download, ChevronRight, X, Send, Landmark, Banknote, CreditCard, MoreHorizontal, Lock, FileText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatMoney } from '@/lib/utils';
import { useOwnProfile } from '@/features/residents/hooks';
import { useAuthStore } from '@/lib/auth-store';
import { apiClient, ApiError } from '@/lib/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';

// ── Design tokens (LoLô brand) ────────────────────────────────────────────────
const N  = '#1D1D1F';
const T  = '#0071E3';
const G2 = '#5A6A7A';
const G3 = '#8FA0B0';
const B  = '#F8F6F2';
const GN = '#3DAA6E';
const RD = '#FF3B30';
const OR = '#E07A5F';

const METHOD_OPTIONS: { value: string; label: string; icon: LucideIcon; desc: string; color: string }[] = [
  { value: 'ZELLE',    label: 'Zelle',         icon: Send,          desc: 'Transferencia Zelle', color: '#6E2FBF' },
  { value: 'TRANSFER', label: 'Transferencia', icon: Landmark,      desc: 'Banco / Wire',        color: '#1D1D1F' },
  { value: 'CASH',     label: 'Efectivo',      icon: Banknote,      desc: 'Pago en mano',        color: '#3DAA6E' },
  { value: 'CARD',     label: 'Tarjeta',       icon: CreditCard,    desc: 'Débito o crédito',    color: '#0071E3' },
  { value: 'OTHER',    label: 'Otro',          icon: MoreHorizontal,desc: 'Venmo, CashApp…',     color: '#5F7488' },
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
            <h3 style={{ fontSize: 17, fontWeight: 700, color: N, marginBottom: 8 }}>¡Listo! Enviado al administrador</h3>
            <p style={{ fontSize: 15, color: G3, lineHeight: 1.6, marginBottom: 24 }}>
              Recibirás un correo con tu recibo oficial cuando el pago sea confirmado. Normalmente en menos de 24 horas.
            </p>
            <button onClick={onClose}
              style={{ width: '100%', height: 48, borderRadius: 14, background: T, color: '#fff', fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
              Entendido
            </button>
          </div>
        ) : (
          /* ── Form ── */
          <div style={{ padding: '8px 20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: N }}>¿Cómo pagaste?</h3>
              <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,.06)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <X size={16} color={G2} />
              </button>
            </div>

            {/* Amount summary */}
            <div style={{ background: B, borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontSize: 11, color: G3, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 2 }}>Monto a confirmar</p>
                <p style={{ fontSize: 20, fontWeight: 800, color: N }}>{formatMoney(obligation.amount_due)}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 11, color: G3, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 2 }}>Vencimiento</p>
                <p style={{ fontSize: 15, color: G2 }}>{formatDate(obligation.due_date)}</p>
              </div>
            </div>

            {/* Method grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
              {METHOD_OPTIONS.map(m => {
                const IconComp = m.icon;
                const selected = method === m.value;
                return (
                  <button key={m.value} onClick={() => setMethod(m.value)}
                    style={{
                      padding: '14px 12px', borderRadius: 14, border: `2px solid ${selected ? T : 'rgba(0,0,0,.1)'}`,
                      background: selected ? 'rgba(91,170,157,.08)' : '#fff',
                      cursor: 'pointer', textAlign: 'left', transition: 'all .12s',
                    }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: selected ? 'rgba(91,170,157,.15)' : 'rgba(0,0,0,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconComp size={18} strokeWidth={1.75} color={selected ? T : m.color} />
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: '8px 0 2px' }}>{m.label}</p>
                    <p style={{ fontSize: 11, color: G3, margin: 0 }}>{m.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Optional reference */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
                Número de confirmación (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej: confirmación Zelle, número de transferencia…"
                value={reference}
                onChange={e => setReference(e.target.value)}
                style={{ width: '100%', height: 46, border: '1.5px solid rgba(0,0,0,.15)', borderRadius: 12, padding: '0 14px', fontSize: 15, color: N, outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {selfReport.isError && (
              <p style={{ fontSize: 13, color: RD, marginBottom: 12, textAlign: 'center' }}>
                {selfReport.error instanceof ApiError ? selfReport.error.message : 'Error al enviar. Intenta de nuevo.'}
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
              {selfReport.isPending ? 'Enviando…' : 'Confirmar mi pago →'}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
const TABS = ['Cobros', 'Historial'] as const;
type Tab = typeof TABS[number];

export default function PortalPaymentsPage() {
  const { data, isLoading, isError, error, refetch } = useOwnProfile();
  const token = useAuthStore(s => s.token);
  const [tab, setTab]     = useState<Tab>('Cobros');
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
          <h1 style={{ fontSize: 18, fontWeight: 700, color: N, letterSpacing: '-.4px', margin: 0 }}>Pagos</h1>
          <p style={{ fontSize: 15, color: G3, marginTop: 4 }}>Cobros de renta e historial</p>
        </div>

        {/* Overdue alert */}
        {overdueCount > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            style={{ margin: '4px 20px 0', background: '#FDF0EC', border: `1.5px solid rgba(224,122,95,.3)`, borderRadius: 14, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
            <AlertCircle size={20} color={OR} strokeWidth={2} />
            <p style={{ fontSize: 15, fontWeight: 700, color: OR, margin: 0 }}>
              {overdueCount} cobro{overdueCount > 1 ? 's' : ''} vencido{overdueCount > 1 ? 's' : ''} — paga cuanto antes
            </p>
          </motion.div>
        )}

        {/* Deposit link */}
        <Link href="/portal/deposito" style={{ textDecoration: 'none' }}>
          <div style={{ margin: '12px 20px 0', background: '#fff', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid rgba(0,0,0,.07)', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: B, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Lock size={20} strokeWidth={1.75} color={N} /></div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 15, fontWeight: 600, color: N, margin: 0 }}>Depósito de garantía</p>
              <p style={{ fontSize: 13, color: G3, margin: 0 }}>Ver estado y detalles</p>
            </div>
            <ChevronRight size={16} color={G3} />
          </div>
        </Link>

        {/* Tabs */}
        <div style={{ margin: '16px 20px 0', background: 'rgba(0,0,0,.06)', borderRadius: 12, padding: 4, display: 'flex' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer',
              fontSize: 15, fontWeight: 600,
              background: tab === t ? '#fff' : 'transparent',
              color: tab === t ? N : G3,
              boxShadow: tab === t ? '0 1px 3px rgba(0,0,0,.08)' : 'none',
              transition: 'all .15s',
            }}>{t}</button>
          ))}
        </div>

        {/* ── Cobros ── */}
        {tab === 'Cobros' && (
          <div style={{ margin: '16px 20px 0' }}>
            {actionableObligations.length === 0 ? (
              <div style={{ textAlign: 'center', paddingTop: 60 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#E8F8EC', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle size={32} strokeWidth={1.75} color={GN} />
                </div>
                <p style={{ fontSize: 15, fontWeight: 700, color: N }}>Todo al día</p>
                <p style={{ fontSize: 15, color: G3 }}>No tienes cobros pendientes.</p>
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
                          <p style={{ fontSize: 11, fontWeight: 700, color: G3, letterSpacing: '.07em', textTransform: 'uppercase', margin: '0 0 4px' }}>Renta mensual</p>
                          <p style={{ fontSize: 22, fontWeight: 800, color: N, margin: 0 }}>{formatMoney(o.amount_due)}</p>
                        </div>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 20,
                          background: overdue ? '#FDF0EC' : '#FFF5E6',
                          fontSize: 13, fontWeight: 700, color: overdue ? OR : '#CC7A00',
                        }}>
                          {overdue ? <AlertCircle size={12} color={OR} /> : <Clock size={12} color="#CC7A00" />}
                          {overdue ? 'Vencido' : 'Pendiente'}
                        </span>
                      </div>

                      <div style={{ height: 1, background: 'rgba(0,0,0,.06)', margin: '0 18px' }} />

                      {/* Due date */}
                      <div style={{ padding: '10px 18px' }}>
                        <p style={{ fontSize: 13, color: G3, margin: 0 }}>
                          Vence el <strong style={{ color: G2 }}>{formatDate(o.due_date)}</strong>
                          {contractNumbers.get(o.contract_id) && ` · ${contractNumbers.get(o.contract_id)}`}
                        </p>
                      </div>

                      {/* Action */}
                      {hasPendingReport ? (
                        <div style={{ margin: '0 18px 16px', background: '#EBF5F3', borderRadius: 12, padding: '10px 14px', display: 'flex', gap: 8, alignItems: 'center' }}>
                          <Clock size={16} color={T} />
                          <p style={{ fontSize: 13, fontWeight: 600, color: T, margin: 0 }}>Esperando confirmación del administrador</p>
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
                          Ya pagué este mes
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
        {tab === 'Historial' && (
          <div style={{ margin: '16px 20px 0' }}>
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', paddingTop: 60 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(0,0,0,.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <FileText size={32} strokeWidth={1.75} color={G2} />
                </div>
                <p style={{ fontSize: 15, fontWeight: 700, color: N }}>Sin historial aún</p>
                <p style={{ fontSize: 15, color: G3 }}>Los pagos confirmados aparecerán aquí.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {history.map((p, i) => {
                  const confirmed   = p.status === 'CONFIRMED';
                  const selfReported = (p as { notes?: string }).notes?.startsWith('[SELF_REPORTED]') && !confirmed;
                  const receiptUrl  = `/api/v1/payments/${p.id}/receipt`;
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
                              {confirmed ? 'Confirmado' : selfReported ? 'Pendiente' : 'Registrado'}
                            </span>
                          </div>
                          <p style={{ fontSize: 13, color: G3, margin: '4px 0 0' }}>
                            {formatDate(p.payment_date)} · {p.method === 'CASH' ? 'Efectivo' : p.method === 'ZELLE' ? 'Zelle' : p.method === 'TRANSFER' ? 'Transferencia' : p.method === 'CARD' ? 'Tarjeta' : p.method}
                          </p>
                          {confirmed && (
                            <button
                              onClick={async () => {
                                const w = window.open('', '_blank');
                                if (!w) return;
                                try {
                                  const { useAuthStore } = await import('@/lib/auth-store');
                                  const token = useAuthStore.getState().token;
                                  const res = await fetch(receiptUrl, { headers: { Authorization: `Bearer ${token}` } });
                                  if (!res.ok) { w.close(); return; }
                                  const html = await res.text();
                                  w.document.write(html);
                                  w.document.close();
                                } catch { w.close(); }
                              }}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 8, fontSize: 13, fontWeight: 600, color: T, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                            >
                              <Download size={14} color={T} />
                              Ver recibo
                            </button>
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
