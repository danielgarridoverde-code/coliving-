'use client';

import { useState } from 'react';
import { Phone, Mail, Globe, Plus, Edit2, Wrench, Star, X } from 'lucide-react';
import { useContractors, useCreateContractor, useUpdateContractor } from '@/features/acquisitions/hooks';
import type { Contractor } from '@/features/acquisitions/types';

const SPECIALTIES = [
  'General', 'Plomería', 'Electricidad', 'Techado', 'Estructura', 'HVAC',
  'Pisos', 'Pintura', 'Carpintería', 'Remodelación', 'Excavación', 'Otro',
];

function ContractorModal({
  contractor,
  onClose,
  onSave,
  saving,
}: {
  contractor?: Contractor;
  onClose: () => void;
  onSave: (data: Partial<Contractor>) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState({
    name: contractor?.name ?? '',
    specialty: contractor?.specialty ?? '',
    phone: contractor?.phone ?? '',
    email: contractor?.email ?? '',
    website: contractor?.website ?? '',
    notes: contractor?.notes ?? '',
    active: contractor?.active ?? true,
  });

  const inp = 'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm';
  const lbl = 'text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900">
          <h2 className="font-bold">{contractor ? 'Editar contratista' : 'Nuevo contratista'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className={lbl}>Nombre / empresa *</label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus placeholder="Mario Ulate Constructora S.A." />
          </div>
          <div>
            <label className={lbl}>Especialidad</label>
            <select className={inp} value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))}>
              <option value="">Sin especificar</option>
              {SPECIALTIES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Teléfono</label>
            <input className={inp} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+506 8888 0000" />
          </div>
          <div>
            <label className={lbl}>Email</label>
            <input type="email" className={inp} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="mario@example.com" />
          </div>
          <div>
            <label className={lbl}>Sitio web</label>
            <input className={inp} value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://..." />
          </div>
          <div>
            <label className={lbl}>Notas</label>
            <textarea rows={3} className={inp} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Buena reputación en plomería, precios razonables..." />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} className="w-4 h-4 rounded" />
            Activo (disponible para cotizaciones)
          </label>
        </div>
        <div className="flex gap-3 p-5 border-t border-gray-100 dark:border-gray-800">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm">Cancelar</button>
          <button
            onClick={() => onSave({
              name: form.name.trim(),
              specialty: form.specialty || undefined,
              phone: form.phone || undefined,
              email: form.email || undefined,
              website: form.website || undefined,
              notes: form.notes || undefined,
              active: form.active,
            })}
            disabled={!form.name.trim() || saving}
            className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium disabled:opacity-50"
          >
            {saving ? 'Guardando...' : contractor ? 'Actualizar' : 'Crear'}
          </button>
        </div>
      </div>
    </div>
  );
}

function StarRating({ rating }: { rating?: number | null }) {
  if (!rating) return null;
  const stars = Math.round(Number(rating));
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`w-3 h-3 ${i <= stars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
      ))}
      <span className="text-xs text-gray-500 ml-1">{Number(rating).toFixed(1)}</span>
    </div>
  );
}

function ContractorCard({ contractor, onEdit }: { contractor: Contractor; onEdit: (c: Contractor) => void }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, opacity: contractor.active ? 1 : 0.6 }}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="shrink-0 p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400">
            <Wrench className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 dark:text-white truncate">{contractor.name}</p>
            {contractor.specialty && <p className="text-xs text-gray-500">{contractor.specialty}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!contractor.active && (
            <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full">Inactivo</span>
          )}
          <button onClick={() => onEdit(contractor)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 space-y-1">
        {contractor.phone && (
          <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
            <Phone className="w-3 h-3 shrink-0" />
            <span>{contractor.phone}</span>
          </div>
        )}
        {contractor.email && (
          <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
            <Mail className="w-3 h-3 shrink-0" />
            <span className="truncate">{contractor.email}</span>
          </div>
        )}
      </div>

      {contractor.notes && (
        <p className="mt-2 text-xs text-gray-400 line-clamp-2">{contractor.notes}</p>
      )}
    </div>
  );
}

export default function ContractorsPage() {
  const { data: contractors = [], isLoading } = useContractors();
  const createContractor = useCreateContractor();
  const updateContractor = useUpdateContractor();

  const [modal, setModal] = useState<{ open: boolean; contractor?: Contractor }>({ open: false });
  const [filter, setFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const filtered = contractors
    .filter(c => showInactive || c.active)
    .filter(c => !filter || c.name.toLowerCase().includes(filter.toLowerCase()) || c.specialty?.toLowerCase().includes(filter.toLowerCase()));

  const active = filtered.filter(c => c.active);
  const inactive = filtered.filter(c => !c.active);

  const handleSave = (data: Partial<Contractor>) => {
    if (modal.contractor) {
      updateContractor.mutate(
        { id: modal.contractor.id, data },
        { onSuccess: () => setModal({ open: false }) }
      );
    } else {
      createContractor.mutate(data, { onSuccess: () => setModal({ open: false }) });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: '#1D1D1F', letterSpacing: '-.4px' }}>Directorio de Contratistas</h1>
          <p className="text-sm text-gray-500 mt-0.5">Proveedores de servicios para cotizaciones de remodelación</p>
        </div>
        <button
          onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Nuevo contratista
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="Buscar por nombre o especialidad..."
          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
        />
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} className="w-4 h-4 rounded" />
          Ver inactivos
        </label>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Cargando...</div>
      ) : contractors.length === 0 ? (
        <div className="text-center py-16">
          <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Sin contratistas aún</p>
          <p className="text-sm text-gray-400 mt-1">Agrega proveedores para solicitar cotizaciones desde la inspección</p>
          <button
            onClick={() => setModal({ open: true })}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
          >
            Agregar contratista
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Activos ({active.length})</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {active.map(c => <ContractorCard key={c.id} contractor={c} onEdit={c => setModal({ open: true, contractor: c })} />)}
              </div>
            </div>
          )}
          {showInactive && inactive.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Inactivos ({inactive.length})</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {inactive.map(c => <ContractorCard key={c.id} contractor={c} onEdit={c => setModal({ open: true, contractor: c })} />)}
              </div>
            </div>
          )}
          {filtered.length === 0 && filter && (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">Sin resultados para &ldquo;{filter}&rdquo;</p>
            </div>
          )}
        </div>
      )}

      {modal.open && (
        <ContractorModal
          contractor={modal.contractor}
          onClose={() => setModal({ open: false })}
          onSave={handleSave}
          saving={createContractor.isPending || updateContractor.isPending}
        />
      )}
    </div>
  );
}
