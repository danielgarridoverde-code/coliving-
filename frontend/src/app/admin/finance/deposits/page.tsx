'use client';

import { useState } from 'react';
import { HandCoins, Plus, Trash2, Send, CheckCircle, ChevronDown, ChevronRight, AlertCircle, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/data/status-badge';
import { DownloadReceiptButton } from '@/components/receipts/download-receipt-button';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useDepositsPaged, useDepositStatement, useAddDeduction, useRemoveDeduction, useSendStatement, useAcknowledgeDeposit, useCreateDeposit, useDeposits, useRefundDeposit, useRevertDeposit, useUpdateDepositAmount } from '@/features/finance-ops/hooks';
import { useContracts } from '@/features/contracts/hooks';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { formatMoney, formatDate } from '@/lib/utils';
import type { Deposit } from '@/types/domain';

const DEDUCTION_CATEGORIES = [
  { value: 'REPAIR', label: 'Reparación' },
  { value: 'CLEANING', label: 'Limpieza' },
  { value: 'DAMAGE', label: 'Daño' },
  { value: 'UNPAID_RENT', label: 'Renta impaga' },
  { value: 'OTHER', label: 'Otro' },
];

const CAT_LABELS: Record<string, string> = Object.fromEntries(DEDUCTION_CATEGORIES.map(c => [c.value, c.label]));

const STATUS_ORDER = ['PENDING', 'COMPLETE', 'SETTLED', 'ACKNOWLEDGED', 'PARTIAL_RETURN', 'FULL_RETURN', 'RETAINED'] as const;

