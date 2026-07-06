'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Car, ChevronDown, ChevronRight, Download, FileText, Mail, Pencil, Phone, Plus, Home, ShieldAlert, Trash2, User, X, PenLine, Users2, BookOpen,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { RESIDENT_DOCUMENT_CATEGORIES } from '@/features/residents/api';
import {
  useCreateEmergencyContact,
  useCreateVehicle,
  useDeleteEmergencyContact,
  useDeleteVehicle,
  useDocuments,
  useEmergencyContacts,
  useOwnProfile,
  useUpdateEmergencyContact,
  useUpdateVehicle,
  useUploadDocument,
  useVehicles,
} from '@/features/residents/hooks';
import { DetailSkeleton, ErrorState, ListSkeleton } from '@/components/data/query-states';
import type { EmergencyContact, Vehicle } from '@/types/domain';

const DOC_CATEGORY_LABELS: Record<string, string> = {
  GOVERNMENT_ID:           'Identificación oficial',
  PASSPORT:                'Pasaporte',
  VISA:                    'Visa',
  PROOF_OF_INCOME:         'Comprobante de ingresos',
  INSURANCE:               'Seguro',
  EMERGENCY_DOCUMENTATION: 'Documentación emergencia',
  UNCATEGORIZED:           'Sin categoría',
};

const STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  ACTIVE:      { bg: '#E8F8EC', text: '#1A7A35', label: 'Activo' },
  INACTIVE:    { bg: '#F2F2F7', text: '#5F7488', label: 'Inactivo' },
  PENDING:     { bg: '#FFF5E6', text: '#FF9500', label: 'Pendiente' },
  SUSPENDED:   { bg: '#FFF0EF', text: '#FF3B30', label: 'Suspendido' },
};

/* ── Bottom-sheet backdrop ── */
function Backdrop({ onDismiss }: { onDismiss: () => void }) {
  return (
    <motion.div
      key="backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.45 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black z-40"
      style={{ touchAction: 'none' }}
      onClick={onDismiss}
    />
  );
}

