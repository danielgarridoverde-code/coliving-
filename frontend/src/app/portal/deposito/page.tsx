'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PiggyBank, CheckCircle, AlertCircle, Minus, ChevronRight } from 'lucide-react';
import { formatMoney, formatDate } from '@/lib/utils';
import { useMyDeposit, useAcknowledgeDeposit } from '@/features/finance-ops/hooks';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';

const CAT_LABELS: Record<string, string> = {
  REPAIR:      'Reparación',
  CLEANING:    'Limpieza',
  DAMAGE:      'Daño',
  UNPAID_RENT: 'Renta impaga',
  OTHER:       'Otro',
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  HELD:         { label: 'Retenido',    bg: '#EBF3FF', text: '#0071E3', border: 'rgba(0,122,255,0.2)' },
  SETTLED:      { label: 'Liquidado',   bg: '#FFF5E6', text: '#FF9500', border: 'rgba(255,149,0,0.25)' },
  ACKNOWLEDGED: { label: 'Confirmado',  bg: '#E8F8EC', text: '#1A7A35', border: 'rgba(52,199,89,0.2)' },
  RETURNED:     { label: 'Devuelto',    bg: '#E8F8EC', text: '#1A7A35', border: 'rgba(52,199,89,0.2)' },
  FORFEITED:    { label: 'Retenido c.', bg: '#FFF0EF', text: '#FF3B30', border: 'rgba(255,59,48,0.2)' },
};

function InfoRow({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-b-0" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
      <span style={{ fontSize: '15px', color: '#5F7488' }}>{label}</span>
      <span style={{ fontSize: '15px', fontWeight: 600, color: accent ?? '#1D1D1F' }}>{value}</span>
    </div>
  );
}

