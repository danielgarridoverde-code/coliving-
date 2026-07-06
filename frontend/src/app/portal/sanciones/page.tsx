'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, ShieldX, DollarSign, ShieldCheck } from 'lucide-react';
import { formatDate, formatMoney } from '@/lib/utils';
import { useOwnProfile } from '@/features/residents/hooks';
import { useWarnings, useStrikes, useStrikeCount } from '@/features/compliance/hooks';
import { DetailSkeleton, ErrorState, ListSkeleton } from '@/components/data/query-states';
import type { Warning, Strike } from '@/types/compliance';
import type { Penalty } from '@/types/domain';

const PENALTY_STATUS: Record<string, { label: string; bg: string; text: string }> = {
  PENDING:  { label: 'Pendiente', bg: '#FFF5E6', text: '#FF9500' },
  PAID:     { label: 'Pagada',    bg: '#E8F8EC', text: '#1A7A35' },
  WAIVED:   { label: 'Condonada', bg: '#F2F2F7', text: '#5F7488' },
  DISPUTED: { label: 'En disputa', bg: '#F2F0FF', text: '#5856D6' },
};

/* ── Strike dots ── */
function StrikeDots({ count }: { count: number }) {
  return (
    <div className="flex gap-2">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="h-3 w-3 rounded-full"
          style={{
            background: i < count
              ? (count >= 3 ? '#FF3B30' : count >= 2 ? '#FF9500' : '#FFCC00')
              : '#E5E5EA',
            boxShadow: i < count ? '0 0 6px rgba(255,149,0,0.4)' : 'none',
          }}
        />
      ))}
    </div>
  );
}

/* ── Warning row ── */
function WarningRow({ warning, idx }: { warning: Warning; idx: number }) {
  const isActive = warning.is_active !== false;
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="flex items-start gap-3 px-4 py-3.5 ios-row-sep"
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full mt-0.5"
        style={{ background: isActive ? '#FFF5E6' : '#F2F2F7' }}
      >
        <AlertTriangle className="h-4 w-4" style={{ color: isActive ? '#FF9500' : '#8FA0B0' }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
            Nivel {warning.level} — {warning.rule_type ? warning.rule_type.replace(/_/g, ' ') : 'Aviso'}
          </p>
          {!isActive && (
            <span className="rounded-full px-2 py-0.5 shrink-0" style={{ fontSize: '11px', fontWeight: 700, background: '#F2F2F7', color: '#5F7488' }}>
              Expirado
            </span>
          )}
        </div>
        {warning.description && (
          <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>{warning.description}</p>
        )}
        {warning.rule_description && (
          <p style={{ fontSize: '12px', color: '#8FA0B0', marginTop: '2px' }}>{warning.rule_description}</p>
        )}
        <p style={{ fontSize: '12px', color: '#8FA0B0', marginTop: '4px' }}>
          {formatDate(warning.created_at)} · Expira {formatDate(warning.expires_at)}
        </p>
      </div>
    </motion.div>
  );
}

