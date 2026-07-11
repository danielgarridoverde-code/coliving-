'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Ruler, Users, TrendingUp, Package, Wrench,
  Plus, Loader2, Check, X, Edit3, Ticket, ExternalLink,
  ChevronRight, DollarSign, Clock, Trash2,
  ShieldCheck, Send, CheckCircle, Utensils, Wind, Car, Dumbbell,
  Calendar, FileText,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  useRoom, useRoomHistory, useRoomInventory,
  useAddInventoryItem, useUpdateInventoryItem, useDeleteInventoryItem,
  useCreateHistoricalContract,
  useDeleteRoomContract,
  useUpdateRoom,
} from '@/features/properties/hooks';
import { useVisitSlots } from '@/features/entrevistas/hooks';
import { useTickets, useCreateTicket, useCreateMaintenanceOrder, useCompleteMaintenanceOrder } from '@/features/operations/hooks';
import { useUpdateContract, useRenewalProcess, useSetRenewalDecision } from '@/features/contracts/hooks';
import { useResidentSearch } from '@/features/residents/hooks';
import { useResidentResourceAccess, useUpdateResidentResourceAccess } from '@/features/shared-resources/hooks';
import { useGenerateClaimToken } from '@/features/users/hooks';
import { EditRoomDialog } from './edit-room-dialog';
import { GenerarContratoModal } from './generar-contrato-modal';
import { PhotoUploader } from '@/components/ui/photo-uploader';
import { useProperty } from '@/features/properties/hooks';
import type { RoomInventoryItem } from '@/features/properties/api';

// ─── Catálogos ────────────────────────────────────────────────────────────────

const CHECKLIST: {
  category: RoomInventoryItem['category'];
  label: string;
  items: string[];
}[] = [
  { category: 'BEDDING',     label: 'Ropa de cama',   items: ['Colchón', 'Almohada', 'Sábanas', 'Cobija/Manta'] },
  { category: 'FURNITURE',   label: 'Muebles',         items: ['Cama/Base', 'Mesa de noche', 'Escritorio', 'Silla', 'Armario/Closet'] },
  { category: 'ELECTRONICS', label: 'Electrónica',     items: ['TV', 'Control remoto'] },
  { category: 'FIXTURE',     label: 'Instalaciones',   items: ['Lámpara', 'Cerradura', 'Cortinas/Persianas'] },
  { category: 'APPLIANCE',   label: 'Electrodomésticos', items: ['Microondas', 'Minibar/Nevera'] },
];

const CONDITIONS: { value: RoomInventoryItem['condition']; label: string; color: string }[] = [
  { value: 'NEW',     label: 'Nuevo',   color: '#1D1D1F' },
  { value: 'GOOD',    label: 'Bueno',   color: '#3DAA6E' },
  { value: 'FAIR',    label: 'Regular', color: '#FF9500' },
  { value: 'POOR',    label: 'Malo',    color: '#FF3B30' },
  { value: 'DAMAGED', label: 'Dañado',  color: '#8FA0B0' },
];

// Categorías de mantenimiento FÍSICO de habitación (excluyen quejas operacionales: cocina, basura, etc.)
const ROOM_MAINT_CATS = ['DAMAGE_ROOM', 'REPAIR', 'PLUMBING', 'ELECTRICAL', 'HVAC', 'APPLIANCE', 'STRUCTURAL', 'CLEANING', 'OTHER'] as const;
const TICKET_CATEGORIES = ROOM_MAINT_CATS;
const TICKET_CAT_LABELS: Record<string, string> = {
  DAMAGE_ROOM: 'Daño en habitación', REPAIR: 'Reparación', PLUMBING: 'Plomería',
  ELECTRICAL: 'Eléctrico', HVAC: 'Clima/Ventilación', APPLIANCE: 'Electrodoméstico',
  STRUCTURAL: 'Estructura / Pintura', CLEANING: 'Limpieza profunda', OTHER: 'Otro',
};
const PRIORITY_LABELS: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', URGENT: 'Urgente' };
const PRIORITY_COLOR: Record<string, string> = { LOW: '#3DAA6E', MEDIUM: '#1D1D1F', HIGH: '#FF9500', URGENT: '#FF3B30' };

const MONTH_NAMES_ES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

const EDIT_DURATIONS = [
  { label: '1 mes', months: 1 },
  { label: '3 meses', months: 3 },
  { label: '6 meses', months: 6 },
  { label: '9 meses', months: 9 },
  { label: '12 meses', months: 12 },
];

function calcEndDate(startStr: string, months: number): string {
  if (!startStr) return '';
  const s = new Date(startStr + 'T00:00:00');
  if (isNaN(s.getTime())) return '';
  const end = new Date(s.getFullYear(), s.getMonth() + months, 0);
  return end.toISOString().slice(0, 10);
}

function detectDuration(startStr: string, endStr: string): number | null {
  if (!startStr || !endStr) return null;
  const s = new Date(startStr + 'T00:00:00');
  const e = new Date(endStr + 'T00:00:00');
  const m = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1;
  return [1, 3, 6, 9, 12].includes(m) ? m : null;
}

// ─── Inventario (checklist) ───────────────────────────────────────────────────

type PendingForm = { quantity: string; notes: string; condition: RoomInventoryItem['condition'] };