/* ── Contact sheet ── */
function ContactSheet({
  residentId,
  contact,
  onClose,
}: {
  residentId: string;
  contact?: EmergencyContact;
  onClose: () => void;
}) {
  const [name, setName] = useState(contact?.name ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [relationship, setRelationship] = useState(contact?.relationship ?? '');
  const [isPrimary, setIsPrimary] = useState(contact?.is_primary ?? false);
  const create = useCreateEmergencyContact(residentId);
  const update = useUpdateEmergencyContact(residentId);
  const mutation = contact ? update : create;

  const handleSubmit = () => {
    if (!name || !phone) return;
    const dto = { name, phone, relationship: relationship || undefined, is_primary: isPrimary };
    if (contact) {
      update.mutate({ contactId: contact.id, dto }, { onSuccess: onClose });
    } else {
      create.mutate(dto, { onSuccess: onClose });
    }
  };

  return (
    <motion.div
      key="contact-sheet"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[20px] bg-white px-5 pb-10 pt-5"
      style={{ boxShadow: '0 -8px 32px rgba(0,0,0,0.12)' }}
    >
      <div className="mb-5 flex items-center justify-between">
        <p style={{ fontSize: '17px', fontWeight: 700, color: '#1D1D1F' }}>
          {contact ? 'Editar contacto' : 'Nuevo contacto'}
        </p>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ background: '#E5E5EA' }}
        >
          <X className="h-4 w-4" style={{ color: '#3A3A3C' }} />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Nombre *</p>
          <input
            value={name} onChange={e => setName(e.target.value)}
            placeholder="Nombre completo"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
          />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Teléfono *</p>
          <input
            value={phone} onChange={e => setPhone(e.target.value)}
            placeholder="+52 55 0000 0000" type="tel"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
          />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Parentesco</p>
          <input
            value={relationship} onChange={e => setRelationship(e.target.value)}
            placeholder="ej. Padre, Hermana, Amigo"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
          />
        </div>
        <label className="flex items-center gap-3 py-1">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={e => setIsPrimary(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          <span style={{ fontSize: '15px', color: '#1D1D1F' }}>Contacto principal</span>
        </label>
      </div>

      {mutation.isError && (
        <p className="mt-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
          {mutation.error instanceof ApiError ? mutation.error.message : 'No se pudo guardar'}
        </p>
      )}

      <button
        disabled={!name || !phone || mutation.isPending}
        onClick={handleSubmit}
        className="mt-5 w-full rounded-[12px] py-3.5 text-white"
        style={{ fontSize: '15px', fontWeight: 600, background: (!name || !phone) ? '#8FA0B0' : '#0071E3' }}
      >
        {mutation.isPending ? 'Guardando…' : 'Guardar'}
      </button>
      <button onClick={onClose} className="mt-2 w-full py-3" style={{ fontSize: '15px', color: '#FF3B30' }}>
        Cancelar
      </button>
    </motion.div>
  );
}

/* ── Vehicle sheet ── */
function VehicleSheet({
  residentId,
  vehicle,
  onClose,
}: {
  residentId: string;
  vehicle?: Vehicle;
  onClose: () => void;
}) {
  const [make, setMake] = useState(vehicle?.make ?? '');
  const [model, setModel] = useState(vehicle?.model ?? '');
  const [color, setColor] = useState(vehicle?.color ?? '');
  const [plate, setPlate] = useState(vehicle?.license_plate ?? '');
  const create = useCreateVehicle(residentId);
  const update = useUpdateVehicle(residentId);
  const mutation = vehicle ? update : create;

  const handleSubmit = () => {
    if (!plate) return;
    const dto = { make: make || undefined, model: model || undefined, color: color || undefined, license_plate: plate };
    if (vehicle) {
      update.mutate({ vehicleId: vehicle.id, dto }, { onSuccess: onClose });
    } else {
      create.mutate(dto, { onSuccess: onClose });
    }
  };

  return (
    <motion.div
      key="vehicle-sheet"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[20px] bg-white px-5 pb-10 pt-5"
      style={{ boxShadow: '0 -8px 32px rgba(0,0,0,0.12)' }}
    >
      <div className="mb-5 flex items-center justify-between">
        <p style={{ fontSize: '17px', fontWeight: 700, color: '#1D1D1F' }}>
          {vehicle ? 'Editar vehículo' : 'Agregar vehículo'}
        </p>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ background: '#E5E5EA' }}
        >
          <X className="h-4 w-4" style={{ color: '#3A3A3C' }} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Marca</p>
          <input value={make} onChange={e => setMake(e.target.value)} placeholder="Toyota"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Modelo</p>
          <input value={model} onChange={e => setModel(e.target.value)} placeholder="Corolla"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Color</p>
          <input value={color} onChange={e => setColor(e.target.value)} placeholder="Blanco"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Placas *</p>
          <input value={plate} onChange={e => setPlate(e.target.value)} placeholder="ABC-1234"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
      </div>

      {mutation.isError && (
        <p className="mt-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
          {mutation.error instanceof ApiError ? mutation.error.message : 'No se pudo guardar'}
        </p>
      )}

      <button
        disabled={!plate || mutation.isPending}
        onClick={handleSubmit}
        className="mt-5 w-full rounded-[12px] py-3.5 text-white"
        style={{ fontSize: '15px', fontWeight: 600, background: !plate ? '#8FA0B0' : '#0071E3' }}
      >
        {mutation.isPending ? 'Guardando…' : 'Guardar'}
      </button>
      <button onClick={onClose} className="mt-2 w-full py-3" style={{ fontSize: '15px', color: '#FF3B30' }}>
        Cancelar
      </button>
    </motion.div>
  );
}