/* ── Strike row ── */
function StrikeRow({ strike, idx }: { strike: Strike; idx: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="flex items-start gap-3 px-4 py-3.5 ios-row-sep"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full mt-0.5" style={{ background: '#FFF0EF' }}>
        <ShieldX className="h-4 w-4" style={{ color: '#FF3B30' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
          {strike.rule_type ? strike.rule_type.replace(/_/g, ' ') : 'Sanción'}
          {strike.strike_count ? ` #${strike.strike_count}` : ''}
        </p>
        <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>{strike.reason}</p>
        <p style={{ fontSize: '12px', color: '#8FA0B0', marginTop: '4px' }}>
          {formatDate(strike.created_at)}
          {(strike.issued_by_first_name || strike.issued_by_last_name)
            ? ` · Por ${[strike.issued_by_first_name, strike.issued_by_last_name].filter(Boolean).join(' ')}`
            : ''}
        </p>
      </div>
    </motion.div>
  );
}

/* ── Penalty row ── */
function PenaltyRow({ penalty, idx }: { penalty: Penalty; idx: number }) {
  const cfg = PENALTY_STATUS[penalty.status] ?? PENALTY_STATUS.PENDING;
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="flex items-start gap-3 px-4 py-3.5 ios-row-sep"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full mt-0.5" style={{ background: cfg.bg }}>
        <DollarSign className="h-4 w-4" style={{ color: cfg.text }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
            {penalty.type.replace(/_/g, ' ')}
          </p>
          <span className="rounded-full px-2.5 py-0.5 shrink-0" style={{ fontSize: '12px', fontWeight: 700, background: cfg.bg, color: cfg.text }}>
            {cfg.label}
          </span>
        </div>
        <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>{penalty.reason}</p>
        <p style={{ fontSize: '14px', fontWeight: 600, color: '#1D1D1F', marginTop: '4px' }}>
          {formatMoney(penalty.amount)}
        </p>
        <p style={{ fontSize: '12px', color: '#8FA0B0', marginTop: '2px' }}>{formatDate(penalty.created_at)}</p>
      </div>
    </motion.div>
  );
}

export default function PortalSancionesPage() {
  const profile = useOwnProfile();
  const residentId = profile.data?.resident.id ?? '';

  const warnings = useWarnings(residentId || undefined);
  const strikes = useStrikes(residentId || undefined);
  const strikeCountQ = useStrikeCount(residentId);

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const { penalties } = profile.data;
  const strikeCount = strikeCountQ.data?.count ?? 0;
  const activeWarnings = (warnings.data ?? []).filter(w => w.is_active !== false);
  const allStrikes = strikes.data ?? [];
  const allPenalties = penalties ?? [];

  const allClear = strikeCount === 0 && activeWarnings.length === 0 && allPenalties.filter(p => p.status === 'PENDING').length === 0;

  return (
    <div className="ios-scroll pb-10">
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2"
      >
        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
          Sanciones
        </h1>
        <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
          Avisos, strikes y multas en tu cuenta
        </p>
      </motion.div>

      {/* ── Strike counter banner ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.06 }}
        className="mx-5 mt-4 rounded-[16px] p-4"
        style={{
          background: strikeCount >= 3 ? '#FFF0EF' : strikeCount > 0 ? '#FFF5E6' : '#F2F2F7',
          border: `1px solid ${strikeCount >= 3 ? 'rgba(255,59,48,0.2)' : strikeCount > 0 ? 'rgba(255,149,0,0.2)' : 'rgba(0,0,0,0.06)'}`,
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488' }}>Strikes activos</p>
            <p style={{ fontSize: '32px', fontWeight: 700, color: strikeCount >= 3 ? '#FF3B30' : strikeCount > 0 ? '#FF9500' : '#1D1D1F' }}>
              {strikeCount} / 3
            </p>
            {strikeCount >= 3 && (
              <p style={{ fontSize: '13px', color: '#FF3B30', marginTop: '2px' }}>
                Cuenta suspendida automáticamente
              </p>
            )}
            {strikeCount > 0 && strikeCount < 3 && (
              <p style={{ fontSize: '13px', color: '#FF9500', marginTop: '2px' }}>
                {3 - strikeCount} más causan suspensión
              </p>
            )}
            {strikeCount === 0 && (
              <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>Sin strikes — sigue así</p>
            )}
          </div>
          <StrikeDots count={strikeCount} />
        </div>
      </motion.div>

      {/* ── All clear state ── */}
      {allClear && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
          className="mt-10 flex flex-col items-center gap-3 px-8 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#E8F8EC' }}>
            <ShieldCheck className="h-8 w-8" style={{ color: '#34C759' }} />
          </div>
          <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>Todo en orden</p>
          <p style={{ fontSize: '15px', color: '#5F7488' }}>No tienes avisos activos ni multas pendientes.</p>
        </motion.div>
      )}

      {/* ── Warnings section ── */}
      {(warnings.isLoading || activeWarnings.length > 0) && (
        <>
          <p className="px-5 pt-6 pb-2" style={{ fontSize: '20px', fontWeight: 700, color: '#1D1D1F' }}>
            Avisos activos
          </p>
          {warnings.isLoading && <div className="px-5"><ListSkeleton rows={2} /></div>}
          {!warnings.isLoading && activeWarnings.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="mx-5 overflow-hidden rounded-[16px] bg-white"
              style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
            >
              {activeWarnings.map((w, i) => <WarningRow key={w.id} warning={w} idx={i} />)}
            </motion.div>
          )}
        </>
      )}

      {/* ── Strikes history ── */}
      {(strikes.isLoading || allStrikes.length > 0) && (
        <>
          <p className="px-5 pt-6 pb-2" style={{ fontSize: '20px', fontWeight: 700, color: '#1D1D1F' }}>
            Historial de strikes
          </p>
          {strikes.isLoading && <div className="px-5"><ListSkeleton rows={2} /></div>}
          {!strikes.isLoading && allStrikes.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="mx-5 overflow-hidden rounded-[16px] bg-white"
              style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
            >
              {allStrikes.map((s, i) => <StrikeRow key={s.id} strike={s} idx={i} />)}
            </motion.div>
          )}
        </>
      )}

      {/* ── Penalties ── */}
      {allPenalties.length > 0 && (
        <>
          <p className="px-5 pt-6 pb-2" style={{ fontSize: '20px', fontWeight: 700, color: '#1D1D1F' }}>
            Multas
          </p>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="mx-5 overflow-hidden rounded-[16px] bg-white"
            style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
          >
            {allPenalties.map((p, i) => <PenaltyRow key={p.id} penalty={p} idx={i} />)}
          </motion.div>
        </>
      )}

      {/* ── Expired warnings ── */}
      {!warnings.isLoading && (warnings.data ?? []).filter(w => w.is_active === false).length > 0 && (
        <>
          <p className="px-5 pt-6 pb-2" style={{ fontSize: '15px', fontWeight: 600, color: '#8FA0B0' }}>
            Avisos expirados
          </p>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="mx-5 overflow-hidden rounded-[16px] bg-white"
            style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', opacity: 0.7 }}
          >
            {(warnings.data ?? []).filter(w => w.is_active === false).map((w, i) => <WarningRow key={w.id} warning={w} idx={i} />)}
          </motion.div>
        </>
      )}
    </div>
  );
}
