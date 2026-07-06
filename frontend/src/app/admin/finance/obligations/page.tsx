'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, Plus, X, Bell, Wallet, ChevronDown, CheckCircle, Zap } from 'lucide-react';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Pagination } from '@/components/ui/pagination';
import { useObligationsPaged, useRecordPayment, useCreateObligation, useGenerateMonthlyObligations } from '@/features/finance-ops/hooks';
import { useSendNotification } from '@/features/notifications/hooks';
import { useContracts } from '@/features/contracts/hooks';
import { OBLIGATION_STATUSES, PAYMENT_METHODS } from '@/features/finance-ops/api';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { PaymentObligation } from '@/types/domain';

// ── Tokens ───────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const T      = '#0071E3';
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const RED    = '#D94F3D';
const REDBG  = 'rgba(217,79,61,.10)';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.07)';

const OBL_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendiente', PARTIAL: 'Parcial', PAID: 'Pagado',
  OVERDUE: 'Vencido', CANCELLED: 'Cancelado',
};
const OBL_STATUS_COLOR: Record<string, { bg: string; text: string }> = {
  PENDING:   { bg: ORBG,  text: OR  },
  PARTIAL:   { bg: `rgba(155,109,202,.10)`, text: '#9B6DCA' },
  PAID:      { bg: GBG,   text: G   },
  OVERDUE:   { bg: REDBG, text: RED },
  CANCELLED: { bg: 'rgba(143,160,176,.12)', text: G3 },
};
const METHOD_LABEL: Record<string, string> = {
  CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro',
};

// ── Shared UI helpers ─────────────────────────────────────────────────────────
const inputStyle = {
  width: '100%', height: 38, padding: '0 12px', borderRadius: 9,
  border: `1.5px solid ${BORDER}`, fontSize: 13, color: N,
  outline: 'none', background: '#fff',
  boxSizing: 'border-box' as const,
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: 10, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 5px' }}>{children}</p>;
}

function NativeSelect({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}>
        {children}
      </select>
      <ChevronDown size={14} color={G3} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
    </div>
  );
}

function Modal({ title, onClose, children, maxWidth = 480 }: { title: string; onClose: () => void; children: React.ReactNode; maxWidth?: number }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.4)', padding: 16 }}>
      <div style={{ width: '100%', maxWidth, background: '#fff', borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,.14)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: `1px solid ${BORDER}` }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: N, margin: 0 }}>{title}</p>
          <button onClick={onClose} style={{ width: 28, height: 28, border: 'none', background: 'rgba(0,0,0,.04)', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} color={G3} />
          </button>
        </div>
        <div style={{ padding: 20, maxHeight: '75vh', overflowY: 'auto' }}>{children}</div>
      </div>
    </div>
  );
}

// ── Record Payment Modal ──────────────────────────────────────────────────────
const paymentSchema = z.object({
  amount:       z.coerce.number().positive('El monto debe ser mayor a cero'),
  payment_date: z.string().min(1, 'Requerida'),
  method:       z.enum(PAYMENT_METHODS),
});
type PaymentForm = z.infer<typeof paymentSchema>;

