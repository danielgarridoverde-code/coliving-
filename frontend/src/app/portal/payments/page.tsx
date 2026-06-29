'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Receipt, CheckCircle, AlertCircle, Clock, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatMoney } from '@/lib/utils';
import { useOwnProfile } from '@/features/residents/hooks';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

const OBL_STATUS: Record<string, { label: string; bg: string; text: string; icon: React.ReactNode }> = {
  PENDING: {
    label: 'Pendiente',
    bg: '#FFF5E6', text: '#FF9500',
    icon: <Clock className="h-4 w-4" style={{ color: '#FF9500' }} />,
  },
  OVERDUE: {
    label: 'Vencido',
    bg: '#FFF0EF', text: '#FF3B30',
    icon: <AlertCircle className="h-4 w-4" style={{ color: '#FF3B30' }} />,
  },
  PAID: {
    label: 'Pagado',
    bg: '#E8F8EC', text: '#1A7A35',
    icon: <CheckCircle className="h-4 w-4" style={{ color: '#34C759' }} />,
  },
};

const TABS = ['Cobros', 'Historial'] as const;
type Tab = typeof TABS[number];

export default function PortalPaymentsPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useOwnProfile();
  const [tab, setTab] = useState<Tab>('Cobros');

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => refetch()} />;

  const { contracts, payment_obligations, payments } = data;
  const contractNumbers = new Map(contracts.map((c) => [c.id, c.contract_number]));

  const obligations = [...payment_obligations].sort(
    (a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime(),
  );
  const history = [...payments].sort(
    (a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime(),
  );

  const overdueCount = obligations.filter(o => o.status === 'OVERDUE').length;

  return (
    <div className="ios-scroll pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2"
      >
        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1C1C1E' }}>
          Pagos
        </h1>
        <p style={{ fontSize: '15px', color: '#636366', marginTop: '4px' }}>
          Cobros de renta e historial
        </p>
      </motion.div>

      {/* Overdue alert */}
      {overdueCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.05 }}
          className="mx-5 mt-4 flex items-center gap-3 rounded-[14px] px-4 py-3"
          style={{ background: '#FFF0EF', border: '1px solid rgba(255,59,48,0.2)' }}
        >
          <AlertCircle className="h-5 w-5 shrink-0" style={{ color: '#FF3B30' }} />
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#FF3B30' }}>
            {overdueCount} cobro{overdueCount !== 1 ? 's' : ''} vencido{overdueCount !== 1 ? 's' : ''}
          </p>
        </motion.div>
      )}

      {/* Deposit quick-link */}
      <Link href="/portal/deposito">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.08 }}
          className="mx-5 mt-3 flex items-center gap-3 rounded-[14px] px-4 py-3"
          style={{ background: '#F2F2F7', border: '1px solid rgba(0,0,0,0.06)' }}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: '#E5E5EA' }}>
            <CreditCard className="h-4 w-4" style={{ color: '#636366' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: '15px', fontWeight: 600, color: '#1C1C1E' }}>Depósito de garantía</p>
            <p style={{ fontSize: '13px', color: '#636366' }}>Ver estado y detalles</p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0" style={{ color: '#AEAEB2' }} />
        </motion.div>
      </Link>

      {/* Tab selector */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
        className="mx-5 mt-5 flex rounded-[12px] p-1"
        style={{ background: '#EFEFF4' }}
      >
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 rounded-[10px] py-2"
            style={{
              fontSize: '14px', fontWeight: 600,
              background: tab === t ? '#fff' : 'transparent',
              color: tab === t ? '#1C1C1E' : '#636366',
              boxShadow: tab === t ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {t}
          </button>
        ))}
      </motion.div>

      {/* Tab content */}
      <div className="mt-4">
        {tab === 'Cobros' && (
          <>
            {obligations.length === 0 ? (
              <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
                  <Receipt className="h-8 w-8" style={{ color: '#AEAEB2' }} />
                </div>
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>Sin cobros</p>
                <p style={{ fontSize: '15px', color: '#636366' }}>Los cobros de renta aparecerán aquí.</p>
              </div>
            ) : (
              <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                {obligations.map((o, idx) => {
                  const cfg = OBL_STATUS[o.status] ?? OBL_STATUS.PENDING;
                  return (
                    <motion.div
                      key={o.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className="flex items-center gap-3 px-5 py-3.5 ios-row-sep"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                        style={{ background: cfg.bg }}
                      >
                        {cfg.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p style={{ fontSize: '17px', fontWeight: 700, color: '#1C1C1E' }}>
                          {formatMoney(o.amount_due)}
                        </p>
                        <p style={{ fontSize: '13px', color: '#636366' }}>
                          Vence {formatDate(o.due_date)}
                          {contractNumbers.get(o.contract_id) ? ` · ${contractNumbers.get(o.contract_id)}` : ''}
                        </p>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 shrink-0"
                        style={{ fontSize: '12px', fontWeight: 700, background: cfg.bg, color: cfg.text }}
                      >
                        {cfg.label}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'Historial' && (
          <>
            {history.length === 0 ? (
              <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
                  <Receipt className="h-8 w-8" style={{ color: '#AEAEB2' }} />
                </div>
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>Sin pagos aún</p>
                <p style={{ fontSize: '15px', color: '#636366' }}>Los pagos confirmados aparecerán aquí.</p>
              </div>
            ) : (
              <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                {history.map((p, idx) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex items-center gap-3 px-5 py-3.5 ios-row-sep"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{ background: '#E8F8EC' }}
                    >
                      <CheckCircle className="h-5 w-5" style={{ color: '#34C759' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ fontSize: '17px', fontWeight: 700, color: '#1C1C1E' }}>
                        {formatMoney(p.amount)}
                      </p>
                      <p style={{ fontSize: '13px', color: '#636366' }}>
                        {formatDate(p.payment_date)} · {p.method}
                        {contractNumbers.get(p.contract_id) ? ` · ${contractNumbers.get(p.contract_id)}` : ''}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 shrink-0"
                      style={{ fontSize: '12px', fontWeight: 700, background: '#E8F8EC', color: '#1A7A35' }}
                    >
                      Confirmado
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
