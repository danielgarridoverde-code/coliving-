'use client';

import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useOwnProfile, useResidentTimeline } from '@/features/residents/hooks';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

const ACTION_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  CONTRACT_SIGNED:    { label: 'Contrato firmado',       color: '#34C759', bg: '#E8F8EC' },
  CONTRACT_STARTED:   { label: 'Contrato iniciado',      color: '#34C759', bg: '#E8F8EC' },
  CONTRACT_FINISHED:  { label: 'Contrato finalizado',    color: '#636366', bg: '#F2F2F7' },
  PAYMENT_RECORDED:   { label: 'Pago registrado',        color: '#007AFF', bg: '#EBF3FF' },
  PAYMENT_OVERDUE:    { label: 'Pago vencido',           color: '#FF3B30', bg: '#FFF0EF' },
  WARNING_ISSUED:     { label: 'Advertencia emitida',    color: '#FF9500', bg: '#FFF5E6' },
  STRIKE_ISSUED:      { label: 'Strike registrado',      color: '#FF3B30', bg: '#FFF0EF' },
  TICKET_CREATED:     { label: 'Ticket creado',          color: '#5856D6', bg: '#F2F0FF' },
  TICKET_RESOLVED:    { label: 'Ticket resuelto',        color: '#34C759', bg: '#E8F8EC' },
  VISIT_REGISTERED:   { label: 'Visita registrada',      color: '#007AFF', bg: '#EBF3FF' },
  RESERVATION_MADE:   { label: 'Reserva realizada',      color: '#5856D6', bg: '#F2F0FF' },
  PROFILE_UPDATED:    { label: 'Perfil actualizado',     color: '#636366', bg: '#F2F2F7' },
  DEPOSIT_RETURNED:   { label: 'Depósito devuelto',      color: '#34C759', bg: '#E8F8EC' },
};

function humanize(action: string) {
  const cfg = ACTION_CONFIG[action];
  if (cfg) return cfg;
  const label = action.split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' ');
  return { label, color: '#636366', bg: '#F2F2F7' };
}

export default function PortalTimelinePage() {
  const { t } = useI18n();
  const profile = useOwnProfile();
  const residentId = profile.data?.resident.id ?? '';
  const timeline = useResidentTimeline(residentId);

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const events = timeline.data ?? [];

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
          Mi historial
        </h1>
        <p style={{ fontSize: '15px', color: '#636366', marginTop: '4px' }}>
          Actividad en tu estadía
        </p>
      </motion.div>

      {timeline.isLoading && (
        <div className="mt-6 space-y-3 px-5">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-14 rounded-[12px] animate-shimmer" />
          ))}
        </div>
      )}

      {!timeline.isLoading && events.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <Clock className="h-8 w-8" style={{ color: '#AEAEB2' }} />
          </div>
          <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>Sin actividad registrada</p>
          <p style={{ fontSize: '15px', color: '#636366' }}>
            Aquí aparecerán los eventos relevantes de tu estadía.
          </p>
        </div>
      )}

      {events.length > 0 && (
        <div className="mt-5 mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          {events.map((entry, idx) => {
            const cfg = humanize(entry.action);
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
                className="flex items-center gap-3 px-5 py-3.5 ios-row-sep"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                  style={{ background: cfg.bg }}
                >
                  <Clock className="h-4 w-4" style={{ color: cfg.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: '15px', fontWeight: 500, color: '#1C1C1E' }}>{cfg.label}</p>
                  <p style={{ fontSize: '13px', color: '#AEAEB2' }}>
                    {entry.entity_type.replace(/_/g, ' ').toLowerCase()} · {formatDate(entry.created_at)}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