function InventarioTab({ roomId }: { roomId: string }) {
  const { data: items, isLoading } = useRoomInventory(roomId);
  const addItem    = useAddInventoryItem(roomId);
  const updateItem = useUpdateInventoryItem(roomId);
  const deleteItem = useDeleteInventoryItem(roomId);

  // pending: item name being added (expanded form before saving)
  const [pending, setPending] = useState<Record<string, PendingForm>>({});
  // editing: existing item id being edited
  const [editing, setEditing] = useState<Record<string, PendingForm>>({});
  // custom item form
  const [addingCustom, setAddingCustom] = useState(false);
  const [customForm, setCustomForm] = useState({ name: '', category: 'OTHER' as RoomInventoryItem['category'], quantity: '1', notes: '', condition: 'GOOD' as RoomInventoryItem['condition'] });

  if (isLoading) return <ListSkeleton />;

  const byName = new Map((items ?? []).map(i => [i.name, i]));
  const allStandardNames = CHECKLIST.flatMap(g => g.items);

  const cycleCond = (item: RoomInventoryItem) => {
    const idx = CONDITIONS.findIndex(c => c.value === item.condition);
    const next = CONDITIONS[(idx + 1) % CONDITIONS.length]!;
    updateItem.mutate({ itemId: item.id, dto: { condition: next.value } });
  };

  const openPending = (name: string) => {
    setPending(p => ({ ...p, [name]: { quantity: '1', notes: '', condition: 'GOOD' } }));
  };

  const confirmAdd = (name: string, category: RoomInventoryItem['category']) => {
    const f = pending[name];
    if (!f) return;
    addItem.mutate(
      { name, category, condition: f.condition, quantity: parseInt(f.quantity) || 1,
        notes: f.notes.trim() || undefined, added_at: new Date().toISOString().slice(0, 10) },
      { onSuccess: () => setPending(p => { const n = { ...p }; delete n[name]; return n; }) },
    );
  };

  const openEdit = (item: RoomInventoryItem) => {
    setEditing(e => ({ ...e, [item.id]: { quantity: String(item.quantity), notes: item.notes ?? '', condition: item.condition } }));
  };

  const confirmEdit = (item: RoomInventoryItem) => {
    const f = editing[item.id];
    if (!f) return;
    updateItem.mutate(
      { itemId: item.id, dto: { condition: f.condition, quantity: parseInt(f.quantity) || 1, notes: f.notes.trim() || undefined } },
      { onSuccess: () => setEditing(e => { const n = { ...e }; delete n[item.id]; return n; }) },
    );
  };

  const handleUncheck = (item: RoomInventoryItem) => {
    deleteItem.mutate(item.id);
    setEditing(e => { const n = { ...e }; delete n[item.id]; return n; });
  };

  const handleCustomAdd = () => {
    if (!customForm.name.trim()) return;
    addItem.mutate(
      { name: customForm.name.trim(), category: customForm.category, condition: customForm.condition,
        quantity: parseInt(customForm.quantity) || 1, notes: customForm.notes.trim() || undefined,
        added_at: new Date().toISOString().slice(0, 10) },
      { onSuccess: () => { setCustomForm({ name: '', category: 'OTHER', quantity: '1', notes: '', condition: 'GOOD' }); setAddingCustom(false); } },
    );
  };

  const ItemRow = ({
    name, category, idx, isLast,
  }: { name: string; category: RoomInventoryItem['category']; idx: number; isLast: boolean }) => {
    const existing = byName.get(name);
    const isChecked = !!existing;
    const isPending = !!pending[name];
    const isEditing = existing ? !!editing[existing.id] : false;
    const cond = existing ? CONDITIONS.find(c => c.value === existing.condition) : null;
    const pf = pending[name];
    const ef = existing ? editing[existing.id] : null;

    return (
      <div key={name} className={idx > 0 ? 'border-t' : ''} style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
        {/* Main row */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ background: isChecked ? '#F8FFFA' : '#FFFFFF' }}
        >
          {/* Checkbox */}
          <button
            onClick={() => {
              if (isChecked) handleUncheck(existing!);
              else if (isPending) setPending(p => { const n = { ...p }; delete n[name]; return n; });
              else openPending(name);
            }}
            disabled={addItem.isPending || deleteItem.isPending}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-all"
            style={{
              borderColor: isChecked ? '#3DAA6E' : isPending ? '#1D1D1F' : '#D1D1D6',
              background: isChecked ? '#3DAA6E' : isPending ? 'rgba(0,122,255,0.1)' : 'transparent',
            }}
          >
            {isChecked && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
          </button>

          {/* Name + detail */}
          <div className="flex-1 min-w-0">
            <span className={`text-sm ${isChecked ? 'font-medium' : 'text-muted-foreground'}`}>{name}</span>
            {isChecked && existing && !isEditing && (
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {existing.quantity > 1 && (
                  <span className="text-xs text-muted-foreground">×{existing.quantity}</span>
                )}
                {existing.notes && (
                  <span className="text-xs text-muted-foreground truncate max-w-[160px]">{existing.notes}</span>
                )}
              </div>
            )}
          </div>

          {/* Condition badge */}
          {isChecked && cond && !isEditing && (
            <button
              onClick={() => cycleCond(existing!)}
              disabled={updateItem.isPending}
              className="text-xs font-semibold px-2.5 py-1 rounded-full transition-all shrink-0"
              style={{ color: cond.color, background: `${cond.color}18` }}
              title="Click para cambiar estado"
            >
              {cond.label}
            </button>
          )}

          {/* Edit / Uncheck buttons */}
          {isChecked && !isEditing && (
            <button
              onClick={() => openEdit(existing!)}
              className="p-1 rounded hover:bg-gray-100 text-muted-foreground shrink-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          )}
          {isEditing && (
            <button onClick={() => setEditing(e => { const n = { ...e }; delete n[existing!.id]; return n; })}
              className="p-1 rounded hover:bg-gray-100 text-muted-foreground shrink-0">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Inline add form (pending) */}
        {isPending && pf && (
          <div className="border-t px-4 py-3 space-y-2" style={{ borderColor: 'rgba(0,122,255,0.15)', background: '#F0F6FF' }}>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Cantidad</label>
                <input type="number" min="1" className="w-full rounded-[8px] border px-2 py-1.5 text-sm text-center"
                  value={pf.quantity}
                  onChange={e => setPending(p => ({ ...p, [name]: { ...p[name]!, quantity: e.target.value } }))} />
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-xs text-muted-foreground">Modelo / Notas</label>
                <input className="w-full rounded-[8px] border px-2 py-1.5 text-sm"
                  placeholder="ej. Samsung 55&quot;, Sealy doble..."
                  value={pf.notes}
                  onChange={e => setPending(p => ({ ...p, [name]: { ...p[name]!, notes: e.target.value } }))}
                  onKeyDown={e => e.key === 'Enter' && confirmAdd(name, category)} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Estado:</label>
              {CONDITIONS.map(c => (
                <button key={c.value} onClick={() => setPending(p => ({ ...p, [name]: { ...p[name]!, condition: c.value } }))}
                  className="text-xs font-medium px-2 py-0.5 rounded-full transition-all"
                  style={{
                    color: pf.condition === c.value ? c.color : '#8FA0B0',
                    background: pf.condition === c.value ? `${c.color}18` : '#F8F6F2',
                    fontWeight: pf.condition === c.value ? 700 : 400,
                  }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => confirmAdd(name, category)} disabled={addItem.isPending}
                className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg"
                style={{ background: '#3DAA6E', color: '#fff' }}>
                {addItem.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                Confirmar
              </button>
              <button onClick={() => setPending(p => { const n = { ...p }; delete n[name]; return n; })}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Inline edit form */}
        {isEditing && ef && existing && (
          <div className="border-t px-4 py-3 space-y-2" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Cantidad</label>
                <input type="number" min="1" className="w-full rounded-[8px] border px-2 py-1.5 text-sm text-center"
                  value={ef.quantity}
                  onChange={e => setEditing(ed => ({ ...ed, [existing.id]: { ...ed[existing.id]!, quantity: e.target.value } }))} />
              </div>
              <div className="space-y-1 col-span-2">
                <label className="text-xs text-muted-foreground">Modelo / Notas</label>
                <input className="w-full rounded-[8px] border px-2 py-1.5 text-sm"
                  placeholder="ej. Samsung 55&quot;, Sealy doble..."
                  value={ef.notes}
                  onChange={e => setEditing(ed => ({ ...ed, [existing.id]: { ...ed[existing.id]!, notes: e.target.value } }))} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Estado:</label>
              {CONDITIONS.map(c => (
                <button key={c.value} onClick={() => setEditing(ed => ({ ...ed, [existing.id]: { ...ed[existing.id]!, condition: c.value } }))}
                  className="text-xs font-medium px-2 py-0.5 rounded-full transition-all"
                  style={{
                    color: ef.condition === c.value ? c.color : '#8FA0B0',
                    background: ef.condition === c.value ? `${c.color}18` : '#F8F6F2',
                    fontWeight: ef.condition === c.value ? 700 : 400,
                  }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => confirmEdit(existing)} disabled={updateItem.isPending}
                className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg"
                style={{ background: '#0071E3', color: '#fff' }}>
                {updateItem.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                Guardar
              </button>
              <button onClick={() => handleUncheck(existing)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border text-destructive border-destructive/30 hover:bg-destructive/10">
                Quitar artículo
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{(items ?? []).length}</span> artículos registrados
        </p>
        <button
          onClick={() => setAddingCustom(v => !v)}
          className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border hover:bg-accent transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Artículo personalizado
        </button>
      </div>

      {/* Custom item form */}
      {addingCustom && (
        <div className="rounded-[14px] border p-3 space-y-2" style={{ borderColor: 'rgba(0,122,255,0.2)', background: '#F5F9FF' }}>
          <p className="text-xs font-semibold text-blue-600 mb-1">Agregar artículo personalizado</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Nombre</label>
              <input className="w-full rounded-[8px] border px-2 py-1.5 text-sm"
                placeholder="ej. Espejo de pared"
                value={customForm.name} onChange={e => setCustomForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Categoría</label>
              <select className="w-full rounded-[8px] border px-2 py-1.5 text-sm bg-white"
                value={customForm.category} onChange={e => setCustomForm(f => ({ ...f, category: e.target.value as RoomInventoryItem['category'] }))}>
                {CHECKLIST.map(g => <option key={g.category} value={g.category}>{g.label}</option>)}
                <option value="OTHER">Otro</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Cantidad</label>
              <input type="number" min="1" className="w-full rounded-[8px] border px-2 py-1.5 text-sm text-center"
                value={customForm.quantity} onChange={e => setCustomForm(f => ({ ...f, quantity: e.target.value }))} />
            </div>
            <div className="space-y-1 col-span-2">
              <label className="text-xs text-muted-foreground">Modelo / Notas</label>
              <input className="w-full rounded-[8px] border px-2 py-1.5 text-sm"
                placeholder="ej. marca, medida, color..."
                value={customForm.notes} onChange={e => setCustomForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Estado:</label>
            {CONDITIONS.map(c => (
              <button key={c.value} onClick={() => setCustomForm(f => ({ ...f, condition: c.value }))}
                className="text-xs font-medium px-2 py-0.5 rounded-full"
                style={{ color: customForm.condition === c.value ? c.color : '#8FA0B0', background: customForm.condition === c.value ? `${c.color}18` : '#F8F6F2', fontWeight: customForm.condition === c.value ? 700 : 400 }}>
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={handleCustomAdd} disabled={addItem.isPending || !customForm.name.trim()}
              className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg"
              style={{ background: '#0071E3', color: '#fff' }}>
              <Check className="h-3 w-3" /> Agregar
            </button>
            <button onClick={() => setAddingCustom(false)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border">Cancelar</button>
          </div>
        </div>
      )}

      {/* Standard checklist */}
      {CHECKLIST.map(group => (
        <div key={group.category}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{group.label}</p>
          <div className="rounded-[16px] border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
            {group.items.map((itemName, idx) => (
              <ItemRow key={itemName} name={itemName} category={group.category} idx={idx} isLast={idx === group.items.length - 1} />
            ))}
          </div>
        </div>
      ))}

      {/* Custom items not in standard list */}
      {(items ?? []).filter(i => !allStandardNames.includes(i.name)).length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Otros artículos</p>
          <div className="rounded-[16px] border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
            {(items ?? []).filter(i => !allStandardNames.includes(i.name)).map((item, idx) => {
              const cond = CONDITIONS.find(c => c.value === item.condition);
              const isEditing = !!editing[item.id];
              const ef = editing[item.id];
              return (
                <div key={item.id} className={idx > 0 ? 'border-t' : ''} style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                  <div className="flex items-center gap-3 px-4 py-3" style={{ background: '#F8FFFA' }}>
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2"
                      style={{ borderColor: '#3DAA6E', background: '#3DAA6E' }}>
                      <Check className="h-3 w-3 text-white" strokeWidth={3} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium">{item.name}</span>
                      {!isEditing && (
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.quantity > 1 && <span className="text-xs text-muted-foreground">×{item.quantity}</span>}
                          {item.notes && <span className="text-xs text-muted-foreground truncate max-w-[160px]">{item.notes}</span>}
                        </div>
                      )}
                    </div>
                    {cond && !isEditing && (
                      <button onClick={() => cycleCond(item)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0"
                        style={{ color: cond.color, background: `${cond.color}18` }}>
                        {cond.label}
                      </button>
                    )}
                    <button onClick={() => isEditing ? setEditing(e => { const n = { ...e }; delete n[item.id]; return n; }) : openEdit(item)}
                      className="p-1 rounded hover:bg-gray-100 text-muted-foreground shrink-0">
                      {isEditing ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {isEditing && ef && (
                    <div className="border-t px-4 py-3 space-y-2" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Cantidad</label>
                          <input type="number" min="1" className="w-full rounded-[8px] border px-2 py-1.5 text-sm text-center"
                            value={ef.quantity}
                            onChange={e => setEditing(ed => ({ ...ed, [item.id]: { ...ed[item.id]!, quantity: e.target.value } }))} />
                        </div>
                        <div className="space-y-1 col-span-2">
                          <label className="text-xs text-muted-foreground">Modelo / Notas</label>
                          <input className="w-full rounded-[8px] border px-2 py-1.5 text-sm"
                            value={ef.notes}
                            onChange={e => setEditing(ed => ({ ...ed, [item.id]: { ...ed[item.id]!, notes: e.target.value } }))} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-muted-foreground">Estado:</label>
                        {CONDITIONS.map(c => (
                          <button key={c.value} onClick={() => setEditing(ed => ({ ...ed, [item.id]: { ...ed[item.id]!, condition: c.value } }))}
                            className="text-xs font-medium px-2 py-0.5 rounded-full"
                            style={{ color: ef.condition === c.value ? c.color : '#8FA0B0', background: ef.condition === c.value ? `${c.color}18` : '#F8F6F2', fontWeight: ef.condition === c.value ? 700 : 400 }}>
                            {c.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => confirmEdit(item)} disabled={updateItem.isPending}
                          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg"
                          style={{ background: '#0071E3', color: '#fff' }}>
                          <Check className="h-3 w-3" /> Guardar
                        </button>
                        <button onClick={() => handleUncheck(item)}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg border text-destructive border-destructive/30">
                          Quitar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Mantenimiento (Operations) ───────────────────────────────────────────────

function MantenimientoTab({ roomId, propertyId }: { roomId: string; propertyId: string }) {
  const { data: tickets, isLoading } = useTickets(undefined, undefined, roomId);
  const createTicket = useCreateTicket();
  const createOrder  = useCreateMaintenanceOrder();
  const completeOrder = useCompleteMaintenanceOrder();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'REPAIR' as string, description: '', priority: 'MEDIUM' });
  const [orderForms, setOrderForms] = useState<Record<string, { responsible: string; cost: string; date: string }>>({});

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleCreateTicket = () => {
    if (!form.description.trim()) return;
    createTicket.mutate(
      { property_id: propertyId, room_id: roomId, category: form.category as never, priority: form.priority as never, description: form.description },
      { onSuccess: () => { setForm({ category: 'REPAIR', description: '', priority: 'MEDIUM' }); setShowForm(false); } },
    );
  };

  const handleCreateOrder = (ticketId: string) => {
    const f = orderForms[ticketId];
    if (!f) return;
    createOrder.mutate(
      { ticketId, input: { responsible: f.responsible || undefined, cost: f.cost ? Number(f.cost) : undefined, scheduled_date: f.date || undefined } },
      { onSuccess: () => setOrderForms(prev => { const n = { ...prev }; delete n[ticketId]; return n; }) },
    );
  };

  const OPEN_STATUSES = new Set(['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS']);
  const MAINT_CAT_SET = new Set<string>(ROOM_MAINT_CATS);

  if (isLoading) return <ListSkeleton />;

  // Only show maintenance-type tickets (exclude operational complaints: KITCHEN_DIRTY, TRASH, etc.)
  const maintTickets = (tickets ?? []).filter(t => MAINT_CAT_SET.has(t.category));
  const open   = maintTickets.filter(t => OPEN_STATUSES.has(t.status));
  const closed = maintTickets.filter(t => !OPEN_STATUSES.has(t.status));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Tickets registrados desde Operaciones para esta habitación.
          <Link href="/admin/operations/tickets" className="ml-1 text-blue-500 hover:underline inline-flex items-center gap-0.5">
            Ver todos <ExternalLink className="h-3 w-3" />
          </Link>
        </p>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="mr-2 h-4 w-4" />Nuevo ticket
        </Button>
      </div>

      {/* New ticket form */}
      {showForm && (
        <div className="rounded-[14px] border p-4 space-y-3" style={{ background: '#F8F6F2', borderColor: 'rgba(0,0,0,0.1)' }}>
          <p className="font-semibold text-sm">Nuevo ticket de mantenimiento</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Categoría</label>
              <select className="w-full rounded-[10px] border px-3 py-2 text-sm bg-white"
                value={form.category} onChange={e => set('category', e.target.value)}>
                {TICKET_CATEGORIES.map(c => <option key={c} value={c}>{TICKET_CAT_LABELS[c]}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Prioridad</label>
              <select className="w-full rounded-[10px] border px-3 py-2 text-sm bg-white"
                value={form.priority} onChange={e => set('priority', e.target.value)}>
                {Object.entries(PRIORITY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Descripción</label>
            <input className="w-full rounded-[10px] border px-3 py-2 text-sm"
              placeholder="ej. Se cambió la puerta, se pintó el cuarto, falla la cerradura..."
              value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleCreateTicket} disabled={createTicket.isPending || !form.description.trim()}>
              {createTicket.isPending ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-2 h-3.5 w-3.5" />}
              Crear ticket
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {maintTickets.length === 0 && !showForm && (
        <EmptyState
          title="Sin tickets para esta habitación"
          description="Crea un ticket cuando hagas mantenimiento: pintura, cerradura, reparaciones. El gasto se registra automáticamente en Finanzas."
        />
      )}

      {/* Open tickets */}
      {open.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Abiertos ({open.length})</p>
          <div className="space-y-2">
            {open.map(ticket => {
              const showOrderForm = !!orderForms[ticket.id];
              const pColor = PRIORITY_COLOR[ticket.priority] ?? '#1D1D1F';
              return (
                <div key={ticket.id} className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
                  <div className="flex items-center gap-3 px-4 py-3 bg-white">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                      style={{ background: `${pColor}15` }}>
                      <Ticket className="h-4 w-4" style={{ color: pColor }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                          style={{ color: pColor, background: `${pColor}15` }}>
                          {TICKET_CAT_LABELS[ticket.category] ?? ticket.category}
                        </span>
                        <span className="text-xs text-muted-foreground">{PRIORITY_LABELS[ticket.priority] ?? ticket.priority}</span>
                      </div>
                      <p className="text-sm truncate mt-0.5">{ticket.description ?? '—'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={ticket.status} />
                      <button
                        onClick={() => setOrderForms(prev =>
                          showOrderForm
                            ? (({ [ticket.id]: _, ...rest }) => rest)(prev)
                            : { ...prev, [ticket.id]: { responsible: '', cost: '', date: new Date().toISOString().slice(0, 10) } }
                        )}
                        className="text-xs text-blue-500 hover:underline"
                      >
                        {showOrderForm ? 'Cancelar' : '+ Orden'}
                      </button>
                    </div>
                  </div>
                  {showOrderForm && (
                    <div className="border-t px-4 py-3 space-y-2" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
                      <p className="text-xs font-semibold text-muted-foreground">Crear orden de mantenimiento</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1 col-span-1">
                          <label className="text-xs text-muted-foreground">Costo (USD)</label>
                          <input type="number" step="0.01" className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
                            placeholder="0.00"
                            value={orderForms[ticket.id]?.cost ?? ''}
                            onChange={e => setOrderForms(p => ({ ...p, [ticket.id]: { ...p[ticket.id]!, cost: e.target.value } }))} />
                        </div>
                        <div className="space-y-1 col-span-1">
                          <label className="text-xs text-muted-foreground">Fecha</label>
                          <input type="date" className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
                            value={orderForms[ticket.id]?.date ?? ''}
                            onChange={e => setOrderForms(p => ({ ...p, [ticket.id]: { ...p[ticket.id]!, date: e.target.value } }))} />
                        </div>
                        <div className="space-y-1 col-span-1">
                          <label className="text-xs text-muted-foreground">Responsable</label>
                          <input className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
                            placeholder="Técnico"
                            value={orderForms[ticket.id]?.responsible ?? ''}
                            onChange={e => setOrderForms(p => ({ ...p, [ticket.id]: { ...p[ticket.id]!, responsible: e.target.value } }))} />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">Al completar, el costo se registra automáticamente en Gastos.</p>
                      <div className="flex gap-2">
                        <button onClick={() => handleCreateOrder(ticket.id)} disabled={createOrder.isPending}
                          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg"
                          style={{ background: '#0071E3', color: '#fff' }}>
                          <Check className="h-3 w-3" /> Crear orden
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Closed tickets */}
      {closed.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Historial ({closed.length})</p>
          <div className="space-y-1">
            {closed.map(ticket => (
              <div key={ticket.id} className="flex items-center gap-3 px-4 py-2.5 rounded-[10px] border"
                style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F8F6F2' }}>
                <Wrench className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{ticket.description ?? TICKET_CAT_LABELS[ticket.category] ?? ticket.category}</p>
                </div>
                <StatusBadge status={ticket.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Renewal sub-components ──────────────────────────────────────────────────

function RenewalBanner({
  contract,
  daysToExpiry,
  notifyDate,
}: {
  contract: { id: string; end_date?: string | null };
  daysToExpiry: number;
  notifyDate: Date;
}) {
  const setDecision = useSetRenewalDecision(contract.id);
  const { data: renewal } = useRenewalProcess(contract.id);

  const alreadySet = renewal?.admin_decision != null;
  const isRenew = renewal?.admin_decision === 'APPROVED';

  return (
    <div className="rounded-[14px] px-4 py-3 flex items-start gap-3"
      style={{ background: daysToExpiry <= 5 ? '#FFF1F0' : '#FFF8ED', border: '1px solid', borderColor: daysToExpiry <= 5 ? '#FF3B3033' : '#FF950033' }}>
      <span className="text-lg mt-0.5">{daysToExpiry <= 5 ? '🚨' : '⏰'}</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm" style={{ color: daysToExpiry <= 5 ? '#FF3B30' : '#FF9500' }}>
          Contrato vence en {daysToExpiry} día{daysToExpiry !== 1 ? 's' : ''}
          {' '}({contract.end_date ? formatDate(contract.end_date) : ''})
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Fecha límite para notificar al residente: <strong>{notifyDate.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
        </p>
        {alreadySet ? (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: isRenew ? '#E8F8EE' : '#FFF1F0', color: isRenew ? '#3DAA6E' : '#FF3B30' }}>
              {isRenew ? '✓ Programado: Renovar' : '✗ Programado: No renovar'}
            </span>
            <button
              className="text-xs text-muted-foreground underline"
              onClick={() => setDecision.mutate(isRenew ? 'NOT_RENEW' : 'RENEW')}
            >
              Cambiar
            </button>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-2">
            <p className="text-xs text-muted-foreground mr-1">Decisión:</p>
            <button
              disabled={setDecision.isPending}
              onClick={() => setDecision.mutate('RENEW')}
              className="text-xs font-medium px-3 py-1 rounded-full transition-opacity"
              style={{ background: '#E8F8EE', color: '#3DAA6E', opacity: setDecision.isPending ? 0.5 : 1 }}
            >
              ✓ Renovar
            </button>
            <button
              disabled={setDecision.isPending}
              onClick={() => setDecision.mutate('NOT_RENEW')}
              className="text-xs font-medium px-3 py-1 rounded-full transition-opacity"
              style={{ background: '#FFF1F0', color: '#FF3B30', opacity: setDecision.isPending ? 0.5 : 1 }}
            >
              ✗ No renovar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RenewalDecisionRow({ contractId }: { contractId: string }) {
  const { data: renewal } = useRenewalProcess(contractId);
  const setDecision = useSetRenewalDecision(contractId);

  const alreadySet = renewal?.admin_decision != null;
  const isRenew = renewal?.admin_decision === 'APPROVED';

  return (
    <div className="px-4 pb-3 flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground">Renovación:</span>
      {alreadySet ? (
        <>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ background: isRenew ? '#E8F8EE' : '#FFF1F0', color: isRenew ? '#3DAA6E' : '#FF3B30' }}>
            {isRenew ? '✓ Programado: Renovar' : '✗ Programado: No renovar'}
          </span>
          <button
            className="text-xs text-muted-foreground underline"
            onClick={() => setDecision.mutate(isRenew ? 'NOT_RENEW' : 'RENEW')}
          >
            Cambiar
          </button>
        </>
      ) : (
        <>
          <button
            disabled={setDecision.isPending}
            onClick={() => setDecision.mutate('RENEW')}
            className="text-xs font-medium px-3 py-1 rounded-full"
            style={{ background: '#E8F8EE', color: '#3DAA6E', opacity: setDecision.isPending ? 0.5 : 1 }}
          >
            ✓ Renovar
          </button>
          <button
            disabled={setDecision.isPending}
            onClick={() => setDecision.mutate('NOT_RENEW')}
            className="text-xs font-medium px-3 py-1 rounded-full"
            style={{ background: '#FFF1F0', color: '#FF3B30', opacity: setDecision.isPending ? 0.5 : 1 }}
          >
            ✗ No renovar
          </button>
        </>
      )}
    </div>
  );
}

// ─── Edit form (extracted to top level to avoid Fast Refresh instability) ────

interface EditFormProps {
  context: 'kpi' | 'row';
  quickDuration: number | null;
  kpiEditFocus: 'start' | 'end' | null;
  editForm: { start_date: string; end_date: string; monthly_rent: string };
  setEditForm: React.Dispatch<React.SetStateAction<{ start_date: string; end_date: string; monthly_rent: string }>>;
  setQuickDuration: React.Dispatch<React.SetStateAction<number | null>>;
  handleSave: () => void;
  isPending: boolean;
  isError: boolean;
  saveError: unknown;
  cancelEdit: () => void;
}

function EditForm({ context, quickDuration, kpiEditFocus, editForm, setEditForm, setQuickDuration, handleSave, isPending, isError, saveError, cancelEdit }: EditFormProps) {
  const periodSummary = (() => {
    if (!editForm.start_date || !editForm.end_date) return null;
    const s = new Date(editForm.start_date + 'T00:00:00');
    const e = new Date(editForm.end_date + 'T00:00:00');
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return null;
    const m = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1;
    return `${MONTH_NAMES_ES[s.getMonth()]} ${s.getFullYear()} → ${MONTH_NAMES_ES[e.getMonth()]} ${e.getFullYear()} · ${m} mes${m !== 1 ? 'es' : ''}`;
  })();

  const selectDuration = (months: number) => {
    setQuickDuration(months);
    if (editForm.start_date) {
      setEditForm(f => ({ ...f, end_date: calcEndDate(f.start_date, months) }));
    }
  };

  return (
    <div className="border-t px-4 py-4 space-y-3" style={{ borderColor: 'rgba(0,0,0,0.06)', background: context === 'kpi' ? '#F0F6FF' : '#F9F9FB' }}>
      {context === 'kpi' && (
        <p className="text-xs font-semibold text-blue-600">Editar contrato — los pagos se recalculan automáticamente al cambiar fechas</p>
      )}

      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">Duración del contrato</label>
        <div className="flex flex-wrap gap-1.5">
          {EDIT_DURATIONS.map(d => {
            const active = quickDuration === d.months;
            return (
              <button key={d.months} onClick={() => selectDuration(d.months)}
                className="text-xs font-semibold px-3 py-1.5 rounded-full transition-all"
                style={{
                  background: active ? '#0071E3' : '#F8F6F2',
                  color: active ? '#fff' : '#4A5568',
                  border: d.months === 3 && !active ? '1.5px dashed #0071E3' : '1.5px solid transparent',
                }}>
                {d.label}
                {d.months === 3 && <span className="ml-1 opacity-60 text-[10px]">▾</span>}
              </button>
            );
          })}
          {quickDuration === null && (
            <span className="text-xs px-3 py-1.5 rounded-full font-medium"
              style={{ background: '#FFF5E6', color: '#B86A00', border: '1px solid rgba(255,149,0,0.3)' }}>
              Personalizado
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Inicio</label>
          <input type="date"
            autoFocus={kpiEditFocus === 'start' || context === 'row'}
            className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
            style={{ outline: kpiEditFocus === 'start' ? '2px solid #FF9500' : undefined }}
            value={editForm.start_date}
            onChange={e => {
              const newStart = e.target.value;
              setEditForm(f => ({
                ...f,
                start_date: newStart,
                end_date: quickDuration && newStart ? calcEndDate(newStart, quickDuration) : f.end_date,
              }));
            }} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Fin</label>
          <input type="date"
            autoFocus={kpiEditFocus === 'end'}
            className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
            style={{ outline: kpiEditFocus === 'end' ? '2px solid #8FA0B0' : undefined }}
            value={editForm.end_date}
            onChange={e => {
              setEditForm(f => ({ ...f, end_date: e.target.value }));
              setQuickDuration(detectDuration(editForm.start_date, e.target.value));
            }} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Renta mensual</label>
          <input type="number" step="0.01" className="w-full rounded-[8px] border px-2 py-1.5 text-xs"
            value={editForm.monthly_rent}
            onChange={e => setEditForm(f => ({ ...f, monthly_rent: e.target.value }))} />
        </div>
      </div>

      {periodSummary && (
        <p className="text-xs font-medium px-3 py-1.5 rounded-lg inline-block"
          style={{ background: 'rgba(0,122,255,0.06)', color: '#1D1D1F' }}>
          {periodSummary}
        </p>
      )}

      {isError && (
        <p className="text-xs px-3 py-2 rounded-[8px]" style={{ background: '#FFF1F0', color: '#FF3B30' }}>
          Error: {(saveError as Error)?.message ?? 'No se pudo guardar el contrato'}
        </p>
      )}

      <div className="flex gap-2">
        <button onClick={handleSave} disabled={isPending}
          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg"
          style={{ background: '#0071E3', color: '#fff' }}>
          {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
          Guardar
        </button>
        <button onClick={cancelEdit}
          className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border">
          <X className="h-3 w-3" /> Cancelar
        </button>
      </div>
    </div>
  );
}

// ─── Resumen (con edición de contratos) ─────────────────────────────────────

function ResumenTab({ roomId }: { roomId: string }) {
  const { data: history, isLoading } = useRoomHistory(roomId);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ start_date: string; end_date: string; monthly_rent: string }>({
    start_date: '', end_date: '', monthly_rent: '',
  });
  const [kpiEditFocus, setKpiEditFocus] = useState<'start' | 'end' | null>(null);
  const [expandedKpi, setExpandedKpi] = useState<'revenue-total' | 'revenue-year' | 'months' | 'current' | null>(null);
  const [quickDuration, setQuickDuration] = useState<number | null>(3);
  const [showHistoricalForm, setShowHistoricalForm] = useState(false);
  const [historicalForm, setHistoricalForm] = useState({ start_date: '', end_date: '', monthly_rent: '' });
  const [historicalDuration, setHistoricalDuration] = useState<number | null>(3);
  const [nameQuery, setNameQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const updateContract = useUpdateContract(editingContractId ?? '');
  const createHistorical = useCreateHistoricalContract(roomId);
  const deleteContract = useDeleteRoomContract(roomId);
  const residentSearch = useResidentSearch(nameQuery);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  if (isLoading) return <ListSkeleton />;
  if (!history) return null;

  const currentContract = history.contracts.find(c => c.status === 'ACTIVE');
  const currentResident = currentContract
    ? [currentContract.first_name, currentContract.last_name].filter(Boolean).join(' ')
    : null;
  const currentMonths = currentContract
    ? Math.max(0, Math.ceil((new Date().getTime() - new Date(currentContract.start_date).getTime()) / (1000 * 60 * 60 * 24 * 30)))
    : 0;

  // Expiry / renewal logic
  const daysToExpiry = currentContract?.end_date
    ? Math.ceil((new Date(currentContract.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const notifyDate = currentContract?.end_date
    ? (() => { const d = new Date(currentContract.end_date); d.setDate(d.getDate() - 15); return d; })()
    : null;
  const isExpiringSoon = daysToExpiry !== null && daysToExpiry <= 15 && daysToExpiry >= 0;
  const years = Object.keys(history.revenueByYear).sort();
  const currentYear = new Date().getFullYear().toString();

  const startEdit = (c: typeof history.contracts[0], focus?: 'start' | 'end') => {
    const start = c.start_date?.slice(0, 10) ?? '';
    const end = c.end_date?.slice(0, 10) ?? '';
    setEditingContractId(c.id);
    setKpiEditFocus(focus ?? null);
    setQuickDuration(detectDuration(start, end) ?? 3);
    setEditForm({ start_date: start, end_date: end, monthly_rent: String(c.monthly_rent) });
  };

  const handleSave = () => {
    updateContract.mutate(
      { start_date: editForm.start_date || undefined, end_date: editForm.end_date || undefined,
        monthly_rent: editForm.monthly_rent ? Number(editForm.monthly_rent) : undefined },
      { onSuccess: () => { setEditingContractId(null); setKpiEditFocus(null); } },
    );
  };

  const cancelEdit = () => { setEditingContractId(null); setKpiEditFocus(null); };

  const kpiEditing = editingContractId === currentContract?.id && kpiEditFocus !== null;
  const toggleKpi = (key: typeof expandedKpi) => setExpandedKpi(v => v === key ? null : key);

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        {/* Revenue Total */}
        <button onClick={() => toggleKpi('revenue-total')} className="rounded-[16px] p-4 text-left transition-all"
          style={{ background: '#F5F9FF', border: expandedKpi === 'revenue-total' ? '1.5px solid #0071E3' : '1px solid rgba(0,122,255,0.12)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#1D1D1F' }}>Revenue total</p>
          <p className="mt-1 text-2xl font-bold">{formatMoney(history.totalRevenue)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{history.totalContracts} contrato{history.totalContracts !== 1 ? 's' : ''} · toca para ver</p>
        </button>

        {/* Revenue año actual */}
        <button onClick={() => toggleKpi('revenue-year')} className="rounded-[16px] p-4 text-left transition-all"
          style={{ background: '#F0FFF4', border: expandedKpi === 'revenue-year' ? '1.5px solid #34C759' : '1px solid rgba(52,199,89,0.15)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#1A7A35' }}>Revenue {currentYear}</p>
          <p className="mt-1 text-2xl font-bold">{formatMoney(history.revenueByYear[currentYear] ?? 0)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">año en curso · toca para ver</p>
        </button>

        {/* Meses rentada */}
        <div className="rounded-[16px] p-4 relative" style={{
          background: '#FFF5E6', border: kpiEditFocus === 'start' ? '1.5px solid #FF9500' : '1px solid rgba(255,149,0,0.15)',
        }}>
          <button onClick={() => toggleKpi('months')} className="w-full text-left">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#B86A00' }}>Meses rentada</p>
            <p className="mt-1 text-2xl font-bold">{history.totalMonthsOccupied}</p>
            <p className="text-xs text-muted-foreground mt-0.5">desde inicio · toca para ver</p>
          </button>
          {currentContract && (
            <button
              onClick={() => kpiEditing && kpiEditFocus === 'start' ? cancelEdit() : startEdit(currentContract, 'start')}
              className="absolute top-3 right-3 p-1 rounded-lg hover:bg-orange-100 transition-colors"
              title="Editar fecha de inicio" style={{ color: '#B86A00' }}>
              {kpiEditing && kpiEditFocus === 'start' ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Contrato actual */}
        <div className="rounded-[16px] p-4 relative" style={{
          background: '#F5F5F5', border: kpiEditFocus === 'end' ? '1.5px solid #8FA0B0' : '1px solid rgba(0,0,0,0.06)',
        }}>
          <button onClick={() => toggleKpi('current')} className="w-full text-left">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contrato actual</p>
            <p className="mt-1 text-2xl font-bold">{currentMonths}m</p>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{currentResident ?? 'Vacante'}</p>
          </button>
          {currentContract && (
            <button
              onClick={() => kpiEditing && kpiEditFocus === 'end' ? cancelEdit() : startEdit(currentContract, 'end')}
              className="absolute top-3 right-3 p-1 rounded-lg hover:bg-gray-200 transition-colors text-muted-foreground"
              title="Editar duración del contrato">
              {kpiEditing && kpiEditFocus === 'end' ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* KPI expansion panels */}
      {expandedKpi === 'revenue-total' && (
        <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(0,122,255,0.15)' }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#F5F9FF' }}>
            <p className="text-xs font-semibold text-blue-600">Ingresos por año</p>
            <button onClick={() => setExpandedKpi(null)} className="text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="divide-y">
            {Object.entries(history.revenueByYear).sort().map(([yr, total]) => {
              const months = history.revenueByMonth.filter(m => String(m.year) === yr);
              return (
                <div key={yr} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold">{yr}</span>
                    <span className="text-sm font-bold">{formatMoney(total)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {months.map(m => (
                      <span key={m.month} className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: 'rgba(0,122,255,0.08)', color: '#1D1D1F' }}>
                        {MONTH_NAMES_ES[m.month - 1]} {formatMoney(m.amount)}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="px-4 py-3 flex justify-between" style={{ background: '#F5F9FF' }}>
              <span className="text-xs font-semibold text-muted-foreground">TOTAL ACUMULADO</span>
              <span className="text-sm font-bold">{formatMoney(history.totalRevenue)}</span>
            </div>
          </div>
        </div>
      )}

      {expandedKpi === 'revenue-year' && (
        <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(52,199,89,0.2)' }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#F0FFF4' }}>
            <p className="text-xs font-semibold" style={{ color: '#1A7A35' }}>Desglose mensual {currentYear}</p>
            <button onClick={() => setExpandedKpi(null)} className="text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="px-4 py-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => {
              const m = history.revenueByMonth.find(x => x.year === Number(currentYear) && x.month === i + 1);
              const isPast = i + 1 <= new Date().getMonth() + 1;
              return (
                <div key={i} className="rounded-[10px] p-2.5 text-center"
                  style={{ background: m ? 'rgba(52,199,89,0.1)' : isPast ? '#FFF0F0' : '#F5F5F5' }}>
                  <p className="text-xs font-semibold" style={{ color: m ? '#1A7A35' : isPast ? '#FF3B30' : '#8FA0B0' }}>
                    {MONTH_NAMES_ES[i]}
                  </p>
                  <p className="text-xs mt-0.5 font-medium" style={{ color: m ? '#3DAA6E' : isPast ? '#FF3B30' : '#C7C7CC' }}>
                    {m ? formatMoney(m.amount) : isPast ? 'Sin pago' : '—'}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="px-4 py-2 border-t flex justify-between items-center" style={{ background: '#F0FFF4' }}>
            <span className="text-xs text-muted-foreground">
              {history.revenueByMonth.filter(m => String(m.year) === currentYear).length} meses cobrados
            </span>
            <span className="text-sm font-bold" style={{ color: '#1A7A35' }}>{formatMoney(history.revenueByYear[currentYear] ?? 0)}</span>
          </div>
        </div>
      )}

      {expandedKpi === 'months' && (
        <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(255,149,0,0.2)' }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#FFF5E6' }}>
            <p className="text-xs font-semibold" style={{ color: '#B86A00' }}>Historial de ocupación — meses por contrato</p>
            <button onClick={() => setExpandedKpi(null)} className="text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="divide-y">
            {history.contracts.map(c => {
              const name = [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Residente';
              const start = new Date(c.start_date);
              const end = c.end_date ? new Date(c.end_date) : new Date();
              const months = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth());
              const paid = history.revenueByMonth.filter(m => m.contract_id === c.id).reduce((s, m) => s + m.amount, 0);
              return (
                <div key={c.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{ background: c.status === 'ACTIVE' ? 'rgba(0,122,255,0.1)' : '#F8F6F2' }}>
                    <span className="text-xs font-bold" style={{ color: c.status === 'ACTIVE' ? '#1D1D1F' : '#8FA0B0' }}>
                      {months}m
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(c.start_date)} – {c.end_date ? formatDate(c.end_date) : 'hoy'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold">{formatMoney(paid)}</p>
                    <p className="text-xs text-muted-foreground">{formatMoney(c.monthly_rent)}/mes</p>
                  </div>
                </div>
              );
            })}
            <div className="px-4 py-2 flex justify-between items-center" style={{ background: '#FFF5E6' }}>
              <span className="text-xs font-semibold text-muted-foreground">TOTAL</span>
              <span className="text-xs font-bold">{history.totalMonthsOccupied} meses · {formatMoney(history.totalRevenue)}</span>
            </div>
          </div>
        </div>
      )}

      {expandedKpi === 'current' && currentContract && (
        <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#F5F5F5' }}>
            <p className="text-xs font-semibold text-muted-foreground">Detalles del contrato activo</p>
            <button onClick={() => setExpandedKpi(null)} className="text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="px-4 py-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Residente</p>
              <p className="text-sm font-semibold mt-0.5">{currentResident}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Renta mensual</p>
              <p className="text-sm font-semibold mt-0.5">{formatMoney(currentContract.monthly_rent)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Depósito</p>
              <p className="text-sm font-semibold mt-0.5">{formatMoney(currentContract.deposit_amount)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Inicio</p>
              <p className="text-sm font-semibold mt-0.5">{formatDate(currentContract.start_date)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Vencimiento</p>
              <p className="text-sm font-semibold mt-0.5">{currentContract.end_date ? formatDate(currentContract.end_date) : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tiempo activo</p>
              <p className="text-sm font-semibold mt-0.5">{currentMonths} meses</p>
            </div>
          </div>
          <div className="border-t px-4 py-3" style={{ background: '#F5F9FF' }}>
            <p className="text-xs font-semibold text-blue-600 mb-2">Pagos recibidos en este contrato</p>
            <div className="flex flex-wrap gap-1.5">
              {history.revenueByMonth
                .filter(m => m.contract_id === currentContract.id)
                .map(m => (
                  <span key={`${m.year}-${m.month}`} className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ background: 'rgba(0,122,255,0.08)', color: '#1D1D1F' }}>
                    {MONTH_NAMES_ES[m.month - 1]} {m.year} · {formatMoney(m.amount)}
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Inline edit form for KPI cards */}
      {kpiEditing && currentContract && (
        <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(0,122,255,0.2)' }}>
          <EditForm context="kpi" quickDuration={quickDuration} kpiEditFocus={kpiEditFocus}
            editForm={editForm} setEditForm={setEditForm} setQuickDuration={setQuickDuration}
            handleSave={handleSave} isPending={updateContract.isPending}
            isError={updateContract.isError} saveError={updateContract.error}
            cancelEdit={cancelEdit} />
        </div>
      )}

      {/* Revenue por año */}
      {years.length > 0 && (
        <div className="rounded-[16px] border p-4" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Revenue por año</p>
          <div className="space-y-2">
            {years.map(yr => {
              const rev = history.revenueByYear[yr] ?? 0;
              const maxRev = Math.max(...Object.values(history.revenueByYear));
              const pct = maxRev > 0 ? (rev / maxRev) * 100 : 0;
              return (
                <div key={yr} className="flex items-center gap-3">
                  <span className="w-12 text-xs font-medium text-muted-foreground shrink-0">{yr}</span>
                  <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: '#1D1D1F' }} />
                  </div>
                  <span className="w-24 text-xs font-semibold text-right shrink-0">{formatMoney(rev)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expiry alert banner */}
      {isExpiringSoon && currentContract && (
        <RenewalBanner contract={currentContract} daysToExpiry={daysToExpiry!} notifyDate={notifyDate!} />
      )}

      {/* Historial de contratos (editable) */}
      {history.contracts.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
            Historial de ocupación
            <span className="ml-2 normal-case font-normal text-muted-foreground/70">— toca ✏️ para corregir fechas o renta</span>
          </p>
          <div className="space-y-2">
            {history.contracts.map(c => {
              const name = [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Residente';
              const isEditing = editingContractId === c.id;
              const start = new Date(c.start_date);
              const end = c.end_date ? new Date(c.end_date) : new Date();
              const months = Math.max(0, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30)));
              const cNotifyDate = c.end_date
                ? (() => { const d = new Date(c.end_date); d.setDate(d.getDate() - 15); return d; })()
                : null;

              return (
                <div key={c.id} className="rounded-[14px] border overflow-hidden"
                  style={{ borderColor: 'rgba(0,0,0,0.07)', background: c.status === 'ACTIVE' ? '#F5F9FF' : '#F8F6F2' }}>
                  {/* Row */}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                      style={{ background: c.status === 'ACTIVE' ? 'rgba(0,122,255,0.1)' : '#F8F6F2' }}>
                      <Users className="h-4 w-4" style={{ color: c.status === 'ACTIVE' ? '#1D1D1F' : '#8FA0B0' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(c.start_date)} – {c.end_date ? formatDate(c.end_date) : 'hoy'} · {months}m
                      </p>
                      {/* Notification date — always visible on active contracts */}
                      {c.status === 'ACTIVE' && cNotifyDate && (
                        <p className="text-xs mt-0.5 font-medium" style={{ color: '#FF9500' }}>
                          Notificar antes del {cNotifyDate.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">{formatMoney(c.monthly_rent)}/mes</p>
                      <StatusBadge status={c.status} />
                    </div>
                    <button
                      onClick={() => isEditing && !kpiEditFocus ? cancelEdit() : startEdit(c)}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-muted-foreground shrink-0"
                    >
                      {isEditing && !kpiEditFocus ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                    </button>
                    {/* Delete button — only when not editing */}
                    {!isEditing && confirmDeleteId !== c.id && (
                      <button
                        onClick={() => setConfirmDeleteId(c.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground shrink-0"
                        title="Eliminar contrato"
                      >
                        <Trash2 className="h-4 w-4" style={{ color: '#FF3B30' }} />
                      </button>
                    )}
                  </div>

                  {/* Confirm delete inline */}
                  {confirmDeleteId === c.id && (
                    <div className="px-4 py-3 flex items-center gap-3 border-t"
                      style={{ background: '#FFF1F0', borderColor: 'rgba(255,59,48,0.15)' }}>
                      <p className="text-xs text-red-600 flex-1 font-medium">
                        ¿Eliminar contrato {c.contract_number ?? ''}? Se borrarán todos sus pagos.
                      </p>
                      <button
                        disabled={deleteContract.isPending}
                        onClick={() => deleteContract.mutate(c.id, { onSuccess: () => setConfirmDeleteId(null) })}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1"
                        style={{ background: '#FF3B30', color: '#fff' }}>
                        {deleteContract.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                        Eliminar
                      </button>
                      <button onClick={() => setConfirmDeleteId(null)}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg border">
                        Cancelar
                      </button>
                    </div>
                  )}

                  {/* Renewal decision — only on active contracts, outside of edit mode */}
                  {c.status === 'ACTIVE' && !isEditing && confirmDeleteId !== c.id && (
                    <RenewalDecisionRow contractId={c.id} />
                  )}

                  {/* Edit form inline on row (only when NOT triggered from KPI cards) */}
                  {isEditing && !kpiEditFocus && (
                    <EditForm context="row" quickDuration={quickDuration} kpiEditFocus={kpiEditFocus}
                      editForm={editForm} setEditForm={setEditForm} setQuickDuration={setQuickDuration}
                      handleSave={handleSave} isPending={updateContract.isPending}
                      isError={updateContract.isError} saveError={updateContract.error}
                      cancelEdit={cancelEdit} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {history.contracts.length === 0 && !showHistoricalForm && (
        <div className="text-center py-6 text-muted-foreground text-sm">
          Sin historial de ocupación registrado.
        </div>
      )}

      {/* Agregar ocupación pasada */}
      {!showHistoricalForm ? (
        <button
          onClick={() => setShowHistoricalForm(true)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-[12px] text-sm font-medium transition-colors"
          style={{ border: '1.5px dashed #C7C7CC', color: '#1D1D1F', background: 'transparent' }}
        >
          <Plus className="h-4 w-4" /> Registrar ocupación anterior
        </button>
      ) : (
        <div className="rounded-[14px] border p-4 space-y-4" style={{ borderColor: 'rgba(0,0,0,0.1)', background: '#F9F9FB' }}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Registrar ocupación pasada</p>
            <button onClick={() => setShowHistoricalForm(false)} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Nombre con autocompletado */}
          <div className="relative">
            <label className="text-xs text-muted-foreground mb-1 block">Nombre del residente</label>
            <input
              className="w-full rounded-[10px] border px-3 py-2 text-sm"
              style={{ borderColor: 'rgba(0,0,0,0.15)' }}
              placeholder="Escribe nombre o apellido para buscar..."
              value={nameQuery}
              onChange={e => { setNameQuery(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              autoComplete="off"
            />
            {/* Dropdown */}
            {showSuggestions && nameQuery.trim().length >= 1 && (
              <div className="absolute z-50 left-0 right-0 mt-1 rounded-[12px] border shadow-lg overflow-hidden"
                style={{ background: '#fff', borderColor: 'rgba(0,0,0,0.1)' }}>
                {residentSearch.isLoading && (
                  <p className="px-3 py-2 text-xs text-muted-foreground">Buscando...</p>
                )}
                {residentSearch.data?.length === 0 && !residentSearch.isLoading && (
                  <p className="px-3 py-2 text-xs text-muted-foreground italic">
                    No existe — se registrará como nuevo
                  </p>
                )}
                {(residentSearch.data ?? []).map(r => (
                  <button key={r.id} type="button"
                    className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onMouseDown={() => {
                      setNameQuery(`${r.first_name ?? ''} ${r.last_name ?? ''}`.trim());
                      setShowSuggestions(false);
                    }}>
                    <span className="font-medium">{r.first_name} {r.last_name}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{r.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Duración rápida */}
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Duración del contrato</label>
            <div className="flex gap-1.5 flex-wrap">
              {EDIT_DURATIONS.map(({ label, months }) => (
                <button
                  key={months}
                  onClick={() => {
                    setHistoricalDuration(months);
                    if (historicalForm.start_date) {
                      setHistoricalForm(f => ({ ...f, end_date: calcEndDate(f.start_date, months) }));
                    }
                  }}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-all"
                  style={{
                    background: historicalDuration === months ? '#0071E3' : '#F8F6F2',
                    color: historicalDuration === months ? '#fff' : '#4A5568',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Fechas */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Inicio</label>
              <input
                type="date"
                className="w-full rounded-[10px] border px-3 py-2 text-sm"
                style={{ borderColor: 'rgba(0,0,0,0.15)' }}
                value={historicalForm.start_date}
                onChange={e => {
                  const s = e.target.value;
                  setHistoricalForm(f => ({
                    ...f,
                    start_date: s,
                    end_date: historicalDuration && s ? calcEndDate(s, historicalDuration) : f.end_date,
                  }));
                }}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Fin</label>
              <input
                type="date"
                className="w-full rounded-[10px] border px-3 py-2 text-sm"
                style={{ borderColor: 'rgba(0,0,0,0.15)' }}
                value={historicalForm.end_date}
                onChange={e => setHistoricalForm(f => ({ ...f, end_date: e.target.value }))}
              />
            </div>
          </div>
          {historicalForm.start_date && historicalForm.end_date && (
            <p className="text-xs text-blue-500 -mt-2">
              {new Date(historicalForm.start_date + 'T00:00:00').toLocaleDateString('es', { month: 'short', year: 'numeric' })}
              {' → '}
              {new Date(historicalForm.end_date + 'T00:00:00').toLocaleDateString('es', { month: 'short', year: 'numeric' })}
            </p>
          )}

          {/* Renta mensual */}
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Renta mensual ($)</label>
            <input
              type="number"
              className="w-full rounded-[10px] border px-3 py-2 text-sm"
              style={{ borderColor: 'rgba(0,0,0,0.15)' }}
              placeholder="0.00"
              value={historicalForm.monthly_rent}
              onChange={e => setHistoricalForm(f => ({ ...f, monthly_rent: e.target.value }))}
            />
          </div>

          {/* Error display */}
          {createHistorical.isError && (
            <p className="text-xs px-3 py-2 rounded-[8px]" style={{ background: '#FFF1F0', color: '#FF3B30' }}>
              Error: {(createHistorical.error as Error)?.message ?? 'No se pudo guardar'}
            </p>
          )}

          {/* Acciones */}
          <div className="flex gap-2">
            <button
              disabled={createHistorical.isPending || !nameQuery.trim() || !historicalForm.start_date || !historicalForm.end_date || !historicalForm.monthly_rent}
              onClick={() => {
                const parts = nameQuery.trim().split(/\s+/);
                const first_name = parts[0] ?? '';
                const last_name = parts.slice(1).join(' ') || first_name;
                createHistorical.mutate(
                  {
                    first_name,
                    last_name,
                    start_date: historicalForm.start_date,
                    end_date: historicalForm.end_date,
                    monthly_rent: parseFloat(historicalForm.monthly_rent),
                  },
                  {
                    onSuccess: () => {
                      setShowHistoricalForm(false);
                      setHistoricalForm({ start_date: '', end_date: '', monthly_rent: '' });
                      setNameQuery('');
                      setHistoricalDuration(3);
                    },
                  },
                );
              }}
              className="flex-1 py-2 rounded-[10px] text-sm font-medium text-white disabled:opacity-40"
              style={{ background: '#0071E3' }}
            >
              {createHistorical.isPending ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              onClick={() => { setShowHistoricalForm(false); setNameQuery(''); setHistoricalForm({ start_date: '', end_date: '', monthly_rent: '' }); }}
              className="px-4 py-2 rounded-[10px] text-sm font-medium"
              style={{ background: '#F8F6F2', color: '#4A5568' }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Disponibilidad + Visit Slots ────────────────────────────────────────────

const DAY_ES_SHORT  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MON_ES_SHORT  = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function fmtSlotLabel(dt: string) {
  const d = new Date(dt);
  const h = d.getHours(), m = d.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  const mm = String(m).padStart(2, '0');
  return {
    date: `${DAY_ES_SHORT[d.getDay()]} ${d.getDate()} ${MON_ES_SHORT[d.getMonth()]}`,
    time: `${hh}:${mm} ${ap}`,
  };
}

function IOSToggle({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!on)}
      style={{
        width: 51, height: 31, borderRadius: 16,
        background: on ? '#34C759' : 'rgba(120,120,128,0.32)',
        border: 'none', padding: 2, cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center',
        justifyContent: on ? 'flex-end' : 'flex-start',
        transition: 'background .22s',
        flexShrink: 0, opacity: disabled ? 0.5 : 1,
      }}
    >
      <span style={{
        width: 27, height: 27, borderRadius: 14, background: '#fff',
        boxShadow: '0 2px 6px rgba(0,0,0,.18)',
        transition: 'all .22s',
        flexShrink: 0,
      }} />
    </button>
  );
}

function DisponibilidadTab({ roomId, propertyId, roomStatus }: { roomId: string; propertyId: string; roomStatus: string }) {
  const updateRoom = useUpdateRoom(roomId, propertyId);
  const { data: allSlots, isLoading: slotsLoading } = useVisitSlots();

  const isAvailable = roomStatus === 'AVAILABLE';
  const isOccupied  = roomStatus === 'OCCUPIED';
  const slots = (allSlots ?? []).filter(s => s.room_id === roomId);
  const upcoming = slots.filter(s => s.status === 'AVAILABLE').length;
  const booked   = slots.filter(s => s.status === 'BOOKED').length;

  function toggleAvailability() {
    if (isOccupied) return;
    updateRoom.mutate({ status: isAvailable ? 'MAINTENANCE' : 'AVAILABLE' });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Availability row ── */}
      <div style={{
        borderRadius: 18, border: '1px solid rgba(0,0,0,0.08)',
        background: '#fff', overflow: 'hidden',
        boxShadow: '0 1px 4px rgba(0,0,0,.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 20px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>Disponible para renta</p>
            <p style={{ fontSize: 13, color: '#8FA0B0', margin: '3px 0 0' }}>
              {isOccupied
                ? 'Habitación ocupada — activa disponibilidad cuando el residente salga'
                : isAvailable
                  ? 'Los candidatos que califican ven los horarios en su email'
                  : 'Activa para que los candidatos puedan agendar visitas'}
            </p>
          </div>
          <IOSToggle on={isAvailable} onChange={toggleAvailability} disabled={isOccupied || updateRoom.isPending} />
        </div>
        {isAvailable && (
          <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', padding: '12px 20px', background: 'rgba(52,199,89,.04)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', gap: 12 }}>
              {upcoming > 0 && (
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#1A7A35', background: 'rgba(52,199,89,.12)', borderRadius: 999, padding: '3px 10px' }}>
                  {upcoming} horario{upcoming !== 1 ? 's' : ''} libre{upcoming !== 1 ? 's' : ''}
                </span>
              )}
              {booked > 0 && (
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#E07A5F', background: 'rgba(224,122,95,.12)', borderRadius: 999, padding: '3px 10px' }}>
                  {booked} reservado{booked !== 1 ? 's' : ''}
                </span>
              )}
              {upcoming === 0 && booked === 0 && (
                <span style={{ fontSize: 11.5, color: '#8FA0B0' }}>Sin horarios configurados aún</span>
              )}
            </div>
            <Link href="/admin/entrevistas"
              style={{ fontSize: 13, fontWeight: 600, color: '#0071E3', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', flexShrink: 0 }}>
              Gestionar horarios
              <ChevronRight size={13} strokeWidth={2.5} />
            </Link>
          </div>
        )}
      </div>

      {/* ── Slots view ── */}
      <div>
        <p style={{ fontSize: 11, fontWeight: 700, color: '#8FA0B0', textTransform: 'uppercase', letterSpacing: '.08em', margin: '0 0 10px' }}>
          Próximos horarios
        </p>
          {slotsLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '20px 0', color: '#8FA0B0', fontSize: 13 }}>
              <Loader2 size={15} className="animate-spin" />Cargando…
            </div>
          ) : slots.length === 0 ? (
            <div style={{ borderRadius: 16, border: '1.5px dashed rgba(0,0,0,.10)', padding: '32px 20px', textAlign: 'center' }}>
              <Calendar size={28} color="#C7C7CC" strokeWidth={1.5} style={{ margin: '0 auto 10px' }} />
              <p style={{ fontSize: 15, fontWeight: 600, color: '#6E6E73', margin: 0 }}>Sin horarios</p>
              <p style={{ fontSize: 13, color: '#AEAEB2', margin: '4px 0 14px' }}>Ve a Entrevistas para agregar fechas y horas disponibles</p>
              <Link href="/admin/entrevistas"
                style={{ fontSize: 13, fontWeight: 600, color: '#fff', background: '#0071E3', padding: '8px 18px', borderRadius: 999, textDecoration: 'none', display: 'inline-block' }}>
                Ir a Entrevistas
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {slots.slice().sort((a, b) => new Date(a.slot_datetime).getTime() - new Date(b.slot_datetime).getTime()).map(s => {
                const lbl = fmtSlotLabel(s.slot_datetime);
                const isBooked = s.status === 'BOOKED';
                return (
                  <div key={s.id} style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    borderRadius: 14, border: `1px solid ${isBooked ? 'rgba(61,170,110,.2)' : 'rgba(0,0,0,.07)'}`,
                    background: isBooked ? 'rgba(61,170,110,.04)' : '#FAFAFA',
                    padding: '12px 16px',
                  }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: isBooked ? 'rgba(61,170,110,.12)' : 'rgba(0,0,0,.04)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 15, fontWeight: 800, color: isBooked ? '#3DAA6E' : '#1D1D1F', lineHeight: 1.1 }}>
                        {new Date(s.slot_datetime).getDate()}
                      </span>
                      <span style={{ fontSize: 9, fontWeight: 600, color: isBooked ? '#3DAA6E' : '#8FA0B0', textTransform: 'uppercase', letterSpacing: '.03em' }}>
                        {MON_ES_SHORT[new Date(s.slot_datetime).getMonth()]}
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 15, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>{lbl.time}</p>
                      <p style={{ fontSize: 11.5, color: '#8FA0B0', margin: '2px 0 0' }}>{lbl.date} · {s.duration_min ?? 40} min</p>
                    </div>
                    {isBooked && s.prospect_first_name && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#3DAA6E', background: 'rgba(61,170,110,.1)', padding: '3px 10px', borderRadius: 999, flexShrink: 0 }}>
                        {s.prospect_first_name}
                      </span>
                    )}
                    {!isBooked && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#8FA0B0', flexShrink: 0 }}>Libre</span>
                    )}
                  </div>
                );
              })}
              <Link href="/admin/entrevistas"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px', borderRadius: 14, border: '1.5px dashed rgba(0,113,227,.25)', color: '#0071E3', fontSize: 13, fontWeight: 600, textDecoration: 'none', marginTop: 2, transition: 'background .12s' }}>
                <Plus size={14} strokeWidth={2.5} />
                Agregar horarios en Entrevistas
              </Link>
            </div>
          )}
      </div>
    </div>
  );
}

// ─── Tabs container that also loads active resident ───────────────────────────

function ActiveResidentTabs({ roomId, propertyId, roomStatus }: { roomId: string; propertyId: string; roomStatus: string }) {
  const { data: history } = useRoomHistory(roomId);

  const activeContract = history?.contracts.find(c => ['ACTIVE','SENT','SIGNED'].includes(c.status));
  const residentId  = activeContract?.resident_id ?? '';
  const userId      = activeContract?.user_id ?? '';
  const residentName = activeContract
    ? [activeContract.first_name, activeContract.last_name].filter(Boolean).join(' ')
    : '';

  return (
    <Tabs defaultValue="disponibilidad">
      <TabsList className="flex overflow-x-auto gap-0.5 h-auto p-1 w-full justify-start [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' } as React.CSSProperties}>
        <TabsTrigger value="disponibilidad" className="shrink-0 gap-1.5">
          <Calendar className="h-3.5 w-3.5" />Disponibilidad
        </TabsTrigger>
        <TabsTrigger value="resumen" className="shrink-0 gap-1.5">
          <TrendingUp className="h-3.5 w-3.5" />Resumen
        </TabsTrigger>
        <TabsTrigger value="inventario" className="shrink-0 gap-1.5">
          <Package className="h-3.5 w-3.5" />Inventario
        </TabsTrigger>
        <TabsTrigger value="mantenimiento" className="shrink-0 gap-1.5">
          <Wrench className="h-3.5 w-3.5" />Mantenimiento
        </TabsTrigger>
        <TabsTrigger value="acceso" className="shrink-0 gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />Acceso
        </TabsTrigger>
        <TabsTrigger value="invitacion" className="shrink-0 gap-1.5">
          <Send className="h-3.5 w-3.5" />Invitacion
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        <TabsContent value="disponibilidad">
          <DisponibilidadTab roomId={roomId} propertyId={propertyId} roomStatus={roomStatus} />
        </TabsContent>
        <TabsContent value="resumen"><ResumenTab roomId={roomId} /></TabsContent>
        <TabsContent value="inventario"><InventarioTab roomId={roomId} /></TabsContent>
        <TabsContent value="mantenimiento"><MantenimientoTab roomId={roomId} propertyId={propertyId} /></TabsContent>
        <TabsContent value="acceso">
          <ResourceAccessTab residentId={residentId} residentName={residentName} />
        </TabsContent>
        <TabsContent value="invitacion">
          <InvitationTab userId={userId} residentName={residentName} />
        </TabsContent>
      </div>
    </Tabs>
  );
}

// ─── Acceso a Áreas ───────────────────────────────────────────────────────────

const ALL_RESOURCES: { key: string; label: string; icon: React.ReactNode }[] = [
  { key: 'KITCHEN', label: 'Cocina',     icon: <Utensils className="h-4 w-4" /> },
  { key: 'LAUNDRY', label: 'Lavandería', icon: <Wind className="h-4 w-4" /> },
  { key: 'PARKING', label: 'Parking',    icon: <Car className="h-4 w-4" /> },
  { key: 'GYM',     label: 'Gimnasio',   icon: <Dumbbell className="h-4 w-4" /> },
];

function ResourceAccessTab({ residentId, residentName }: { residentId: string; residentName: string }) {
  const accessQ  = useResidentResourceAccess(residentId);
  const updateMut = useUpdateResidentResourceAccess();
  const [saved, setSaved] = React.useState(false);

  const allowed = accessQ.data?.allowed_resources ?? [];

  function toggle(key: string) {
    const next = allowed.includes(key)
      ? allowed.filter(k => k !== key)
      : [...allowed, key];
    updateMut.mutate({ residentId, allowedResources: next }, {
      onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 2500); },
    });
  }

  if (!residentId) return (
    <EmptyState
      title="Sin residente activo"
      description="Cuando asignes un residente a esta habitación, podrás controlar su acceso a las áreas comunes desde aquí."
    />
  );

  if (accessQ.isLoading) return <ListSkeleton />;

  return (
    <div className="max-w-sm space-y-4">
      <div>
        <p className="text-sm font-semibold">{residentName}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Activa o desactiva el acceso a cada área común. Los cambios aplican inmediatamente.
        </p>
      </div>

      <div className="space-y-2">
        {ALL_RESOURCES.map(r => {
          const on = allowed.includes(r.key);
          return (
            <button
              key={r.key}
              onClick={() => toggle(r.key)}
              disabled={updateMut.isPending}
              className="w-full flex items-center justify-between rounded-xl border p-4 transition-colors hover:bg-accent"
              style={{ borderColor: on ? '#1D1D1F' : undefined, background: on ? '#EBF5F3' : undefined }}
            >
              <div className="flex items-center gap-3">
                <span style={{ color: on ? '#1D1D1F' : '#8FA0B0' }}>{r.icon}</span>
                <span className="text-sm font-medium">{r.label}</span>
              </div>
              <div style={{
                width: 44, height: 26, borderRadius: 14, padding: 3,
                background: on ? '#1D1D1F' : '#D1D1D6',
                display: 'flex', alignItems: 'center',
                justifyContent: on ? 'flex-end' : 'flex-start',
                transition: 'background .2s',
              }}>
                <div style={{ width: 20, height: 20, borderRadius: 10, background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.2)' }} />
              </div>
            </button>
          );
        })}
      </div>

      {saved && (
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: '#3DAA6E' }}>
          <CheckCircle className="h-4 w-4" />
          Acceso actualizado
        </div>
      )}
      {updateMut.isError && (
        <p className="text-sm text-destructive">
          Error al guardar. Intenta de nuevo.
        </p>
      )}
    </div>
  );
}

// ─── Puerta en marcha (Invitation) ────────────────────────────────────────────

function InvitationTab({ userId, residentName }: { userId: string; residentName: string }) {
  const sendMut = useGenerateClaimToken();
  const [result, setResult] = React.useState<{ claim_url: string; email_sent: boolean } | null>(null);
  const [copied, setCopied] = React.useState(false);

  if (!userId) return (
    <EmptyState
      title="Sin residente activo"
      description="Cuando haya un residente con contrato activo en esta habitación, podrás enviarle la invitación para que active su acceso al portal."
    />
  );

  function handleSend() {
    sendMut.mutate(userId, {
      onSuccess: (data) => setResult(data),
    });
  }

  function copyLink() {
    if (result?.claim_url) {
      navigator.clipboard.writeText(result.claim_url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    }
  }

  return (
    <div className="max-w-sm space-y-4">
      <div>
        <p className="text-sm font-semibold">{residentName}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Genera un enlace de activacion y envialo al residente. El residente seguira el enlace para crear su PIN y activar su cuenta en el portal.
        </p>
      </div>

      {!result && (
        <Button
          onClick={handleSend}
          disabled={sendMut.isPending}
          className="w-full gap-2"
        >
          <Send className="h-4 w-4" />
          {sendMut.isPending ? 'Generando enlace...' : 'Enviar invitacion al residente'}
        </Button>
      )}

      {sendMut.isError && (
        <p className="text-sm text-destructive">
          Error al enviar la invitacion. Intenta de nuevo.
        </p>
      )}

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl p-3" style={{ background: '#E8F8EC' }}>
            <CheckCircle className="h-5 w-5 shrink-0" style={{ color: '#3DAA6E' }} />
            <p className="text-sm font-semibold" style={{ color: '#3DAA6E' }}>
              {result.email_sent ? 'Enlace enviado por correo' : 'Enlace generado — copia y envia manualmente'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Enlace de activacion</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-lg border px-3 py-2 text-xs text-muted-foreground overflow-hidden text-ellipsis whitespace-nowrap" style={{ background: '#F8F6F2' }}>
                {result.claim_url}
              </code>
              <Button size="sm" variant="outline" onClick={copyLink}>
                {copied ? <Check className="h-3.5 w-3.5" /> : 'Copiar'}
              </Button>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => { setResult(null); sendMut.reset(); }}
            className="w-full"
          >
            Generar nuevo enlace
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RoomDetailPage() {
  const params = useParams<{ id: string; roomId: string }>();
  const { data: room, isLoading, isError, error, refetch } = useRoom(params.roomId);
  const { data: property } = useProperty(params.id);
  const { data: roomHistory } = useRoomHistory(params.roomId);
  const updateRoom = useUpdateRoom(params.roomId, params.id);
  const [showGenerarContrato, setShowGenerarContrato] = useState(false);

  const activeContract = roomHistory?.contracts.find(c => ['ACTIVE','SENT','SIGNED'].includes(c.status));
  const activeResidentId = activeContract?.resident_id;
  const activeResidentName = activeContract
    ? [activeContract.first_name, activeContract.last_name].filter(Boolean).join(' ')
    : undefined;

  if (isLoading) return <DetailSkeleton />;
  if (isError || !room) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <div>
      <Link
        href={`/admin/properties/${params.id}`}
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a propiedad
      </Link>

      <PageHeader
        title={`Habitación ${room.name}`}
        description={room.description ?? undefined}
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={() => setShowGenerarContrato(true)}
              style={{
                height: 36, padding: '0 12px', borderRadius: 10,
                background: '#0071E3', color: '#fff',
                fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <FileText style={{ width: 14, height: 14 }} />
              <span className="hidden sm:inline">Generar Contrato PDF</span>
            </button>
            <EditRoomDialog room={room} propertyId={params.id} />
          </div>
        }
      />

      {showGenerarContrato && (
        <GenerarContratoModal
          roomName={room.name}
          propertyAddress={property?.address ?? '116 Raspberry Lane, Smyrna, TN 37167'}
          propertyCity={property?.city ?? 'Smyrna'}
          propertyState={property?.state ?? 'Tennessee'}
          monthlyRent={Number(room.monthly_rent)}
          depositAmount={Number(room.deposit_amount)}
          propertyId={params.id}
          roomId={params.roomId}
          residentId={activeResidentId}
          residentName={activeResidentName}
          onClose={() => setShowGenerarContrato(false)}
        />
      )}

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center gap-6 p-4">
          <PhotoUploader
            entityType="room"
            entityId={room.id}
            currentUrl={room.photo_url}
            size={72}
            onUpdate={url => updateRoom.mutateAsync({ photo_url: url })}
          />
          <StatusBadge status={room.status} />
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Renta mensual</p>
            <p className="text-lg font-bold">{formatMoney(room.monthly_rent)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Depósito</p>
            <p className="text-lg font-bold">{formatMoney(room.deposit_amount)}</p>
          </div>
          {room.sqm != null && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Ruler className="h-4 w-4" />{room.sqm} m²
            </div>
          )}
          {room.capacity != null && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />Capacidad {room.capacity} persona{room.capacity !== 1 ? 's' : ''}
            </div>
          )}
        </CardContent>
      </Card>

      <ActiveResidentTabs roomId={room.id} propertyId={params.id} roomStatus={room.status} />
    </div>
  );
}