export default function PortalDepositoPage() {
  const { data, isLoading, isError, error, refetch } = useMyDeposit();
  const [ackName, setAckName] = useState('');
  const [showAckForm, setShowAckForm] = useState(false);

  const depositId = data?.deposit.id ?? '';
  const acknowledge = useAcknowledgeDeposit(depositId);

  if (isLoading) return <DetailSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  if (!data) {
    return (
      <div className="ios-scroll pb-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="px-5 pt-6 pb-2"
        >
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
            Mi depósito
          </h1>
        </motion.div>
        <div className="mt-16 flex flex-col items-center gap-3 px-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <PiggyBank className="h-8 w-8" style={{ color: '#8FA0B0' }} />
          </div>
          <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>Sin depósito activo</p>
          <p style={{ fontSize: '15px', color: '#5F7488', maxWidth: '260px' }}>
            Tu depósito de garantía aparecerá aquí cuando se procese al finalizar tu contrato.
          </p>
        </div>
      </div>
    );
  }

  const { deposit, deductions } = data;
  const isSettled = deposit.status === 'SETTLED';
  const refundAmount = Number(deposit.refund_amount ?? 0);
  const balanceDue = Number(deposit.balance_due ?? 0);
  const totalDeductions = Number(deposit.deduction_total ?? 0);
  const statusCfg = STATUS_CONFIG[deposit.status] ?? STATUS_CONFIG.HELD;

  return (
    <div className="ios-scroll pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2"
      >
        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
          Mi depósito
        </h1>
        <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
          {deposit.property_name ?? ''}{deposit.room_name ? ` · ${deposit.room_name}` : ''}
        </p>
      </motion.div>

      {/* Summary tile */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.05 }}
        className="mx-5 mt-4 rounded-[20px] p-5"
        style={{ background: 'linear-gradient(135deg,#1D1D1F 0%,#3A3A3C 100%)', color: '#fff' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px]" style={{ background: 'rgba(255,255,255,0.12)' }}>
              <PiggyBank className="h-5 w-5 text-white" />
            </div>
            <span style={{ fontSize: '15px', fontWeight: 600 }}>Depósito de garantía</span>
          </div>
          <span
            className="rounded-full px-2.5 py-0.5"
            style={{ fontSize: '12px', fontWeight: 700, background: statusCfg.bg, color: statusCfg.text }}
          >
            {statusCfg.label}
          </span>
        </div>

        <p style={{ fontSize: '38px', fontWeight: 700, letterSpacing: '-1px', lineHeight: '44px' }}>
          {formatMoney(deposit.amount)}
        </p>
        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>
          Depósito original
        </p>

        {(totalDeductions > 0 || refundAmount > 0 || balanceDue > 0) && (
          <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-3" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            {totalDeductions > 0 && (
              <div>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Deducciones</p>
                <p style={{ fontSize: '20px', fontWeight: 700, color: '#FF3B30' }}>{formatMoney(totalDeductions)}</p>
              </div>
            )}
            {refundAmount > 0 && (
              <div>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Tu reembolso</p>
                <p style={{ fontSize: '20px', fontWeight: 700, color: '#34C759' }}>{formatMoney(refundAmount)}</p>
              </div>
            )}
            {balanceDue > 0 && (
              <div>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Saldo pendiente</p>
                <p style={{ fontSize: '20px', fontWeight: 700, color: '#FF3B30' }}>{formatMoney(balanceDue)}</p>
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Deductions list */}
      {deductions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
          className="mt-5"
        >
          <p className="px-5 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
            Deducciones ({deductions.length})
          </p>
          <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            {deductions.map((d, idx) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="flex items-center gap-3 px-5 py-3.5 ios-row-sep"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]" style={{ background: '#FFF0EF' }}>
                  <Minus className="h-4 w-4" style={{ color: '#FF3B30' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: '15px', fontWeight: 500, color: '#1D1D1F' }}>{d.description}</p>
                  <p style={{ fontSize: '13px', color: '#8FA0B0' }}>
                    {CAT_LABELS[d.category] ?? d.category}
                    {d.created_by_name ? ` · ${d.created_by_name}` : ''}
                  </p>
                </div>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#FF3B30' }}>{formatMoney(d.amount)}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {deductions.length === 0 && deposit.status !== 'HELD' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
          className="mx-5 mt-4 flex items-center gap-3 rounded-[14px] px-4 py-3"
          style={{ background: '#E8F8EC', border: '1px solid rgba(52,199,89,0.25)' }}
        >
          <CheckCircle className="h-5 w-5 shrink-0" style={{ color: '#34C759' }} />
          <p style={{ fontSize: '15px', color: '#1A7A35' }}>
            Sin deducciones — recibirás el depósito completo de {formatMoney(deposit.amount)}
          </p>
        </motion.div>
      )}

      {/* Sign banner */}
      <AnimatePresence>
        {isSettled && deposit.status !== 'ACKNOWLEDGED' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.15 }}
            className="mx-5 mt-4 rounded-[16px] p-4"
            style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.25)' }}
          >
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#FF9500' }} />
              <div>
                <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>Estado de cuenta para firma</p>
                {deposit.statement_sent_at && (
                  <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>
                    Enviado el {formatDate(deposit.statement_sent_at)}
                  </p>
                )}
              </div>
            </div>

            {!showAckForm ? (
              <button
                onClick={() => setShowAckForm(true)}
                className="w-full rounded-[12px] py-3 text-white"
                style={{ fontSize: '15px', fontWeight: 600, background: '#FF9500' }}
              >
                Firmar digitalmente
              </button>
            ) : (
              <div className="space-y-3">
                <p style={{ fontSize: '13px', color: '#5F7488' }}>
                  Escribe tu nombre completo para confirmar que revisaste el estado de cuenta.
                </p>
                <input
                  className="w-full rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                  placeholder="Tu nombre completo"
                  value={ackName}
                  onChange={e => setAckName(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAckForm(false)}
                    className="flex-1 rounded-[10px] py-2.5"
                    style={{ fontSize: '14px', fontWeight: 600, background: '#F2F2F7', color: '#5F7488' }}
                  >
                    Cancelar
                  </button>
                  <button
                    disabled={!ackName.trim() || acknowledge.isPending}
                    onClick={() => acknowledge.mutate(ackName, { onSuccess: () => setShowAckForm(false) })}
                    className="flex-1 rounded-[10px] py-2.5 text-white"
                    style={{ fontSize: '14px', fontWeight: 600, background: !ackName.trim() ? '#8FA0B0' : '#FF9500' }}
                  >
                    {acknowledge.isPending ? 'Guardando…' : 'Confirmar firma'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Acknowledged confirmation */}
      {deposit.resident_acknowledged_at && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.15 }}
          className="mx-5 mt-4 flex items-center gap-3 rounded-[14px] px-4 py-3"
          style={{ background: '#E8F8EC', border: '1px solid rgba(52,199,89,0.25)' }}
        >
          <CheckCircle className="h-5 w-5 shrink-0" style={{ color: '#34C759' }} />
          <div>
            <p style={{ fontSize: '15px', fontWeight: 600, color: '#1A7A35' }}>
              Firmado por {deposit.resident_acknowledgment_name}
            </p>
            <p style={{ fontSize: '13px', color: '#5F7488' }}>{formatDate(deposit.resident_acknowledged_at)}</p>
          </div>
        </motion.div>
      )}

      {/* Details section */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.18 }}
        className="mt-5"
      >
        <p className="px-5 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
          Detalles
        </p>
        <div className="mx-5 rounded-[16px] bg-white px-5 overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          <InfoRow label="Contrato" value={deposit.contract_number ?? '—'} />
          {deposit.statement_sent_at && <InfoRow label="Estado de cuenta enviado" value={formatDate(deposit.statement_sent_at)} />}
          {deposit.notes && <InfoRow label="Notas" value={deposit.notes} />}
        </div>
      </motion.div>
    </div>
  );
}