function DepositDetail({ deposit }: { deposit: Deposit }) {
  const [open, setOpen] = useState(false);
  const [showAddDed, setShowAddDed] = useState(false);
  const [showAck, setShowAck] = useState(false);
  const [newDed, setNewDed] = useState({ description: '', category: 'REPAIR', amount: '' });
  const [ackName, setAckName] = useState('');

  const [showRefund, setShowRefund] = useState(false);

  const stmt = useDepositStatement(deposit.id);
  const addDed = useAddDeduction(deposit.id);
  const removeDed = useRemoveDeduction(deposit.id);
  const sendStmt = useSendStatement(deposit.id);
  const acknowledge = useAcknowledgeDeposit(deposit.id);
  const refund = useRefundDeposit(deposit.id);
  const revert = useRevertDeposit();
  const updateAmt = useUpdateDepositAmount();
  const [editAmt, setEditAmt] = useState<string | null>(null);

  const editable = !['RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN', 'ACKNOWLEDGED', 'SETTLED'].includes(deposit.status);

  const d = stmt.data?.deposit;
  const deductions = stmt.data?.deductions ?? [];
  const residentName = [deposit.resident_first_name, deposit.resident_last_name].filter(Boolean).join(' ');
  const location = [deposit.property_name, deposit.room_name].filter(Boolean).join(' · ');

  const isFinal = ['RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN', 'ACKNOWLEDGED'].includes(deposit.status);

  return (
    <div style={{ background:'#fff', borderRadius:16, border: open ? '1px solid rgba(0,0,0,.4)' : '1px solid rgba(0,0,0,.06)', boxShadow:'0 2px 16px rgba(0,0,0,.06)', overflow:'hidden', transition:'border-color .2s' }}>
      <div style={{ padding:'14px 16px' }}>
        {/* Header row */}
        <div
          className="flex items-start justify-between gap-2 cursor-pointer"
          onClick={() => { setOpen(!open); }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {open ? <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />}
            <div className="min-w-0">
              <p className="font-semibold truncate">{residentName || 'Depósito'}</p>
              <p className="text-xs text-muted-foreground truncate">{location}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-bold">{formatMoney(deposit.amount)}</span>
            <StatusBadge status={deposit.status} />
          </div>
        </div>

        {/* Expanded panel */}
        {open && (
          <div className="mt-4 space-y-4">
            {stmt.isLoading && <div className="text-xs text-muted-foreground">Cargando detalles...</div>}

            {/* Editar monto del depósito (solo si no está liquidado) */}
            {editable && (
              <div style={{ background:'#F5F5F7', borderRadius:12, padding:'10px 12px' }}>
                {editAmt === null ? (
                  <div className="flex items-center justify-between">
                    <span style={{ fontSize:13, color:'#5F7488' }}>Monto del depósito: <strong style={{ color:'#1D1D1F' }}>{formatMoney(deposit.amount)}</strong></span>
                    <button onClick={() => setEditAmt(String(deposit.amount))} style={{ fontSize:12, fontWeight:700, color:'#0071E3', background:'none', border:'none', cursor:'pointer' }}>Editar</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input type="number" step="0.01" value={editAmt} onChange={e => setEditAmt(e.target.value)}
                      style={{ flex:1, height:38, borderRadius:10, border:'1px solid rgba(0,0,0,.15)', padding:'0 10px', fontSize:14 }} autoFocus />
                    <button onClick={() => { const a = Number(editAmt); if (a >= 0) updateAmt.mutate({ depositId: deposit.id, amount: a }, { onSuccess: () => setEditAmt(null) }); }}
                      disabled={updateAmt.isPending}
                      style={{ height:38, padding:'0 14px', borderRadius:10, background:'#0071E3', color:'#fff', border:'none', fontSize:13, fontWeight:600, cursor:'pointer' }}>
                      {updateAmt.isPending ? '…' : 'Guardar'}
                    </button>
                    <button onClick={() => setEditAmt(null)} style={{ height:38, padding:'0 10px', borderRadius:10, background:'transparent', border:'1px solid rgba(0,0,0,.12)', color:'#5F7488', fontSize:13, cursor:'pointer' }}>Cancelar</button>
                  </div>
                )}
                {updateAmt.isError && <p style={{ fontSize:12, color:'#FF3B30', marginTop:6 }}>No se pudo actualizar (¿ya está liquidado?).</p>}
              </div>
            )}
            <div className="flex justify-end">
              <DownloadReceiptButton endpoint={`/deposits/${deposit.id}/receipt-data`} label={isFinal ? 'Recibo de reembolso' : 'Recibo de depósito'} />
            </div>

            {/* Summary row */}
            {d && (
              <div className="grid grid-cols-3 gap-2 text-sm bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Depósito</p>
                  <p className="font-bold">{formatMoney(d.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Deducciones</p>
                  <p className="font-bold text-red-600">{formatMoney(d.deduction_total ?? 0)}</p>
                </div>
                <div>
                  {Number(d.balance_due ?? 0) > 0 ? (
                    <>
                      <p className="text-xs text-red-500 font-semibold">Saldo deudor</p>
                      <p className="font-bold text-red-600">{formatMoney(d.balance_due)}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-green-600 font-semibold">Reembolso</p>
                      <p className="font-bold text-green-600">{formatMoney(d.refund_amount ?? 0)}</p>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Deductions list */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Deducciones ({deductions.length})
                </p>
                {!isFinal && (
                  <button
                    onClick={() => setShowAddDed(true)}
                    className="flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs text-white font-medium"
                  >
                    <Plus className="h-3 w-3" /> Agregar
                  </button>
                )}
              </div>

              {deductions.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin deducciones. El depósito se devuelve completo.</p>
              ) : (
                <div className="space-y-1.5">
                  {deductions.map(ded => (
                    <div key={ded.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{ded.description}</p>
                        <p className="text-xs text-muted-foreground">{CAT_LABELS[ded.category] ?? ded.category} · {ded.created_by_name ?? 'sistema'}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-red-600">{formatMoney(ded.amount)}</span>
                        {!isFinal && (
                          <button
                            onClick={() => removeDed.mutate(ded.id)}
                            className="text-gray-400 hover:text-red-500 rounded p-0.5"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add deduction inline form */}
            {showAddDed && (
              <div className="rounded-xl border border-dashed p-3 space-y-2 bg-blue-50/50 dark:bg-blue-900/10">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Nueva deducción</p>
                  <button onClick={() => setShowAddDed(false)}><X className="h-3.5 w-3.5" /></button>
                </div>
                <input
                  placeholder="Descripción (ej. Reparación puerta baño)"
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800"
                  value={newDed.description}
                  onChange={e => setNewDed(f => ({ ...f, description: e.target.value }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800"
                    value={newDed.category}
                    onChange={e => setNewDed(f => ({ ...f, category: e.target.value }))}
                  >
                    {DEDUCTION_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                  <input
                    type="number"
                    placeholder="Monto $"
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800"
                    value={newDed.amount}
                    onChange={e => setNewDed(f => ({ ...f, amount: e.target.value }))}
                  />
                </div>
                <button
                  disabled={!newDed.description.trim() || !newDed.amount || addDed.isPending}
                  onClick={() => addDed.mutate(
                    { description: newDed.description.trim(), category: newDed.category, amount: Number(newDed.amount) },
                    { onSuccess: () => { setShowAddDed(false); setNewDed({ description: '', category: 'REPAIR', amount: '' }); } }
                  )}
                  className="w-full rounded-lg bg-blue-600 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                >
                  {addDed.isPending ? 'Agregando...' : 'Agregar deducción'}
                </button>
              </div>
            )}

            {/* Devolver depósito — resolución en 1 paso */}
            {!isFinal && (() => {
              const dedTotal = Number(d?.deduction_total ?? 0);
              const willReturn = Math.max(0, Number(deposit.amount) - dedTotal);
              return (
                <div className="rounded-xl border p-3 space-y-3" style={{ borderColor: 'rgba(0,0,0,.1)', background: 'rgba(0,113,227,.04)' }}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold" style={{ color: '#1D1D1F' }}>Devolver depósito</p>
                    {!showRefund && (
                      <button
                        onClick={() => setShowRefund(true)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                        style={{ background: '#0071E3' }}
                      >
                        Resolver
                      </button>
                    )}
                  </div>

                  {showRefund && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Depósito {formatMoney(deposit.amount)}
                        {dedTotal > 0 && <> · retenciones itemizadas {formatMoney(dedTotal)}</>}
                      </p>

                      {/* Opción parcial: solo si ya hay retenciones cargadas */}
                      {dedTotal > 0 && (
                        <button
                          disabled={refund.isPending}
                          onClick={() => refund.mutate({ mode: 'PARTIAL' }, { onSuccess: () => setShowRefund(false) })}
                          className="w-full rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50"
                          style={{ borderColor: 'rgba(0,0,0,.12)' }}
                        >
                          <span className="font-semibold">Cubrir reparaciones (parcial)</span>
                          <span className="block text-xs text-muted-foreground">
                            Retiene {formatMoney(dedTotal)} · devuelve {formatMoney(willReturn)} al residente
                          </span>
                        </button>
                      )}

                      <button
                        disabled={refund.isPending}
                        onClick={() => refund.mutate({ mode: 'FULL' }, { onSuccess: () => setShowRefund(false) })}
                        className="w-full rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50"
                        style={{ borderColor: 'rgba(52,199,89,.4)', background: 'rgba(52,199,89,.06)' }}
                      >
                        <span className="font-semibold" style={{ color: '#1A7A35' }}>Devolver 100%</span>
                        <span className="block text-xs text-muted-foreground">
                          Sin retenciones · devuelve {formatMoney(deposit.amount)}
                          {dedTotal > 0 && <> (elimina las retenciones cargadas)</>}
                        </span>
                      </button>

                      <button
                        disabled={refund.isPending}
                        onClick={() => refund.mutate({ mode: 'RETAIN' }, { onSuccess: () => setShowRefund(false) })}
                        className="w-full rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50"
                        style={{ borderColor: 'rgba(255,59,48,.35)', background: 'rgba(255,59,48,.05)' }}
                      >
                        <span className="font-semibold" style={{ color: '#C4271E' }}>Retener 100%</span>
                        <span className="block text-xs text-muted-foreground">
                          El coliving se queda el depósito completo · devuelve $0
                        </span>
                      </button>

                      <div className="flex items-center gap-2 pt-1">
                        <button onClick={() => setShowRefund(false)} className="flex-1 rounded-lg border py-1.5 text-xs" style={{ borderColor: 'rgba(0,0,0,.12)' }}>
                          Cancelar
                        </button>
                        {refund.isPending && <span className="text-xs text-muted-foreground">Procesando…</span>}
                      </div>
                      {refund.isError && <p className="text-xs text-destructive">No se pudo resolver. Intenta de nuevo.</p>}
                      <p className="text-[11px] text-muted-foreground pt-1">
                        Al resolver se genera el recibo de reembolso descargable con el detalle de lo retenido y lo devuelto.
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              {!['SETTLED', 'ACKNOWLEDGED', 'RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN'].includes(deposit.status) && (
                <button
                  onClick={() => sendStmt.mutate()}
                  disabled={sendStmt.isPending}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendStmt.isPending ? 'Enviando...' : 'Enviar estado de cuenta'}
                </button>
              )}

              {deposit.status === 'SETTLED' && !d?.resident_acknowledged_at && (
                <div className="flex flex-col w-full gap-1">
                  <div className="flex items-center gap-1.5 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 px-3 py-2 text-xs text-yellow-700 dark:text-yellow-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    Estado de cuenta enviado {d?.statement_sent_at ? formatDate(d.statement_sent_at) : ''}. Pendiente firma del residente.
                  </div>
                  {!showAck ? (
                    <button onClick={() => setShowAck(true)} className="w-full rounded-lg border py-2 text-sm">
                      Registrar firma digital del residente
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-green-200 p-3 bg-green-50/50 dark:bg-green-900/10">
                      <p className="text-xs text-muted-foreground">El residente escribe su nombre completo para confirmar recibo del estado de cuenta.</p>
                      <input
                        placeholder="Nombre completo del residente"
                        className="w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                        value={ackName}
                        onChange={e => setAckName(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button onClick={() => setShowAck(false)} className="flex-1 rounded-lg border py-1.5 text-sm">Cancelar</button>
                        <button
                          disabled={!ackName.trim() || acknowledge.isPending}
                          onClick={() => acknowledge.mutate(ackName, { onSuccess: () => setShowAck(false) })}
                          className="flex-1 rounded-lg bg-green-600 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                        >
                          {acknowledge.isPending ? 'Firmando...' : 'Confirmar firma'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {d?.resident_acknowledged_at && (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-900/20 px-3 py-2 text-sm text-green-700 dark:text-green-400 w-full">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-medium">Firmado digitalmente</p>
                    <p className="text-xs">{d.resident_acknowledgment_name} · {formatDate(d.resident_acknowledged_at)}</p>
                  </div>
                </div>
              )}

              {deposit.status === 'ACKNOWLEDGED' && (
                Number((d?.refund_amount ?? 0)) > 0 ? (
                  <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 text-sm w-full">
                    <p className="font-semibold text-blue-700 dark:text-blue-400">Reembolso pendiente de envío</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Monto a devolver: <strong>{formatMoney(d?.refund_amount ?? 0)}</strong> · Coordinar transferencia o efectivo con el residente.
                    </p>
                  </div>
                ) : Number(d?.balance_due ?? 0) > 0 ? (
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm w-full">
                    <p className="font-semibold text-red-700 dark:text-red-400">Saldo pendiente del residente</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      El residente debe pagar: <strong>{formatMoney(d?.balance_due ?? 0)}</strong> (las deducciones superaron el depósito).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3 text-sm w-full">
                    <p className="text-muted-foreground">El depósito fue consumido exactamente. No hay reembolso ni saldo.</p>
                  </div>
                )
              )}

              {/* Deshacer liquidación — vuelve el depósito a RETENIDO */}
              {['SETTLED', 'ACKNOWLEDGED', 'RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN'].includes(deposit.status) && (
                <div className="w-full pt-2 mt-1" style={{ borderTop: '1px solid rgba(0,0,0,.06)' }}>
                  <button
                    onClick={() => {
                      if (window.confirm('¿Deshacer la liquidación de este depósito? Volverá a estado RETENIDO y se borrarán las deducciones registradas. Podrás volver a liquidarlo cuando quieras.')) {
                        revert.mutate(deposit.id);
                      }
                    }}
                    disabled={revert.isPending}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      width: '100%', height: 40, borderRadius: 12, marginTop: 8,
                      background: 'transparent', border: '1.5px solid rgba(0,0,0,.12)',
                      color: '#5F7488', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    {revert.isPending ? 'Deshaciendo…' : '↩ Deshacer liquidación'}
                  </button>
                  {revert.isError && (
                    <p style={{ fontSize: 12, color: '#FF3B30', marginTop: 6, textAlign: 'center' }}>
                      No se pudo deshacer. Intenta de nuevo.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const CONTRACT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Activo',
  SIGNED: 'Firmado',
  SENT: 'Enviado',
  FINISHED: 'Finalizado',
  DRAFT: 'Borrador',
};

// Estados que representan una estancia vigente/comprometida (excluye contratos viejos FINISHED y borradores).
const LIVE_CONTRACT_STATUSES = ['ACTIVE', 'SIGNED', 'SENT'];

function RegisterDepositDialog() {
  const [open, setOpen] = useState(false);
  const [contractId, setContractId] = useState('');
  const [amount, setAmount] = useState('');
  const [discountPct, setDiscountPct] = useState('');
  const { data: contracts } = useContracts({}); // todos, filtramos abajo
  const { data: existingDeposits } = useDeposits();
  const createDeposit = useCreateDeposit();

  const baseAmount = Number(amount) || 0;
  const pct = Math.min(100, Math.max(0, Number(discountPct) || 0));
  const finalAmount = Math.round(baseAmount * (1 - pct / 100) * 100) / 100;

  // Contratos vigentes (ACTIVE/SIGNED/SENT) que todavía NO tienen depósito.
  const depositContractIds = new Set((existingDeposits ?? []).map((d: Deposit) => d.contract_id));
  const available = (contracts ?? [])
    .filter((c) => LIVE_CONTRACT_STATUSES.includes(c.status))
    .filter((c) => !depositContractIds.has(c.id));

  // Al elegir contrato, precargamos el monto de depósito que ya tiene el contrato (si lo trae).
  const onPickContract = (id: string) => {
    setContractId(id);
    const c = (contracts ?? []).find((x) => x.id === id);
    const preset = c ? Number(c.deposit_amount) : 0;
    if (preset > 0) setAmount(String(preset));
  };

  const submit = () => {
    if (!contractId || !amount) return;
    createDeposit.mutate(
      { contract_id: contractId, amount: finalAmount },
      {
        onSuccess: () => {
          setContractId('');
          setAmount('');
          setDiscountPct('');
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Registrar depósito
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar depósito de garantía</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Para residentes que ya están rentando y todavía no tienen su depósito cargado. Los nuevos
            contratos generan el depósito automáticamente al activarse.
          </p>
          <div className="space-y-2">
            <Label>Contrato / Residente</Label>
            <Select value={contractId} onValueChange={onPickContract}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar contrato" />
              </SelectTrigger>
              <SelectContent>
                {available.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    No hay contratos vigentes pendientes de depósito.
                  </div>
                ) : (
                  available.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.resident_id}
                      {c.room_name ? ` · ${c.room_name}` : ''} — {c.contract_number} ({CONTRACT_STATUS_LABEL[c.status] ?? c.status})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="deposit-amount">Monto base</Label>
              <Input
                id="deposit-amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deposit-discount">Descuento %</Label>
              <Input
                id="deposit-discount"
                type="number"
                step="1"
                min="0"
                max="100"
                placeholder="0"
                value={discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
              />
            </div>
          </div>
          {pct > 0 && baseAmount > 0 && (
            <div className="rounded-lg p-3 text-sm" style={{ background: '#EBF3FF' }}>
              <div className="flex items-center justify-between">
                <span style={{ color: '#5F7488' }}>Base {formatMoney(baseAmount)} − {pct}% descuento</span>
                <span className="font-bold" style={{ color: '#0071E3' }}>Total a cobrar: {formatMoney(finalAmount)}</span>
              </div>
            </div>
          )}
          {createDeposit.isError && (
            <p className="text-sm text-destructive">No se pudo registrar el depósito. Intenta de nuevo.</p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={!contractId || !amount || createDeposit.isPending}>
            {createDeposit.isPending ? 'Registrando…' : 'Registrar depósito'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DepositsPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = useDepositsPaged(
    statusFilter === 'ALL' ? undefined : statusFilter, limit, offset,
  );
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;

  const pending = data.filter(d => !['RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN', 'ACKNOWLEDGED', 'SETTLED'].includes(d.status));
  const inProcess = data.filter(d => ['SETTLED'].includes(d.status));
  const signed = data.filter(d => ['ACKNOWLEDGED', 'PARTIAL_RETURN', 'FULL_RETURN', 'RETAINED'].includes(d.status));

  return (
    <div>
      <PageHeader
        title="Depósitos de Garantía"
        description="Gestión completa: deducciones por reparaciones, estado de cuenta y firma digital"
        actions={<RegisterDepositDialog />}
      />

      {/* Status filter pills */}
      <div style={{ display:'flex', gap:6, marginBottom:20, overflowX:'auto', WebkitOverflowScrolling:'touch', paddingBottom:2, scrollbarWidth:'none' }}>
        {['ALL', 'PENDING', 'COMPLETE', 'SETTLED', 'ACKNOWLEDGED', 'FULL_RETURN', 'PARTIAL_RETURN', 'RETAINED'].map(s => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setOffset(0); }}
            style={{ borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:600, border:'none', cursor:'pointer', transition:'all .15s', background: statusFilter === s ? '#1D1D1F' : 'rgba(0,0,0,.06)', color: statusFilter === s ? '#fff' : '#8FA0B0' }}
          >
            {s === 'ALL' ? 'Todos' : s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title="Sin depósitos" description="Los nuevos contratos generan el depósito automáticamente. Para un residente que ya renta, usa “Registrar depósito”." />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
          <div className="space-y-6">
            {pending.length > 0 && statusFilter === 'ALL' && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  En custodia · sin liquidar ({pending.length})
                </h2>
                <div className="space-y-2">
                  {pending.map(d => <DepositDetail key={d.id} deposit={d} />)}
                </div>
              </section>
            )}
            {inProcess.length > 0 && statusFilter === 'ALL' && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  Estado de cuenta enviado — pendiente firma ({inProcess.length})
                </h2>
                <div className="space-y-2">
                  {inProcess.map(d => <DepositDetail key={d.id} deposit={d} />)}
                </div>
              </section>
            )}
            {(statusFilter !== 'ALL' || signed.length > 0) && (
              <section>
                {statusFilter === 'ALL' && (
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                    Liquidados ({signed.length})
                  </h2>
                )}
                <div className="space-y-2">
                  {(statusFilter === 'ALL' ? signed : data).map(d => <DepositDetail key={d.id} deposit={d} />)}
                </div>
              </section>
            )}
          </div>
          <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
        </>
      )}
    </div>
  );
}