/* ── Document upload sheet ── */
function DocumentSheet({ residentId, onClose }: { residentId: string; onClose: () => void }) {
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [category, setCategory] = useState('UNCATEGORIZED');
  const [showCatPicker, setShowCatPicker] = useState(false);
  const upload = useUploadDocument(residentId);

  const handleUpload = () => {
    if (!fileUrl) return;
    upload.mutate(
      { file_url: fileUrl, file_name: fileName || undefined, file_type: fileType || undefined, category },
      { onSuccess: onClose },
    );
  };

  return (
    <motion.div
      key="doc-sheet"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[20px] bg-white px-5 pb-10 pt-5"
      style={{ boxShadow: '0 -8px 32px rgba(0,0,0,0.12)' }}
    >
      <div className="mb-5 flex items-center justify-between">
        <p style={{ fontSize: '17px', fontWeight: 700, color: '#1D1D1F' }}>Subir documento</p>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ background: '#E5E5EA' }}
        >
          <X className="h-4 w-4" style={{ color: '#3A3A3C' }} />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>URL del archivo *</p>
          <input value={fileUrl} onChange={e => setFileUrl(e.target.value)} placeholder="https://…"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Nombre del archivo</p>
          <input value={fileName} onChange={e => setFileName(e.target.value)} placeholder="documento.pdf"
            className="w-full rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
        </div>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>Categoría</p>
          <button
            onClick={() => setShowCatPicker(v => !v)}
            className="w-full flex items-center justify-between rounded-[10px] border px-3 py-2.5"
            style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)' }}
          >
            <span>{DOC_CATEGORY_LABELS[category] ?? category}</span>
            <ChevronDown className="h-4 w-4" style={{ color: '#8FA0B0' }} />
          </button>
          <AnimatePresence>
            {showCatPicker && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-1 overflow-hidden rounded-[10px] border"
                style={{ borderColor: 'rgba(0,0,0,0.1)' }}
              >
                {RESIDENT_DOCUMENT_CATEGORIES.map(c => (
                  <button
                    key={c}
                    onClick={() => { setCategory(c); setShowCatPicker(false); }}
                    className="w-full px-4 py-3 text-left ios-row-sep"
                    style={{ fontSize: '15px', fontWeight: category === c ? 600 : 400, color: category === c ? '#0071E3' : '#1D1D1F' }}
                  >
                    {DOC_CATEGORY_LABELS[c]}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {upload.isError && (
        <p className="mt-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
          {upload.error instanceof ApiError ? upload.error.message : 'No se pudo subir el documento'}
        </p>
      )}

      <button
        disabled={!fileUrl || upload.isPending}
        onClick={handleUpload}
        className="mt-5 w-full rounded-[12px] py-3.5 text-white"
        style={{ fontSize: '15px', fontWeight: 600, background: !fileUrl ? '#8FA0B0' : '#0071E3' }}
      >
        {upload.isPending ? 'Subiendo…' : 'Subir documento'}
      </button>
      <button onClick={onClose} className="mt-2 w-full py-3" style={{ fontSize: '15px', color: '#FF3B30' }}>
        Cancelar
      </button>
    </motion.div>
  );
}

/* ── Section header ── */
function SectionHeader({ title, onAdd, addLabel }: { title: string; onAdd: () => void; addLabel: string }) {
  return (
    <div className="flex items-center justify-between px-5 pb-2 pt-6">
      <p style={{ fontSize: '20px', fontWeight: 700, color: '#1D1D1F' }}>{title}</p>
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={onAdd}
        className="flex items-center gap-1 rounded-full px-3 py-1.5"
        style={{ background: '#EBF3FF', fontSize: '13px', fontWeight: 600, color: '#0071E3' }}
      >
        <Plus className="h-3.5 w-3.5" />
        {addLabel}
      </motion.button>
    </div>
  );
}

/* ── Main page ── */
export default function PortalProfilePage() {
  const profile = useOwnProfile();
  const residentId = profile.data?.resident.id ?? '';

  const contacts = useEmergencyContacts(residentId);
  const vehicles = useVehicles(residentId);
  const documents = useDocuments(residentId);
  const deleteContact = useDeleteEmergencyContact(residentId);
  const deleteVehicle = useDeleteVehicle(residentId);

  const [contactSheet, setContactSheet] = useState<{ open: boolean; contact?: EmergencyContact }>({ open: false });
  const [vehicleSheet, setVehicleSheet] = useState<{ open: boolean; vehicle?: Vehicle }>({ open: false });
  const [docSheetOpen, setDocSheetOpen] = useState(false);

  const anySheetOpen = contactSheet.open || vehicleSheet.open || docSheetOpen;

  if (profile.isLoading) return <DetailSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  const { resident } = profile.data;
  const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Residente';
  const initials = [resident.first_name?.[0], resident.last_name?.[0]].filter(Boolean).join('').toUpperCase() || '?';
  const statusStyle = STATUS_STYLE[resident.status] ?? STATUS_STYLE.ACTIVE;

  return (
    <div className="ios-scroll pb-10">
      {/* ── Profile hero ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="mx-5 mt-6 rounded-[20px] p-5"
        style={{
          background: 'linear-gradient(135deg, #1D1D1F 0%, #3A3A3C 100%)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#fff' }}>{initials}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p style={{ fontSize: '20px', fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>{name}</p>
            <span
              className="mt-1.5 inline-block rounded-full px-2.5 py-0.5"
              style={{ fontSize: '12px', fontWeight: 700, background: statusStyle.bg, color: statusStyle.text }}
            >
              {statusStyle.label}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {resident.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: 'rgba(255,255,255,0.6)' }} />
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)' }}>{resident.email}</p>
            </div>
          )}
          {resident.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: 'rgba(255,255,255,0.6)' }} />
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)' }}>{resident.phone}</p>
            </div>
          )}
          {resident.room_name && (
            <div className="flex items-center gap-2">
              <Home className="h-3.5 w-3.5 shrink-0" style={{ color: 'rgba(255,255,255,0.6)' }} />
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)' }}>
                {resident.property_name ? `${resident.property_name} · ` : ''}{resident.room_name}
              </p>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Emergency contacts ── */}
      <SectionHeader
        title="Contactos de emergencia"
        onAdd={() => setContactSheet({ open: true })}
        addLabel="Agregar"
      />
      {contacts.isLoading && <div className="px-5"><ListSkeleton rows={2} /></div>}
      {contacts.isError && <ErrorState error={contacts.error} onRetry={() => contacts.refetch()} />}
      {!contacts.isLoading && !contacts.isError && (contacts.data?.length ?? 0) === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 px-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <ShieldAlert className="h-6 w-6" style={{ color: '#8FA0B0' }} />
          </div>
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>Sin contactos</p>
          <p style={{ fontSize: '13px', color: '#5F7488' }}>Agrega alguien a quien contactar en caso de emergencia.</p>
        </div>
      )}
      {!contacts.isLoading && (contacts.data?.length ?? 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="mx-5 overflow-hidden rounded-[16px] bg-white"
          style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
        >
          {(contacts.data ?? []).map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30, delay: i * 0.04 }}
              className="flex items-center justify-between gap-3 px-4 py-3.5 ios-row-sep"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: '#EBF3FF' }}>
                  <ShieldAlert className="h-4 w-4" style={{ color: '#0071E3' }} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>{c.name}</p>
                    {c.is_primary && (
                      <span className="rounded-full px-2 py-0.5" style={{ fontSize: '11px', fontWeight: 700, background: '#E8F8EC', color: '#1A7A35' }}>
                        Principal
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '13px', color: '#5F7488' }}>
                    {c.phone}{c.relationship ? ` · ${c.relationship}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => setContactSheet({ open: true, contact: c })}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background: '#F2F2F7' }}
                >
                  <Pencil className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
                </button>
                <button
                  disabled={deleteContact.isPending}
                  onClick={() => deleteContact.mutate(c.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background: '#FFF0EF' }}
                >
                  <Trash2 className="h-3.5 w-3.5" style={{ color: '#FF3B30' }} />
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Vehicles ── */}
      <SectionHeader
        title="Vehículos"
        onAdd={() => setVehicleSheet({ open: true })}
        addLabel="Agregar"
      />
      {vehicles.isLoading && <div className="px-5"><ListSkeleton rows={2} /></div>}
      {vehicles.isError && <ErrorState error={vehicles.error} onRetry={() => vehicles.refetch()} />}
      {!vehicles.isLoading && !vehicles.isError && (vehicles.data?.length ?? 0) === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 px-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <Car className="h-6 w-6" style={{ color: '#8FA0B0' }} />
          </div>
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>Sin vehículos</p>
          <p style={{ fontSize: '13px', color: '#5F7488' }}>Agrega un vehículo para que recepción pueda identificarlo.</p>
        </div>
      )}
      {!vehicles.isLoading && (vehicles.data?.length ?? 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="mx-5 overflow-hidden rounded-[16px] bg-white"
          style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
        >
          {(vehicles.data ?? []).map((v, i) => (
            <motion.div
              key={v.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30, delay: i * 0.04 }}
              className="flex items-center justify-between gap-3 px-4 py-3.5 ios-row-sep"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
                  <Car className="h-4 w-4" style={{ color: '#5F7488' }} />
                </div>
                <div className="min-w-0">
                  <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
                    {[v.make, v.model].filter(Boolean).join(' ') || 'Vehículo'}
                  </p>
                  <p style={{ fontSize: '13px', color: '#5F7488' }}>
                    {v.license_plate}{v.color ? ` · ${v.color}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => setVehicleSheet({ open: true, vehicle: v })}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background: '#F2F2F7' }}
                >
                  <Pencil className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
                </button>
                <button
                  disabled={deleteVehicle.isPending}
                  onClick={() => deleteVehicle.mutate(v.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ background: '#FFF0EF' }}
                >
                  <Trash2 className="h-3.5 w-3.5" style={{ color: '#FF3B30' }} />
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Documents ── */}
      <SectionHeader
        title="Documentos"
        onAdd={() => setDocSheetOpen(true)}
        addLabel="Subir"
      />
      {documents.isLoading && <div className="px-5"><ListSkeleton rows={2} /></div>}
      {documents.isError && <ErrorState error={documents.error} onRetry={() => documents.refetch()} />}
      {!documents.isLoading && !documents.isError && (documents.data?.length ?? 0) === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 px-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
            <FileText className="h-6 w-6" style={{ color: '#8FA0B0' }} />
          </div>
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>Sin documentos</p>
          <p style={{ fontSize: '13px', color: '#5F7488' }}>Sube tu identificación, comprobante de ingresos o seguro.</p>
        </div>
      )}
      {!documents.isLoading && (documents.data?.length ?? 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="mx-5 overflow-hidden rounded-[16px] bg-white"
          style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
        >
          {(documents.data ?? []).map((d, i) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30, delay: i * 0.04 }}
              className="flex items-center justify-between gap-3 px-4 py-3.5 ios-row-sep"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
                  <FileText className="h-4 w-4" style={{ color: '#5F7488' }} />
                </div>
                <div className="min-w-0">
                  <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>{d.file_name ?? 'Documento'}</p>
                  <p style={{ fontSize: '13px', color: '#5F7488' }}>
                    {DOC_CATEGORY_LABELS[d.category ?? ''] ?? d.category ?? 'Sin categoría'} · {formatDate(d.uploaded_at)}
                  </p>
                </div>
              </div>
              <a
                href={d.file_url}
                target="_blank"
                rel="noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ background: '#EBF3FF' }}
              >
                <Download className="h-3.5 w-3.5" style={{ color: '#0071E3' }} />
              </a>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Quick links ── */}
      <div className="mx-5 mt-6">
        <p className="mb-2 px-1" style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
          Mi contrato y documentos
        </p>
        <div className="rounded-[16px] bg-white overflow-hidden"
          style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          {[
            { href: '/portal/contrato',  icon: <PenLine  size={18} strokeWidth={1.75} color="#0071E3" />, bg: '#EBF3FF', label: 'Mi contrato y firma digital', sub: 'Ver, firmar o renovar contrato' },
            { href: '/portal/payments',  icon: <FileText size={18} strokeWidth={1.75} color="#3DAA6E" />, bg: '#E8F8EC', label: 'Recibos de pago',             sub: 'Historial de pagos confirmados' },
            { href: '/portal/visits',    icon: <Users2   size={18} strokeWidth={1.75} color="#0071E3" />, bg: '#EBF8F5', label: 'Mis visitas',                 sub: 'Registrar y ver invitados' },
            { href: '/portal/normas',    icon: <BookOpen size={18} strokeWidth={1.75} color="#5F7488" />, bg: '#F2F2F7', label: 'Normas de convivencia',        sub: 'Reglas de la propiedad' },
            { href: '/portal/sanciones', icon: <ShieldAlert size={18} strokeWidth={1.75} color="#E07A5F" />, bg: '#FDF0EC', label: 'Sanciones y advertencias', sub: 'Ver strikes y advertencias' },
          ].map(({ href, icon, bg, label, sub }) => (
            <Link key={href} href={href} style={{ textDecoration: 'none' }}>
              <div className="flex items-center gap-3 px-4 py-3.5 ios-row-sep hover:bg-gray-50 transition-colors">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                  style={{ background: bg }}>
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>{label}</p>
                  <p style={{ fontSize: '13px', color: '#5F7488' }}>{sub}</p>
                </div>
                <ChevronRight size={16} strokeWidth={1.75} color="#C7C7CC" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Sheets ── */}
      <AnimatePresence>
        {anySheetOpen && (
          <Backdrop
            onDismiss={() => {
              setContactSheet({ open: false });
              setVehicleSheet({ open: false });
              setDocSheetOpen(false);
            }}
          />
        )}
        {contactSheet.open && (
          <ContactSheet
            residentId={resident.id}
            contact={contactSheet.contact}
            onClose={() => setContactSheet({ open: false })}
          />
        )}
        {vehicleSheet.open && (
          <VehicleSheet
            residentId={resident.id}
            vehicle={vehicleSheet.vehicle}
            onClose={() => setVehicleSheet({ open: false })}
          />
        )}
        {docSheetOpen && (
          <DocumentSheet
            residentId={resident.id}
            onClose={() => setDocSheetOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
