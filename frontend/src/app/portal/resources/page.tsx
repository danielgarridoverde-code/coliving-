'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarRange, X, ChevronDown } from 'lucide-react';
import { useSharedResources } from '@/features/properties/hooks';
import { useOwnProfile } from '@/features/residents/hooks';
import { useCancelReservation, useCreateReservation, useReservations } from '@/features/shared-resources/hooks';
import { ApiError } from '@/lib/api-client';
import type { Reservation } from '@/types/domain';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  RESERVED:   { label: 'Reservada',   bg: '#EBF3FF', text: '#007AFF' },
  ACTIVE:     { label: 'En uso',      bg: '#E8F8EC', text: '#1A7A35' },
  COMPLETED:  { label: 'Completada',  bg: '#F2F2F7', text: '#636366' },
  CANCELLED:  { label: 'Cancelada',   bg: '#FFF0EF', text: '#FF3B30' },
  EXPIRED:    { label: 'Expirada',    bg: '#F2F2F7', text: '#AEAEB2' },
  NO_SHOW:    { label: 'No asistió',  bg: '#FFF0EF', text: '#FF3B30' },
};

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
}

function ReservationRow({ reservation, idx }: { reservation: Reservation; idx: number }) {
  const { t } = useI18n();
  const cancel = useCancelReservation();
  const isCancellable = reservation.status === 'RESERVED' || reservation.status === 'ACTIVE';
  const cfg = STATUS_CONFIG[reservation.status] ?? STATUS_CONFIG.RESERVED;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="px-5 py-3.5 ios-row-sep"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: cfg.bg }}>
          <CalendarRange className="h-5 w-5" style={{ color: cfg.text }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p style={{ fontSize: '15px', fontWeight: 600, color: '#1C1C1E' }}>
              {reservation.resource_name ?? 'Recurso'}
            </p>
            <span
              className="rounded-full px-2.5 py-0.5 shrink-0"
              style={{ fontSize: '12px', fontWeight: 700, background: cfg.bg, color: cfg.text }}
            >
              {cfg.label}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#636366' }}>
            {reservation.resource_type ?? ''}
          </p>
          <p style={{ fontSize: '13px', color: '#8E8E93', marginTop: '2px' }}>
            {formatDateTime(reservation.start_time)} – {formatDateTime(reservation.end_time)}
          </p>
          {isCancellable && (
            <button
              onClick={() => cancel.mutate({ id: reservation.id, reason: 'CANCELLED' })}
              disabled={cancel.isPending}
              className="mt-2"
              style={{ fontSize: '13px', fontWeight: 600, color: '#FF3B30' }}
            >
              {cancel.isPending ? 'Cancelando…' : t('portal.resources.cancel')}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function PortalResourcesPage() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);
  const [resourceId, setResourceId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [showResPicker, setShowResPicker] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'upcoming' | 'past'>('upcoming');

  const profile = useOwnProfile();
  const reservations = useReservations();
  const resources = useSharedResources(profile.data?.resident.property_id ?? undefined);
  const createReservation = useCreateReservation();

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const now = new Date().toISOString();
  const allReservations = reservations.data ?? [];
  const upcoming = allReservations.filter(r => r.end_time >= now && r.status !== 'CANCELLED' && r.status !== 'EXPIRED');
  const past = allReservations.filter(r => r.end_time < now || r.status === 'CANCELLED' || r.status === 'EXPIRED');
  const shown = filterStatus === 'upcoming' ? upcoming : past;

  const selectedResource = (resources.data ?? []).find(r => r.id === resourceId);

  const handleCreate = () => {
    if (!resourceId || !startTime || !endTime) return;
    createReservation.mutate(
      { resource_id: resourceId, start_time: startTime, end_time: endTime },
      {
        onSuccess: () => {
          setShowForm(false);
          setResourceId(''); setStartTime(''); setEndTime('');
        },
      },
    );
  };

  return (
    <div className="ios-scroll pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2 flex items-end justify-between"
      >
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1C1C1E' }}>
            {t('portal.resources.title')}
          </h1>
          <p style={{ fontSize: '15px', color: '#636366', marginTop: '4px' }}>
            {t('portal.resources.description')}
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 rounded-full px-4 py-2"
          style={{ background: '#007AFF', fontSize: '15px', fontWeight: 600, color: '#fff' }}
        >
          {showForm ? <X className="h-4 w-4" /> : <CalendarRange className="h-4 w-4" />}
          {showForm ? 'Cerrar' : t('portal.resources.newBooking')}
        </motion.button>
      </motion.div>

      {/* New booking form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="overflow-hidden"
          >
            <div
              className="mx-5 mt-4 rounded-[16px] p-4"
              style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
            >
              <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E', marginBottom: '16px' }}>
                {t('portal.resources.newBooking')}
              </p>

              {/* Resource picker */}
              <div className="mb-3">
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#636366', marginBottom: '4px' }}>
                  {t('portal.resources.resource')} *
                </p>
                <button
                  onClick={() => setShowResPicker(v => !v)}
                  className="w-full flex items-center justify-between rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: selectedResource ? '#1C1C1E' : '#AEAEB2', borderColor: 'rgba(0,0,0,0.12)' }}
                >
                  <span>{selectedResource ? `${selectedResource.name} (${selectedResource.type})` : t('portal.resources.selectResource')}</span>
                  <ChevronDown className="h-4 w-4" style={{ color: '#AEAEB2' }} />
                </button>
                <AnimatePresence>
                  {showResPicker && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-1 overflow-hidden rounded-[10px] border"
                      style={{ borderColor: 'rgba(0,0,0,0.1)' }}
                    >
                      {(resources.data ?? []).map(r => (
                        <button
                          key={r.id}
                          onClick={() => { setResourceId(r.id); setShowResPicker(false); }}
                          className="w-full px-4 py-3 text-left ios-row-sep"
                          style={{ fontSize: '15px', fontWeight: resourceId === r.id ? 600 : 400, color: resourceId === r.id ? '#007AFF' : '#1C1C1E' }}
                        >
                          {r.name} · {r.type}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#636366', marginBottom: '4px' }}>{t('portal.resources.start')} *</p>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    className="w-full rounded-[10px] border px-3 py-2.5"
                    style={{ fontSize: '14px', color: '#1C1C1E', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                  />
                </div>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#636366', marginBottom: '4px' }}>{t('portal.resources.end')} *</p>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    className="w-full rounded-[10px] border px-3 py-2.5"
                    style={{ fontSize: '14px', color: '#1C1C1E', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                  />
                </div>
              </div>

              {createReservation.isError && (
                <p className="mb-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
                  {createReservation.error instanceof ApiError ? createReservation.error.message : t('portal.resources.bookingFailed')}
                </p>
              )}

              <button
                disabled={!resourceId || !startTime || !endTime || createReservation.isPending}
                onClick={handleCreate}
                className="w-full rounded-[12px] py-3 text-white"
                style={{ fontSize: '15px', fontWeight: 600, background: (!resourceId || !startTime || !endTime) ? '#AEAEB2' : '#007AFF' }}
              >
                {createReservation.isPending ? t('portal.resources.booking') : t('portal.resources.book')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter tabs */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.08 }}
        className="mx-5 mt-4 flex rounded-[12px] p-1"
        style={{ background: '#EFEFF4' }}
      >
        {(['upcoming', 'past'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilterStatus(f)}
            className="flex-1 rounded-[10px] py-2"
            style={{
              fontSize: '14px', fontWeight: 600,
              background: filterStatus === f ? '#fff' : 'transparent',
              color: filterStatus === f ? '#1C1C1E' : '#636366',
              boxShadow: filterStatus === f ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {f === 'upcoming' ? `Próximas (${upcoming.length})` : `Pasadas (${past.length})`}
          </button>
        ))}
      </motion.div>

      {/* List */}
      <div className="mt-4">
        {reservations.isLoading && (
          <div className="space-y-3 px-5">
            {[1,2].map(i => <div key={i} className="h-20 rounded-[12px] animate-shimmer" />)}
          </div>
        )}
        {reservations.isError && <ErrorState error={reservations.error} onRetry={() => reservations.refetch()} />}

        {!reservations.isLoading && shown.length === 0 && (
          <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
              <CalendarRange className="h-8 w-8" style={{ color: '#AEAEB2' }} />
            </div>
            <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>
              {filterStatus === 'upcoming' ? t('portal.resources.noBookings') : 'Sin reservas pasadas'}
            </p>
            <p style={{ fontSize: '15px', color: '#636366' }}>
              {filterStatus === 'upcoming' ? t('portal.resources.noBookingsDesc') : ''}
            </p>
          </div>
        )}

        {!reservations.isLoading && shown.length > 0 && (
          <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            {shown.map((r, i) => <ReservationRow key={r.id} reservation={r} idx={i} />)}
          </div>
        )}
      </div>
    </div>
  );
}
