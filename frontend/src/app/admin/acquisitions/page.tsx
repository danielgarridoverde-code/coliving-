'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Home, Building2, Truck, MoreHorizontal, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAcquisitions, useCreateAcquisition, useDeleteAcquisition } from '@/features/acquisitions/hooks';
import type { Acquisition, AcquisitionType } from '@/features/acquisitions/types';
import { computeFinancials, STATUS_LABELS, DECISION_COLORS } from '@/features/acquisitions/types';

const TYPE_ICONS: Record<AcquisitionType, React.ReactNode> = {
  CASA: <Home className="w-4 h-4" />,
  MOBILE_HOME: <Truck className="w-4 h-4" />,
  MULTIFAMILY: <Building2 className="w-4 h-4" />,
  OTRO: <Building2 className="w-4 h-4" />,
};

const TYPE_LABELS: Record<AcquisitionType, string> = {
  CASA: 'Casa',
  MOBILE_HOME: 'Mobile Home',
  MULTIFAMILY: 'Multifamiliar',
  OTRO: 'Otro',
};

function AcquisitionCard({ acq }: { acq: Acquisition }) {
  const router = useRouter();
  const deleteAcq = useDeleteAcquisition();

  const price = Number(acq.negotiated_price ?? acq.asking_price ?? 0);
  const capRate = acq.financing ? (() => {
    const fin = computeFinancials(acq);
    return fin?.cap_rate ?? null;
  })() : null;

  const decisionColor = acq.decision ? DECISION_COLORS[acq.decision] : undefined;

  return (
    <div
      style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, cursor: 'pointer', transition: 'box-shadow 0.2s' }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,.10)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,.06)')}
      onClick={() => router.push(`/admin/acquisitions/${acq.id}`)}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="shrink-0 p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
            {TYPE_ICONS[acq.acquisition_type]}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-white truncate">{acq.name}</h3>
            {acq.city && <p className="text-xs text-gray-500 truncate">{acq.city}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {acq.decision && (
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ background: `${decisionColor}22`, color: decisionColor }}
            >
              {acq.decision}
            </span>
          )}
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
            {STATUS_LABELS[acq.status]}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Precio pedido</p>
          <p className="font-semibold text-gray-900 dark:text-white">
            {price > 0 ? `$${price.toLocaleString('en')}` : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Cap Rate est.</p>
          <p className={`font-semibold ${capRate === null ? 'text-gray-400' : capRate >= 8 ? 'text-green-600' : capRate >= 5 ? 'text-yellow-600' : 'text-red-600'}`}>
            {capRate !== null ? `${capRate.toFixed(1)}%` : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Tipo</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">{TYPE_LABELS[acq.acquisition_type]}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Financiamiento</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">{acq.loan_type ?? '—'}</p>
        </div>
      </div>

      {Number(acq.blocks_count ?? acq.blocks_purchase_count ?? 0) > 0 && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          {acq.blocks_count ?? acq.blocks_purchase_count} ítem(s) bloqueante(s) de inspección
        </div>
      )}
    </div>
  );
}

export default function AcquisitionsPage() {
  const { data: acquisitions = [], isLoading } = useAcquisitions();
  const createAcq = useCreateAcquisition();
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<AcquisitionType>('CASA');
  const [newCity, setNewCity] = useState('');
  const [newPrice, setNewPrice] = useState('');

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const acq = await createAcq.mutateAsync({
      name: newName.trim(),
      acquisition_type: newType,
      city: newCity || undefined,
      asking_price: newPrice ? Number(newPrice) : undefined,
    });
    setShowNew(false);
    setNewName(''); setNewType('CASA'); setNewCity(''); setNewPrice('');
    router.push(`/admin/acquisitions/${acq.id}`);
  };

  const active = acquisitions.filter(a => !['ACQUIRED','REJECTED','DISCARDED'].includes(a.status));
  const closed = acquisitions.filter(a => ['ACQUIRED','REJECTED','DISCARDED'].includes(a.status));

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1D1D1F', letterSpacing: '-.5px' }}>Módulo Adquisiciones</h1>
          <p className="text-sm text-gray-500 mt-0.5">Análisis pre-compra de propiedades</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Nueva evaluación
        </button>
      </div>

      {/* New acquisition dialog */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">Nueva propiedad a evaluar</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Nombre / referencia *</label>
                <input
                  autoFocus
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="ej. Casa Barrio Amón, San José"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Tipo de propiedad</label>
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as AcquisitionType)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                >
                  <option value="CASA">Casa</option>
                  <option value="MOBILE_HOME">Mobile Home</option>
                  <option value="MULTIFAMILY">Multifamiliar</option>
                  <option value="OTRO">Otro</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Ciudad</label>
                  <input
                    value={newCity}
                    onChange={e => setNewCity(e.target.value)}
                    placeholder="San José"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">Precio pedido ($)</label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={e => setNewPrice(e.target.value)}
                    placeholder="250000"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => { setShowNew(false); setNewName(''); }}
                className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!newName.trim() || createAcq.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {createAcq.isPending ? 'Creando...' : 'Crear y analizar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Cargando...</div>
      ) : acquisitions.length === 0 ? (
        <div className="text-center py-16">
          <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Sin evaluaciones aún</p>
          <p className="text-sm text-gray-400 mt-1">Agrega tu primera propiedad para analizar</p>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">En proceso</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {active.map(a => <AcquisitionCard key={a.id} acq={a} />)}
              </div>
            </div>
          )}
          {closed.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Historial</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {closed.map(a => <AcquisitionCard key={a.id} acq={a} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