function RecordPaymentModal({ obligation, onClose }: { obligation: PaymentObligation; onClose: () => void }) {
  const record = useRecordPayment();
  const remaining = Number(obligation.amount_due) - Number(obligation.amount_paid ?? 0);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { amount: remaining > 0 ? Number(remaining.toFixed(2)) : 0, payment_date: new Date().toISOString().slice(0, 10), method: 'TRANSFER' },
  });

  const onSubmit = (values: PaymentForm) => {
    if (!obligation.resident_id) return;
    record.mutate(
      { obligation_id: obligation.id, contract_id: obligation.contract_id, resident_id: obligation.resident_id, amount: values.amount, payment_date: values.payment_date, method: values.method },
      { onSuccess: () => { reset(); onClose(); } },
    );
  };

  return (
    <Modal title="Registrar pago" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <FieldLabel>Monto (USD)</FieldLabel>
          <input type="number" step="0.01" {...register('amount')} style={inputStyle} />
          {errors.amount && <p style={{ fontSize: 11, color: RED, marginTop: 3 }}>{errors.amount.message}</p>}
        </div>
        <div>
          <FieldLabel>Fecha de pago</FieldLabel>
          <input type="date" {...register('payment_date')} style={inputStyle} />
          {errors.payment_date && <p style={{ fontSize: 11, color: RED, marginTop: 3 }}>{errors.payment_date.message}</p>}
        </div>
        <div>
          <FieldLabel>Método</FieldLabel>
          <NativeSelect value={watch('method')} onChange={v => setValue('method', v as PaymentForm['method'])}>
            {PAYMENT_METHODS.map(m => <option key={m} value={m}>{METHOD_LABEL[m] ?? m}</option>)}
          </NativeSelect>
        </div>
        {record.isError && <p style={{ fontSize: 12, color: RED }}>{record.error instanceof ApiError ? record.error.message : 'Error al registrar'}</p>}
        <button type="submit" disabled={record.isPending} style={{ height: 42, borderRadius: 11, background: G, color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
          {record.isPending ? 'Registrando…' : 'Confirmar pago'}
        </button>
      </form>
    </Modal>
  );
}

// ── New Obligation Modal ──────────────────────────────────────────────────────
function NewObligationModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ contract_id: '', due_date: '', amount_due: '', description: '' });
  const [error, setError] = useState('');
  const contracts = useContracts({ status: 'ACTIVE' });
  const create = useCreateObligation();
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));
  const canSubmit = form.contract_id && form.due_date && Number(form.amount_due) > 0;

  async function handleSubmit() {
    setError('');
    try {
      await create.mutateAsync({ contract_id: form.contract_id, due_date: form.due_date, amount_due: Number(form.amount_due), description: form.description.trim() || undefined });
      onClose();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Error al crear el cobro'); }
  }

  return (
    <Modal title="Nuevo cobro" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <FieldLabel>Contrato activo *</FieldLabel>
          <NativeSelect value={form.contract_id} onChange={v => set('contract_id', v)}>
            <option value="">Seleccionar contrato...</option>
            {(contracts.data ?? []).map(c => (
              <option key={c.id} value={c.id}>
                {c.contract_number} — {[c.first_name, c.last_name].filter(Boolean).join(' ')} · {c.property_name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div>
          <FieldLabel>Descripción (opcional)</FieldLabel>
          <input value={form.description} onChange={e => set('description', e.target.value)} style={inputStyle} placeholder="ej. Internet, cargo por daños..." />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <FieldLabel>Fecha de vencimiento *</FieldLabel>
            <input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} style={inputStyle} />
          </div>
          <div>
            <FieldLabel>Monto (USD) *</FieldLabel>
            <input type="number" min="0" step="0.01" placeholder="0.00" value={form.amount_due} onChange={e => set('amount_due', e.target.value)} style={inputStyle} />
          </div>
        </div>
        {error && <p style={{ fontSize: 12, color: RED, background: REDBG, padding: '8px 12px', borderRadius: 8 }}>{error}</p>}
        <button disabled={!canSubmit || create.isPending} onClick={handleSubmit}
          style={{ height: 42, borderRadius: 11, background: canSubmit ? T : 'rgba(0,0,0,.10)', color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: canSubmit ? 'pointer' : 'not-allowed' }}>
          {create.isPending ? 'Creando...' : 'Crear cobro'}
        </button>
      </div>
    </Modal>
  );
}

// ── Generate Monthly Modal ────────────────────────────────────────────────────
function GenerateModal({ onClose }: { onClose: () => void }) {
  const [genDate, setGenDate] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() + 1, 1); return d.toISOString().slice(0, 10); });
  const [result, setResult] = useState<{ created: number; skipped: number; total: number } | null>(null);
  const generate = useGenerateMonthlyObligations();

  return (
    <Modal title="Generar cobros mensuales" onClose={onClose} maxWidth={440}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p style={{ fontSize: 13, color: G3, margin: 0, lineHeight: 1.5 }}>
          Crea automáticamente una obligación de pago por la renta mensual de cada contrato activo. Los contratos que ya tienen cobro para la fecha seleccionada se omiten.
        </p>
        {result ? (
          <div style={{ background: GBG, border: `1px solid rgba(61,170,110,.2)`, borderRadius: 12, padding: '14px 16px' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: G, margin: '0 0 6px' }}>Generación completada ✓</p>
            <p style={{ fontSize: 12, color: G, margin: 0 }}>
              {result.created} cobros creados · {result.skipped} omitidos · {result.total} contratos activos
            </p>
          </div>
        ) : (
          <div>
            <FieldLabel>Fecha de vencimiento</FieldLabel>
            <input type="date" value={genDate} onChange={e => setGenDate(e.target.value)} style={inputStyle} />
          </div>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, height: 42, borderRadius: 11, background: 'transparent', border: `1px solid ${BORDER}`, color: G3, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            {result ? 'Cerrar' : 'Cancelar'}
          </button>
          {!result && (
            <button disabled={!genDate || generate.isPending} onClick={() => generate.mutate({ dueDate: genDate }, { onSuccess: d => setResult(d) })}
              style={{ flex: 1, height: 42, borderRadius: 11, background: T, color: '#fff', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
              {generate.isPending ? 'Generando…' : 'Generar'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

// ── Obligation Card ───────────────────────────────────────────────────────────
function NotifyButton({ userId, residentName, amountDue, dueDate }: { userId: string; residentName: string; amountDue: string | number; dueDate: string }) {
  const send = useSendNotification();
  const [sent, setSent] = useState(false);
  return (
    <button disabled={send.isPending || sent} onClick={() => {
      const amount = typeof amountDue === 'string' ? Number(amountDue) : amountDue;
      send.mutate({ user_id: userId, title: 'Pago vencido pendiente', message: `Tienes un pago vencido de $${amount.toFixed(2)} con fecha ${dueDate}. Por favor regulariza tu cuenta.`, priority: 'HIGH' }, { onSuccess: () => setSent(true) });
    }}
      style={{ height: 30, padding: '0 10px', borderRadius: 8, border: `1px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: N, opacity: sent ? 0.6 : 1 }}>
      <Bell size={11} color={sent ? G : OR} /> {sent ? 'Notificado ✓' : 'Notificar'}
    </button>
  );
}

function ObligationCard({ obligation }: { obligation: PaymentObligation }) {
  const [showPayment, setShowPayment] = useState(false);
  const residentName = [obligation.resident_first_name, obligation.resident_last_name].filter(Boolean).join(' ');
  const location = [obligation.property_name, obligation.room_name].filter(Boolean).join(' · ');
  const isPayable = ['PENDING', 'PARTIAL', 'OVERDUE'].includes(obligation.status);
  const sc = OBL_STATUS_COLOR[obligation.status] ?? { bg: ORBG, text: OR };
  const paid   = Number(obligation.amount_paid ?? 0);
  const due    = Number(obligation.amount_due);
  const pct    = due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 0;

  return (
    <>
      {showPayment && <RecordPaymentModal obligation={obligation} onClose={() => setShowPayment(false)} />}
      <div style={{ background: '#fff', border: `1px solid ${sc.bg === GBG ? 'rgba(61,170,110,.2)' : BORDER}`, borderRadius: 14, padding: '14px 16px', boxShadow: '0 2px 12px rgba(0,0,0,.06)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: N, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {residentName || obligation.contract_number || 'Cobro'}
            </p>
            <p style={{ fontSize: 11, color: G3, margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {location || obligation.contract_number || '—'}
            </p>
          </div>
          <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: sc.bg, color: sc.text, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {OBL_STATUS_LABEL[obligation.status] ?? obligation.status}
          </span>
        </div>

        {obligation.description && (
          <p style={{ fontSize: 11, color: G3, margin: 0, fontStyle: 'italic' }}>{obligation.description}</p>
        )}

        {/* Amounts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <p style={{ fontSize: 9, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 2px' }}>Monto</p>
            <p style={{ fontSize: 15, fontWeight: 800, color: N, margin: 0 }}>{formatMoney(obligation.amount_due)}</p>
          </div>
          <div>
            <p style={{ fontSize: 9, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 2px' }}>Vencimiento</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: obligation.status === 'OVERDUE' ? RED : N, margin: 0 }}>{formatDate(obligation.due_date)}</p>
          </div>
        </div>

        {/* Progress bar for partial */}
        {obligation.status === 'PARTIAL' && (
          <div>
            <div style={{ height: 4, background: 'rgba(0,0,0,.06)', borderRadius: 999 }}>
              <div style={{ height: '100%', width: `${pct}%`, background: '#9B6DCA', borderRadius: 999 }} />
            </div>
            <p style={{ fontSize: 10, color: G3, margin: '3px 0 0' }}>Pagado: {formatMoney(paid)} de {formatMoney(due)}</p>
          </div>
        )}

        {/* Actions */}
        {isPayable && obligation.resident_id && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button onClick={() => setShowPayment(true)} style={{ height: 30, padding: '0 12px', borderRadius: 8, background: GBG, border: `1px solid rgba(61,170,110,.2)`, color: G, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Wallet size={11} color={G} /> Registrar pago
            </button>
            {obligation.resident_user_id && obligation.status === 'OVERDUE' && (
              <NotifyButton userId={obligation.resident_user_id} residentName={residentName} amountDue={obligation.amount_due} dueDate={obligation.due_date} />
            )}
          </div>
        )}
        {obligation.status === 'PAID' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle size={13} color={G} />
            <span style={{ fontSize: 11, color: G, fontWeight: 600 }}>Pagado completo</span>
          </div>
        )}
      </div>
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
const PAGE_LIMIT = 50;

export default function ObligationsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_LIMIT);
  const [offset, setOffset] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);

  const { data: paged, isLoading, isError, error, refetch } = useObligationsPaged(
    undefined, statusFilter === 'ALL' ? undefined : statusFilter, limit, offset,
  );
  const rows  = paged?.data ?? [];
  const total = paged?.total ?? 0;

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(o => {
      const name = [o.resident_first_name, o.resident_last_name].filter(Boolean).join(' ').toLowerCase();
      return name.includes(q) || o.contract_number?.toLowerCase().includes(q);
    });
  }, [rows, query]);

  const overdue = rows.filter(o => o.status === 'OVERDUE').length;
  const pending = rows.filter(o => o.status === 'PENDING').length;

  return (
    <div style={{  }}>
      {showCreate   && <NewObligationModal  onClose={() => setShowCreate(false)} />}
      {showGenerate && <GenerateModal       onClose={() => setShowGenerate(false)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18, gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.5px', lineHeight: 1.15 }}>Cobros</h1>
          <p style={{ fontSize: 12, color: G3, margin: '3px 0 0' }}>Renta mensual y cargos ad-hoc por contrato</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button onClick={() => setShowGenerate(true)} style={{ height: 38, padding: '0 14px', borderRadius: 10, background: 'rgba(0,0,0,.05)', border: `1px solid ${BORDER}`, color: N, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
            <Zap size={14} color={N} /> Generar mes
          </button>
          <button onClick={() => setShowCreate(true)} style={{ height: 38, padding: '0 14px', borderRadius: 10, background: T, color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
            <Plus size={14} /> Nuevo cobro
          </button>
        </div>
      </div>

      {/* KPI chips */}
      {!isLoading && (overdue > 0 || pending > 0) && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {overdue > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: REDBG, borderRadius: 10, border: `1px solid rgba(217,79,61,.2)`, cursor: 'pointer' }}
              onClick={() => setStatusFilter('OVERDUE')}>
              <span style={{ fontSize: 18, fontWeight: 800, color: RED }}>{overdue}</span>
              <span style={{ fontSize: 11, color: RED, fontWeight: 700 }}>vencido{overdue !== 1 ? 's' : ''}</span>
            </div>
          )}
          {pending > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: ORBG, borderRadius: 10, border: `1px solid rgba(224,122,95,.2)`, cursor: 'pointer' }}
              onClick={() => setStatusFilter('PENDING')}>
              <span style={{ fontSize: 18, fontWeight: 800, color: OR }}>{pending}</span>
              <span style={{ fontSize: 11, color: OR, fontWeight: 700 }}>pendiente{pending !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>
      )}

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 14 }}>
        <Search size={14} color={G3} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por residente o # contrato…"
          style={{ width: '100%', height: 38, paddingLeft: 34, paddingRight: 12, borderRadius: 10, border: `1.5px solid ${BORDER}`, fontSize: 13, color: N, outline: 'none', background: '#fff', boxSizing: 'border-box' }} />
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
        {(['ALL', ...OBLIGATION_STATUSES] as string[]).map(s => {
          const active = statusFilter === s;
          return (
            <button key={s} onClick={() => { setStatusFilter(s); setOffset(0); }}
              style={{ height: 30, padding: '0 12px', borderRadius: 999, border: `1.5px solid ${active ? T : BORDER}`, background: active ? T : '#fff', color: active ? '#fff' : G3, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
              {s === 'ALL' ? 'Todos' : (OBL_STATUS_LABEL[s] ?? s)}
            </button>
          );
        })}
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filtered.length === 0 && (
        <EmptyState title={query ? 'Sin resultados' : 'Sin cobros'} description={query ? 'Intenta con otro término.' : 'Las obligaciones de pago se generan desde contratos activos.'} />
      )}

      {!isLoading && !isError && filtered.length > 0 && (
        <>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {filtered.map(o => <ObligationCard key={o.id} obligation={o} />)}
          </div>
          {!query.trim() && (
            <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={l => { setLimit(l); setOffset(0); }} />
          )}
        </>
      )}
    </div>
  );
}
