'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarRange, Clock, Users2, CalendarDays, X, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatMoney } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useOwnProfile } from '@/features/residents/hooks';
import {
  usePropertyAmenities,
  useCreateDayBooking,
  useAmenityBookings,
  useCancelDayBooking,
} from '@/features/amenities/hooks';
import type { PropertyAmenity, AmenityDayBooking } from '@/types/domain';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

function formatBookingDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-MX', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

function formatTime(t?: string | null) {
  return t ? t.slice(0, 5) : null;
}

const ACCESS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  LIBRE: { label: 'Acceso libre',     color: '#34C759', bg: '#E8F8EC' },
  DIA:   { label: 'Reservar por día', color: '#0071E3', bg: '#EBF3FF' },
  HORA:  { label: 'Reservar por hora', color: '#5856D6', bg: '#F2F0FF' },
};

function BookingSheet({
  amenity,
  onClose,
}: {
  amenity: PropertyAmenity;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const create = useCreateDayBooking(amenity.id);
  const minDate = new Date().toISOString().split('T')[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed inset-x-0 bottom-0 z-50 rounded-t-[24px] bg-white p-5 pb-8"
      style={{ boxShadow: '0 -4px 20px rgba(0,0,0,0.12)' }}
    >
      <div className="mx-auto mb-4 h-1 w-10 rounded-full" style={{ background: '#E5E5EA' }} />
      <div className="flex items-center justify-between mb-5">
        <p style={{ fontSize: '20px', fontWeight: 700, color: '#1D1D1F' }}>Reservar {amenity.name}</p>
        <button onClick={onClose} aria-label="Cerrar"
          style={{ width: 44, height: 44, margin: '-10px -12px -10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <X className="h-5 w-5" style={{ color: '#8FA0B0' }} />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '6px' }}>Fecha *</p>
          <input
            type="date"
            min={minDate}
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
          />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '6px' }}>Notas (opcional)</p>
          <input
            placeholder="Comentarios…"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
          />
        </div>
      </div>

      {amenity.deposit_required && amenity.deposit_amount != null && (
        <div className="mt-4 rounded-[12px] px-4 py-3" style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.25)' }}>
          <p style={{ fontSize: '13px', color: '#FF9500' }}>
            Requiere depósito de {formatMoney(amenity.deposit_amount)}{amenity.deposit_policy ? ` · ${amenity.deposit_policy}` : ''}
          </p>
        </div>
      )}

      {create.isError && (
        <p className="mt-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
          {create.error instanceof ApiError ? create.error.message : 'No se pudo crear la reserva'}
        </p>
      )}

      <button
        disabled={!date || create.isPending}
        onClick={() => create.mutate({ booking_date: date, notes: notes || undefined }, { onSuccess: onClose })}
        className="mt-5 w-full rounded-[14px] py-3.5 text-white"
        style={{ fontSize: '17px', fontWeight: 600, background: !date ? '#8FA0B0' : '#0071E3' }}
      >
        {create.isPending ? 'Reservando…' : 'Confirmar reserva'}
      </button>
    </motion.div>
  );
}

