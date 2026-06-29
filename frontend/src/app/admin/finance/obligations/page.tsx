'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, Wallet, Plus, X, Bell } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useObligationsPaged, useRecordPayment, useCreateObligation, useGenerateMonthlyObligations } from '@/features/finance-ops/hooks';
import { useSendNotification } from '@/features/notifications/hooks';
import { Pagination } from '@/components/ui/pagination';
import { useContracts } from '@/features/contracts/hooks';
import { OBLIGATION_STATUSES, PAYMENT_METHODS } from '@/features/finance-ops/api';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { PaymentObligation } from '@/types/domain';

const paymentSchema = z.object({
  amount: z.coerce.number().positive('El monto debe ser mayor a cero'),
  payment_date: z.string().min(1, 'La fecha de pago es requerida'),
  method: z.enum(PAYMENT_METHODS),
});

type PaymentForm = z.infer<typeof paymentSchema>;

function RecordPaymentDialog({ obligation }: { obligation: PaymentObligation }) {
  const [open, setOpen] = useState(false);
  const recordPayment = useRecordPayment();
  const remaining = Number(obligation.amount_due) - Number(obligation.amount_paid ?? 0);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: remaining > 0 ? Number(remaining.toFixed(2)) : 0,
      payment_date: new Date().toISOString().slice(0, 10),
      method: 'TRANSFER',
    },
  });

  const onSubmit = (values: PaymentForm) => {
    if (!obligation.resident_id) return;
    recordPayment.mutate(
      {
        obligation_id: obligation.id,
        contract_id: obligation.contract_id,
        resident_id: obligation.resident_id,
        amount: values.amount,
        payment_date: values.payment_date,
        method: values.method,
      },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Wallet className="mr-2 h-3.5 w-3.5" />
          Registrar Pago
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Pago</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Monto</Label>
            <Input id="amount" type="number" step="0.01" {...register('amount')} />
            {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="payment_date">Fecha de Pago</Label>
            <Input id="payment_date" type="date" {...register('payment_date')} />
            {errors.payment_date && <p className="text-sm text-destructive">{errors.payment_date.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Método</Label>
            <Select value={watch('method')} onValueChange={(v) => setValue('method', v as PaymentForm['method'])}>
              <SelectTrigger>
                <SelectValue placeholder="Select a method" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.method && <p className="text-sm text-destructive">{errors.method.message}</p>}
          </div>
          {recordPayment.isError && (
            <p className="text-sm text-destructive">
              {recordPayment.error instanceof ApiError ? recordPayment.error.message : 'Error al registrar el pago'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={recordPayment.isPending}>
              {recordPayment.isPending ? 'Registrando…' : 'Registrar Pago'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NewObligationDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ contract_id: '', due_date: '', amount_due: '', description: '' });
  const [error, setError] = useState('');
  const contracts = useContracts({ status: 'ACTIVE' });
  const create = useCreateObligation();

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));
  const canSubmit = form.contract_id && form.due_date && Number(form.amount_due) > 0;

  async function handleSubmit() {
    setError('');
    try {
      await create.mutateAsync({
        contract_id: form.contract_id,
        due_date: form.due_date,
        amount_due: Number(form.amount_due),
        description: form.description.trim() || undefined,
      });
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al crear el cobro');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-semibold">Nuevo cobro ad-hoc</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Contrato activo *</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              value={form.contract_id}
              onChange={e => set('contract_id', e.target.value)}
            >
              <option value="">Seleccionar contrato...</option>
              {(contracts.data ?? []).map(c => (
                <option key={c.id} value={c.id}>
                  {c.contract_number} — {[c.first_name, c.last_name].filter(Boolean).join(' ')} · {c.property_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Descripción (opcional)</label>
            <input
              placeholder="ej. Servicio de internet, cargo por daños..."
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Fecha de vencimiento *</label>
              <input
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.due_date}
                onChange={e => set('due_date', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Monto (USD) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.amount_due}
                onChange={e => set('amount_due', e.target.value)}
              />
            </div>
          </div>
          {error && <p className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600">{error}</p>}
        </div>
        <div className="flex gap-2 border-t p-4">
          <button onClick={onClose} className="flex-1 rounded-lg border py-2.5 text-sm font-medium">Cancelar</button>
          <button
            disabled={!canSubmit || create.isPending}
            onClick={handleSubmit}
            className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {create.isPending ? 'Creando...' : 'Crear cobro'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NotifyResidentButton({
  userId, residentName, amountDue, dueDate,
}: { userId: string; residentName: string; amountDue: string | number; dueDate: string }) {
  const send = useSendNotification();
  const [sent, setSent] = useState(false);

  const handleNotify = () => {
    const amount = typeof amountDue === 'string' ? Number(amountDue) : amountDue;
    send.mutate(
      {
        user_id: userId,
        title: 'Pago vencido pendiente',
        message: `Tienes un pago vencido de $${amount.toFixed(2)} con fecha ${dueDate}. Por favor regulariza tu cuenta.`,
        priority: 'HIGH',
      },
      { onSuccess: () => setSent(true) },
    );
  };

  return (
    <Button size="sm" variant="outline" disabled={send.isPending || sent} onClick={handleNotify}>
      <Bell className="mr-1.5 h-3.5 w-3.5" />
      {sent ? 'Notificado ✓' : 'Notificar'}
    </Button>
  );
}

function ObligationCard({ obligation }: { obligation: PaymentObligation }) {
  const residentName = [obligation.resident_first_name, obligation.resident_last_name].filter(Boolean).join(' ');
  const location = [obligation.property_name, obligation.room_name].filter(Boolean).join(' · ');
  const isPayable = obligation.status === 'PENDING' || obligation.status === 'PARTIAL' || obligation.status === 'OVERDUE';

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{residentName || obligation.contract_number || 'Obligation'}</p>
            <p className="truncate text-sm text-muted-foreground">{location || obligation.contract_number || '—'}</p>
          </div>
          <StatusBadge status={obligation.status} />
        </div>
        {obligation.description && (
          <p className="text-sm text-muted-foreground italic">{obligation.description}</p>
        )}
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Vencimiento</dt>
            <dd>{formatDate(obligation.due_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Monto</dt>
            <dd>{formatMoney(obligation.amount_due)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Pagado</dt>
            <dd>{formatMoney(obligation.amount_paid ?? 0)}</dd>
          </div>
        </dl>
        {isPayable && obligation.resident_id && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <RecordPaymentDialog obligation={obligation} />
            {obligation.resident_user_id && obligation.status === 'OVERDUE' && (
              <NotifyResidentButton
                userId={obligation.resident_user_id}
                residentName={residentName}
                amountDue={obligation.amount_due}
                dueDate={obligation.due_date}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const PAGE_LIMIT = 50;

export default function ObligationsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_LIMIT);
  const [offset, setOffset] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [genDate, setGenDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 1);
    return d.toISOString().slice(0, 10);
  });
  const [genResult, setGenResult] = useState<{ created: number; skipped: number; total: number } | null>(null);
  const generateMonthly = useGenerateMonthlyObligations();
  const { data: paged, isLoading, isError, error, refetch } = useObligationsPaged(
    undefined, statusFilter === 'ALL' ? undefined : statusFilter, limit, offset,
  );
  const rows = paged?.data ?? [];
  const total = paged?.total ?? 0;

  const filteredData = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((o) => {
      const name = [o.resident_first_name, o.resident_last_name].filter(Boolean).join(' ').toLowerCase();
      return name.includes(q) || o.contract_number?.toLowerCase().includes(q);
    });
  }, [rows, query]);

  return (
    <div>
      <PageHeader
        title="Cobros"
        description="Renta mensual y cargos ad-hoc por contrato"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowGenerate(true); setGenResult(null); }}
              className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent"
            >
              Generar mes
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Nuevo cobro
            </button>
          </div>
        }
      />
      {showCreate && <NewObligationDialog onClose={() => setShowCreate(false)} />}

      {/* ── Generate monthly obligations dialog ── */}
      {showGenerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold mb-1">Generar cobros mensuales</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Crea automáticamente una obligación de pago por la renta mensual de cada contrato activo. Se omiten contratos que ya tengan cobro para la fecha seleccionada.
            </p>
            {genResult ? (
              <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800 mb-4">
                <p className="font-semibold">Generación completada</p>
                <p className="mt-1">✓ {genResult.created} cobros creados · {genResult.skipped} omitidos (duplicados) · {genResult.total} contratos activos</p>
              </div>
            ) : (
              <div className="space-y-3 mb-4">
                <div>
                  <Label className="text-xs text-muted-foreground uppercase font-medium tracking-wide">Fecha de vencimiento</Label>
                  <Input type="date" value={genDate} onChange={(e) => setGenDate(e.target.value)} className="mt-1" />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setShowGenerate(false); setGenResult(null); }} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent">
                {genResult ? 'Cerrar' : 'Cancelar'}
              </button>
              {!genResult && (
                <button
                  disabled={!genDate || generateMonthly.isPending}
                  onClick={() => generateMonthly.mutate(
                    { dueDate: genDate },
                    { onSuccess: (data) => setGenResult(data) },
                  )}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {generateMonthly.isPending ? 'Generando…' : 'Generar'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por residente o # de contrato…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setOffset(0); }} className="mb-4">
        <TabsList>
          <TabsTrigger value="ALL">Todos</TabsTrigger>
          {OBLIGATION_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filteredData.length === 0 && (
        <EmptyState
          title={query ? 'Sin resultados' : 'Sin cobros'}
          description={query ? 'Intenta con otro término.' : 'Las obligaciones de pago se generan automáticamente desde contratos activos.'}
        />
      )}

      {!isLoading && !isError && filteredData.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredData.map((obligation) => (
              <ObligationCard key={obligation.id} obligation={obligation} />
            ))}
          </div>
          {!query.trim() && (
            <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
          )}
        </>
      )}
    </div>
  );
}
