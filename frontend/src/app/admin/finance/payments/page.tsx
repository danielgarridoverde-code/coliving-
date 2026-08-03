'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/data/status-badge';
import { DownloadReceiptButton } from '@/components/receipts/download-receipt-button';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { usePaymentsPaged, useRecordPayment, useConfirmPayment } from '@/features/finance-ops/hooks';
import { Pagination } from '@/components/ui/pagination';
import { PAYMENT_METHODS } from '@/features/finance-ops/api';
import { useContracts } from '@/features/contracts/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { Payment } from '@/types/domain';

const paymentSchema = z.object({
  contract_id: z.string().min(1, 'El contrato es requerido'),
  amount: z.coerce.number().positive('El monto debe ser mayor a cero'),
  payment_date: z.string().min(1, 'La fecha de pago es requerida'),
  method: z.enum(PAYMENT_METHODS),
});

type PaymentForm = z.infer<typeof paymentSchema>;

function RecordPaymentDialog() {
  const [open, setOpen] = useState(false);
  const { data: contracts } = useContracts({ status: 'ACTIVE' });
  const recordPayment = useRecordPayment();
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
      payment_date: new Date().toISOString().slice(0, 10),
      method: 'TRANSFER',
    },
  });

  const onSubmit = (values: PaymentForm) => {
    const contract = contracts?.find((c) => c.id === values.contract_id);
    if (!contract) return;
    recordPayment.mutate(
      {
        contract_id: contract.id,
        resident_id: contract.resident_id,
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
          <Plus className="mr-2 h-4 w-4" />
          Registrar Pago
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Pago</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Contrato</Label>
            <Select value={watch('contract_id') ?? ''} onValueChange={(v) => setValue('contract_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar contrato" />
              </SelectTrigger>
              <SelectContent>
                {contracts?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.contract_number} — {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.resident_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.contract_id && <p className="text-sm text-destructive">{errors.contract_id.message}</p>}
          </div>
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
                <SelectValue placeholder="Seleccionar método" />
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

function PaymentCard({ payment }: { payment: Payment }) {
  const residentName = [payment.resident_first_name, payment.resident_last_name].filter(Boolean).join(' ');
  const location = [payment.property_name, payment.room_name].filter(Boolean).join(' · ');
  const confirmPayment = useConfirmPayment();
  const isPending = payment.status === 'PENDING';

  return (
    <motion.div whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 500, damping: 25 }}>
    <Card className={isPending ? 'border-yellow-300 dark:border-yellow-700' : ''}>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{residentName || payment.contract_number || 'Pago'}</p>
            <p className="truncate text-[12px] text-muted-foreground mt-0.5">{location || payment.contract_number || '—'}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge status={payment.status ?? 'PENDING'} />
            <span className="text-[13px] font-[700] tabular-nums" style={{ color: '#1C1C1E' }}>{formatMoney(payment.amount)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground flex-wrap mt-1">
          <span>{formatDate(payment.payment_date)}</span>
          <span>·</span>
          <span>{payment.method.replace(/_/g, ' ')}</span>
          {(payment as any).confirmed_at && (
            <>
              <span>·</span>
              <span className="text-green-600">✓ {formatDate((payment as any).confirmed_at)}</span>
            </>
          )}
        </div>
        {isPending && (
          <button
            onClick={() => confirmPayment.mutate(payment.id)}
            disabled={confirmPayment.isPending}
            className="w-full rounded-lg bg-green-600 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {confirmPayment.isPending ? 'Confirmando...' : '✓ Confirmar recibo de pago'}
          </button>
        )}
        {(payment as any).receipt_sent_at && (
          <p className="text-center text-xs text-green-600">Comprobante enviado {formatDate((payment as any).receipt_sent_at)}</p>
        )}
        <div className="flex justify-center pt-1">
          <DownloadReceiptButton endpoint={`/payments/${payment.id}/receipt-data`} label="Descargar recibo" />
        </div>
      </CardContent>
    </Card>
    </motion.div>
  );
}

export default function PaymentsPage() {
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = usePaymentsPaged(undefined, limit, offset);
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;

  return (
    <div>
      <PageHeader title="Pagos" description="Pagos registrados contra contratos de residentes" actions={<RecordPaymentDialog />} />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title="Sin pagos" description="Los pagos registrados desde cobros o manualmente aparecerán aquí." />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
          <motion.div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden" animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
            {data.map((payment) => (
              <motion.div key={payment.id} variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } } }}>
                <PaymentCard payment={payment} />
              </motion.div>
            ))}
          </motion.div>
          <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
        </>
      )}
    </div>
  );
}
