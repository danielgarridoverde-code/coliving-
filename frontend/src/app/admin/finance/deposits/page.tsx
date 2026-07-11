'use client';

import { useState } from 'react';
import { HandCoins, Plus, Trash2, Send, CheckCircle, ChevronDown, ChevronRight, AlertCircle, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useDepositsPaged, useDepositStatement, useAddDeduction, useRemoveDeduction, useSendStatement, useAcknowledgeDeposit } from '@/features/finance-ops/hooks';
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

  const stmt = useDepositStatement(deposit.id);
  const addDed = useAddDeduction(deposit.id);
  const removeDed = useRemoveDeduction(deposit.id);
  const sendStmt = useSendStatement(deposit.id);
  const acknowledge = useAcknowledgeDeposit(deposit.id);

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
            </div>
          </div>
        )}
      </div>
    </div>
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
        <EmptyState title="Sin depósitos" description="Los depósitos se crean automáticamente al firmar un contrato." />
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