function AmenityCard({ amenity, idx }: { amenity: PropertyAmenity; idx: number }) {
  const { t } = useI18n();
  const [bookingOpen, setBookingOpen] = useState(false);
  const { data: bookings } = useAmenityBookings(amenity.id);
  const cancel = useCancelDayBooking(amenity.id);

  const open = formatTime(amenity.opening_time);
  const close = formatTime(amenity.closing_time);
  const access = ACCESS_CONFIG[amenity.access_type] ?? ACCESS_CONFIG.LIBRE;
  const upcoming = (bookings ?? []).filter(
    b => b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && b.booking_date >= new Date().toISOString().split('T')[0],
  );

  const AccessIcon = amenity.access_type === 'DIA' ? CalendarDays : amenity.access_type === 'HORA' ? Clock : Users2;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.06 }}
        className="mx-5 rounded-[16px] bg-white overflow-hidden"
        style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', marginTop: '12px' }}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                style={{ background: access.bg }}
              >
                <AccessIcon className="h-5 w-5" style={{ color: access.color }} />
              </div>
              <div>
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>{amenity.name}</p>
                {(open || close) && (
                  <p style={{ fontSize: '13px', color: '#5F7488' }}>
                    <Clock className="inline h-3 w-3 mr-0.5" />
                    {open && close ? `${open} – ${close}` : open ?? close}
                  </p>
                )}
              </div>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 shrink-0 mt-0.5"
              style={{ fontSize: '12px', fontWeight: 700, background: access.bg, color: access.color }}
            >
              {access.label}
            </span>
          </div>

          {amenity.description && (
            <p className="mt-2" style={{ fontSize: '14px', color: '#5F7488' }}>{amenity.description}</p>
          )}
        </div>

        {/* My bookings */}
        {upcoming.length > 0 && (
          <div className="border-t px-5 py-3" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
            <p style={{ fontSize: '12px', fontWeight: 600, color: '#8FA0B0', textTransform: 'uppercase', letterSpacing: '0.3px', marginBottom: '6px' }}>
              Mis reservas
            </p>
            {upcoming.map((b: AmenityDayBooking) => (
              <div key={b.id} className="flex items-center justify-between py-1">
                <p style={{ fontSize: '14px', color: '#1D1D1F' }}>{formatBookingDate(b.booking_date)}</p>
                <button
                  onClick={() => cancel.mutate(b.id)}
                  disabled={cancel.isPending}
                  style={{ fontSize: '13px', fontWeight: 600, color: '#FF3B30' }}
                >
                  Cancelar
                </button>
              </div>
            ))}
          </div>
        )}

        {/* CTA */}
        {amenity.access_type === 'DIA' && (
          <div className="border-t px-5 py-3" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setBookingOpen(true)}
              className="w-full rounded-[12px] py-3"
              style={{ background: '#0071E3', fontSize: '15px', fontWeight: 600, color: '#fff' }}
            >
              Reservar un día
            </motion.button>
          </div>
        )}

        {amenity.access_type === 'HORA' && (
          <div className="border-t px-5 py-3" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
            <Link href="/portal/resources">
              <motion.div
                whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-2 w-full rounded-[12px] py-3"
                style={{ background: '#F2F2F7', fontSize: '15px', fontWeight: 600, color: '#0071E3' }}
              >
                Reservar por hora
                <ChevronRight className="h-4 w-4" />
              </motion.div>
            </Link>
          </div>
        )}

        {amenity.access_type === 'LIBRE' && (
          <div className="border-t px-5 py-3" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
            <p style={{ fontSize: '14px', color: '#34C759', fontWeight: 600 }}>
              Acceso libre sin reserva
            </p>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {bookingOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black"
              onClick={() => setBookingOpen(false)}
            />
            <BookingSheet amenity={amenity} onClose={() => setBookingOpen(false)} />
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default function PortalAmenitiesPage() {
  const { t } = useI18n();
  const profile = useOwnProfile();
  const propertyId = profile.data?.resident.property_id ?? undefined;
  const amenities = usePropertyAmenities(propertyId);

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) {
    return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  }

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
          {t('portal.amenities.title')}
        </h1>
        <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
          {t('portal.amenities.description')}
        </p>
      </motion.div>

      {amenities.isLoading && (
        <div className="mt-4 space-y-3 px-5">
          {[1,2,3].map(i => <div key={i} className="h-32 rounded-[16px] animate-shimmer" />)}
        </div>
      )}

      {amenities.isError && <ErrorState error={amenities.error} onRetry={() => amenities.refetch()} />}

      {!amenities.isLoading && !amenities.isError && (amenities.data?.length ?? 0) === 0 && (
        <div className="mt-16 flex flex-col items-center gap-3 px-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <CalendarRange className="h-8 w-8" style={{ color: '#8FA0B0' }} />
          </div>
          <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>{t('portal.amenities.noAmenities')}</p>
          <p style={{ fontSize: '15px', color: '#5F7488' }}>{t('portal.amenities.noAmenitiesDesc')}</p>
        </div>
      )}

      {amenities.data?.map((amenity, i) => (
        <AmenityCard key={amenity.id} amenity={amenity} idx={i} />
      ))}
    </div>
  );
}
