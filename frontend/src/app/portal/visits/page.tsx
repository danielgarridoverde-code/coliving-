'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users2, Plus, X, Calendar, Phone, Car, LogIn } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useOwnProfile, useResidentVisits, useCreateResidentVisit } from '@/features/residents/hooks';
import type { ResidentVisit } from '@/features/residents/hooks';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  PENDING_APPROVAL: { label: 'Pendiente de aprobación', bg: '#FDF0EC', text: '#E07A5F' },
  APPROVED:         { label: 'Aprobada',                 bg: '#E8F8EC', text: '#1A7A35' },
  REJECTED:         { label: 'No aprobada',              bg: '#FFF0EF', text: '#FF3B30' },
  REGISTERED:       { label: 'Esperada',                 bg: '#EBF3FF', text: '#0071E3' },
  ARRIVED:          { label: 'En edificio',               bg: '#E8F8EC', text: '#1A7A35' },
  DEPARTED:         { label: 'Salió',                    bg: '#F2F2F7', text: '#5F7488' },
  CANCELLED:        { label: 'Cancelada',                bg: '#FFF0EF', text: '#FF3B30' },
};

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: '#F2F2F7', text: '#5F7488' };
  return (
    <span
      className="rounded-full px-2.5 py-0.5 shrink-0"
      style={{ fontSize: '12px', fontWeight: 700, background: cfg.bg, color: cfg.text }}
    >
      {cfg.label}
    </span>
  );
}

function VisitCard({ visit, idx }: { visit: ResidentVisit; idx: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.05 }}
      className="flex items-start gap-3 px-5 py-3.5 ios-row-sep"
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ background: '#EBF3FF' }}
      >
        <Users2 className="h-5 w-5" style={{ color: '#0071E3' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold" style={{ fontSize: '15px', color: '#1D1D1F' }}>{visit.visitor_name}</p>
        <div className="flex flex-wrap gap-x-3 mt-1">
          <span className="flex items-center gap-1" style={{ fontSize: '13px', color: '#5F7488' }}>
            <Calendar className="h-3 w-3" />
            {formatDate(visit.scheduled_at)}
          </span>
          {visit.phone && (
            <span className="flex items-center gap-1" style={{ fontSize: '13px', color: '#5F7488' }}>
              <Phone className="h-3 w-3" />
              {visit.phone}
            </span>
          )}
          {visit.vehicle && (
            <span className="flex items-center gap-1" style={{ fontSize: '13px', color: '#5F7488' }}>
              <Car className="h-3 w-3" />
              {visit.vehicle}{visit.plate ? ` · ${visit.plate}` : ''}
            </span>
          )}
        </div>
        {visit.checkin_at && (
          <p style={{ fontSize: '12px', color: '#34C759', marginTop: '2px' }}>
            Ingresó {formatDate(visit.checkin_at)}
          </p>
        )}
      </div>
      <StatusPill status={visit.status} />
    </motion.div>
  );
}

export default function PortalVisitsPage() {
  const { t } = useI18n();
  const profile = useOwnProfile();
  const residentId = profile.data?.resident.id ?? '';
  const visitsQuery = useResidentVisits(residentId);
  const createVisit = useCreateResidentVisit(residentId);

  const [showForm, setShowForm] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduled, setScheduled] = useState('');
  const [hasVehicle, setHasVehicle] = useState(false);
  const [vehicle, setVehicle] = useState('');
  const [plate, setPlate] = useState('');
  const [needsParking, setNeedsParking] = useState(false);
  const [acceptsResponsibility, setAcceptsResponsibility] = useState(false);

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const visits = visitsQuery.data ?? [];
  const ACTIVE_STATUSES = new Set(['PENDING_APPROVAL', 'APPROVED', 'REGISTERED']);
  const upcoming = visits.filter(v => ACTIVE_STATUSES.has(v.status));
  const past = visits.filter(v => !ACTIVE_STATUSES.has(v.status));

  const resetForm = () => {
    setShowForm(false);
    setVisitorName(''); setPhone(''); setScheduled('');
    setHasVehicle(false); setVehicle(''); setPlate('');
    setNeedsParking(false); setAcceptsResponsibility(false);
  };

  const canSubmit = visitorName.trim() && scheduled && (!hasVehicle || plate.trim()) && acceptsResponsibility;

  const handleCreate = () => {
    if (!canSubmit) return;
    createVisit.mutate(
      {
        visitor_name: visitorName.trim(),
        phone: phone || undefined,
        scheduled_at: scheduled,
        vehicle: hasVehicle ? (vehicle.trim() || undefined) : undefined,
        plate: hasVehicle ? plate.trim() : undefined,
      },
      { onSuccess: resetForm },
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
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
            Mis visitas
          </h1>
          <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
            Registra a tus visitantes
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 rounded-full px-4 py-2"
          style={{ background: '#0071E3', fontSize: '15px', fontWeight: 600, color: '#fff' }}
        >
          <Plus className="h-4 w-4" />
          Registrar
        </motion.button>
      </motion.div>

      {/* New visit form */}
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
              <div className="flex items-center justify-between mb-4">
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>Nueva visita</p>
                <button
                  onClick={resetForm}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background: '#E5E5EA' }}
                >
                  <X className="h-4 w-4" style={{ color: '#3A3A3C' }} />
                </button>
              </div>

              <div className="space-y-3">
                {/* Visitor name */}
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>
                    Nombre del visitante *
                  </p>
                  <input
                    className="w-full rounded-[10px] border px-3 py-2.5"
                    style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                    placeholder="Nombre completo"
                    value={visitorName}
                    onChange={e => setVisitorName(e.target.value)}
                  />
                </div>

                {/* Phone + datetime */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Teléfono</p>
                    <input
                      className="w-full rounded-[10px] border px-3 py-2.5"
                      style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                      placeholder="+52 55…"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Fecha y hora *</p>
                    <input
                      type="datetime-local"
                      className="w-full rounded-[10px] border px-3 py-2.5"
                      style={{ fontSize: '14px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                      value={scheduled}
                      onChange={e => setScheduled(e.target.value)}
                    />
                  </div>
                </div>

                {/* Vehicle toggle */}
                <label
                  className="flex items-center justify-between rounded-[12px] px-3 py-3 cursor-pointer"
                  style={{ background: '#F2F2F7' }}
                >
                  <div className="flex items-center gap-2">
                    <Car className="h-4 w-4" style={{ color: '#5F7488' }} />
                    <span style={{ fontSize: '15px', color: '#1D1D1F' }}>Viene en vehículo</span>
                  </div>
                  <div
                    className="relative h-6 w-11 rounded-full transition-colors"
                    style={{ background: hasVehicle ? '#34C759' : '#E5E5EA' }}
                    onClick={() => { setHasVehicle(v => !v); if (hasVehicle) { setVehicle(''); setPlate(''); setNeedsParking(false); } }}
                  >
                    <div
                      className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
                      style={{ transform: hasVehicle ? 'translateX(20px)' : 'translateX(2px)' }}
                    />
                  </div>
                </label>

                {/* Vehicle fields */}
                <AnimatePresence>
                  {hasVehicle && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className="overflow-hidden space-y-3"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Vehículo (marca/modelo)</p>
                          <input
                            className="w-full rounded-[10px] border px-3 py-2.5"
                            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                            placeholder="ej. Toyota Corolla"
                            value={vehicle}
                            onChange={e => setVehicle(e.target.value)}
                          />
                        </div>
                        <div>
                          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Placa *</p>
                          <input
                            className="w-full rounded-[10px] border px-3 py-2.5"
                            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: plate.trim() ? 'rgba(0,0,0,0.12)' : 'rgba(255,59,48,0.4)', outline: 'none', textTransform: 'uppercase' }}
                            placeholder="ABC-1234"
                            value={plate}
                            onChange={e => setPlate(e.target.value.toUpperCase())}
                          />
                        </div>
                      </div>

                      {/* Parking */}
                      <label
                        className="flex items-center justify-between rounded-[12px] px-3 py-3 cursor-pointer"
                        style={{ background: '#F2F2F7' }}
                      >
                        <span style={{ fontSize: '15px', color: '#1D1D1F' }}>Requiere estacionamiento</span>
                        <input
                          type="checkbox"
                          checked={needsParking}
                          onChange={e => setNeedsParking(e.target.checked)}
                          className="h-5 w-5 rounded accent-blue-500"
                        />
                      </label>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Legal responsibility */}
                <div
                  className="rounded-[12px] p-3"
                  style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.25)' }}
                >
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#FF9500', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                    Declaración de responsabilidad
                  </p>
                  <p style={{ fontSize: '12px', color: '#3A3A3C', lineHeight: '1.6' }}>
                    El suscrito residente declara bajo protesta de decir verdad que autoriza expresamente la visita señalada, y asume de manera solidaria e irrestricta la plena responsabilidad civil y económica por cualquier daño, perjuicio, pérdida o menoscabo que el visitante autorizado cause a las instalaciones, áreas comunes, bienes, equipos o a cualquier tercero dentro de las dependencias de la propiedad, obligándose a responder por dichos daños de forma inmediata a simple requerimiento de la administración, sin necesidad de resolución judicial previa.
                  </p>
                  <label className="flex items-start gap-2.5 mt-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptsResponsibility}
                      onChange={e => setAcceptsResponsibility(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-orange-500"
                    />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1D1D1F' }}>
                      Acepto y asumo toda la responsabilidad por los daños que pueda causar mi visita
                    </span>
                  </label>
                </div>
              </div>

              {createVisit.isError && (
                <p className="mt-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
                  No se pudo registrar la visita. Intenta de nuevo.
                </p>
              )}

              <button
                disabled={!canSubmit || createVisit.isPending}
                onClick={handleCreate}
                className="mt-4 w-full rounded-[12px] py-3 text-white"
                style={{
                  fontSize: '15px', fontWeight: 600,
                  background: !canSubmit ? '#8FA0B0' : '#0071E3',
                }}
              >
                {createVisit.isPending ? 'Guardando…' : 'Registrar visita'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visit lists */}
      {visitsQuery.isLoading && (
        <div className="mt-6 space-y-3 px-5">
          {[1,2,3].map(i => (
            <div key={i} className="h-16 rounded-[12px] animate-shimmer" />
          ))}
        </div>
      )}

      {!visitsQuery.isLoading && visits.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#EBF3FF' }}>
            <Users2 className="h-8 w-8" style={{ color: '#0071E3' }} />
          </div>
          <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>Sin visitas registradas</p>
          <p style={{ fontSize: '15px', color: '#5F7488' }}>
            Registra a tus visitantes para que el equipo esté al tanto de quién llega.
          </p>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="mt-5">
          <p className="px-5 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
            Próximas ({upcoming.length})
          </p>
          <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            {upcoming.map((v, i) => <VisitCard key={v.id} visit={v} idx={i} />)}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-5">
          <p className="px-5 mb-1" style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
            Historial ({past.length})
          </p>
          <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            {past.map((v, i) => <VisitCard key={v.id} visit={v} idx={i} />)}
          </div>
        </div>
      )}
    </div>
  );
}
