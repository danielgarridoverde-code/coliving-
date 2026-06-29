'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Home, LogIn, LogOut, Mail, Phone, RefreshCw, CalendarClock, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ErrorState, ListSkeleton, EmptyState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  useContract,
  useRenewalProcess,
  useSendContract,
  useActivateContract,
  useSignContract,
  useRespondToRenewal,
  useCheckIn,
  useCheckOut,
} from '@/features/contracts/hooks';
import { useObligations } from '@/features/finance-ops/hooks';
import { ApiError } from '@/lib/api-client';

function CheckInDialog({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const checkIn = useCheckIn(contractId);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <LogIn className="mr-1.5 h-3.5 w-3.5" />
        Registrar Ingreso
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar Ingreso</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="ci_notes">Notas (opcional)</Label>
              <Input id="ci_notes" placeholder="Estado de la habitación, entrega de llaves…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            {checkIn.isError && (
              <p className="text-sm text-destructive">
                {checkIn.error instanceof ApiError ? checkIn.error.message : 'Error al registrar'}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button disabled={checkIn.isPending} onClick={() => checkIn.mutate({ notes: notes || undefined }, { onSuccess: () => setOpen(false) })}>
              {checkIn.isPending ? 'Guardando…' : 'Confirmar Ingreso'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CheckOutDialog({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const [damagesFound, setDamagesFound] = useState(false);
  const [notes, setNotes] = useState('');
  const checkOut = useCheckOut(contractId);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <LogOut className="mr-1.5 h-3.5 w-3.5" />
        Registrar Salida
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar Salida</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded border-input" checked={damagesFound} onChange={(e) => setDamagesFound(e.target.checked)} />
              Se encontraron daños
            </label>
            <div className="space-y-2">
              <Label htmlFor="co_notes">Notas (opcional)</Label>
              <Input id="co_notes" placeholder="Notas de inspección, estado de la habitación…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            {checkOut.isError && (
              <p className="text-sm text-destructive">
                {checkOut.error instanceof ApiError ? checkOut.error.message : 'Error al registrar'}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant={damagesFound ? 'destructive' : 'default'}
              disabled={checkOut.isPending}
              onClick={() => checkOut.mutate({ damages_found: damagesFound, notes: notes || undefined }, { onSuccess: () => setOpen(false) })}
            >
              {checkOut.isPending ? 'Guardando…' : 'Confirmar Salida'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ContractActions({ contractId, status }: { contractId: string; status: string }) {
  const sendContract = useSendContract(contractId);
  const activateContract = useActivateContract(contractId);
  const signContract = useSignContract(contractId);

  const mutation = sendContract.isError
    ? sendContract
    : activateContract.isError
      ? activateContract
      : signContract.isError
        ? signContract
        : undefined;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {status === 'DRAFT' && (
          <Button size="sm" disabled={sendContract.isPending} onClick={() => sendContract.mutate()}>
            {sendContract.isPending ? 'Enviando…' : 'Enviar al Residente'}
          </Button>
        )}
        {status === 'SENT' && (
          <Button size="sm" disabled={signContract.isPending} onClick={() => signContract.mutate('RESIDENT')}>
            {signContract.isPending ? 'Firmando…' : 'Marcar como Firmado'}
          </Button>
        )}
        {status === 'SIGNED' && (
          <Button size="sm" disabled={activateContract.isPending} onClick={() => activateContract.mutate()}>
            {activateContract.isPending ? 'Activando…' : 'Activar Contrato'}
          </Button>
        )}
        {status === 'ACTIVE' && (
          <>
            <CheckInDialog contractId={contractId} />
            <CheckOutDialog contractId={contractId} />
          </>
        )}
      </div>
      {mutation?.isError && (
        <p className="text-sm text-destructive">
          {mutation.error instanceof ApiError ? mutation.error.message : 'La acción falló'}
        </p>
      )}
    </div>
  );
}

function ObligationsSection({ contractId, residentId }: { contractId: string; residentId?: string | null }) {
  const { data: obligations, isLoading } = useObligations(contractId);

  return (
    <div className="mb-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <CalendarClock className="h-4 w-4 text-muted-foreground" />
          Cobros
        </h3>
        {residentId && (
          <Link href={`/admin/residents/${residentId}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <Users className="h-3.5 w-3.5" />
            Ver residente
          </Link>
        )}
      </div>
      {isLoading && <ListSkeleton rows={3} />}
      {!isLoading && (obligations?.length ?? 0) === 0 && (
        <EmptyState title="Sin cobros" description="Los cobros de este contrato aparecerán aquí." />
      )}
      {!isLoading && obligations && obligations.length > 0 && (
        <div className="space-y-2">
          {obligations.map((o) => (
            <Card key={o.id}>
              <CardContent className="flex items-center justify-between gap-3 p-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{formatMoney(o.amount_due)}</p>
                    {o.description && <span className="text-xs text-muted-foreground">{o.description}</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">Vence {formatDate(o.due_date)} · Pagado {formatMoney(o.amount_paid ?? 0)}</p>
                </div>
                <StatusBadge status={o.status} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RenewalSection({ contractId }: { contractId: string }) {
  const { data, isLoading } = useRenewalProcess(contractId);
  const respond = useRespondToRenewal(contractId);

  if (isLoading) return null;
  if (!data) return null;

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold">Proceso de Renovación</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Etapa: {data.stage.replace(/_/g, ' ')}
          {data.resident_response ? ` · Respuesta del residente: ${data.resident_response}` : ''}
          {data.admin_decision ? ` · Decisión del admin: ${data.admin_decision}` : ''}
        </p>
        {!data.admin_decision && (
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={respond.isPending} onClick={() => respond.mutate('RENEW')}>
              Aprobar Renovación
            </Button>
            <Button size="sm" variant="destructive" disabled={respond.isPending} onClick={() => respond.mutate('NOT_RENEW')}>
              Rechazar Renovación
            </Button>
          </div>
        )}
        {respond.isError && (
          <p className="mt-2 text-sm text-destructive">
            {respond.error instanceof ApiError ? respond.error.message : 'Error al actualizar renovación'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ContractDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: contract, isLoading, isError, error, refetch } = useContract(params.id);

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError || !contract) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const name = [contract.first_name, contract.last_name].filter(Boolean).join(' ') || 'Residente desconocido';

  return (
    <div>
      <Link
        href="/admin/contracts"
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a contratos
      </Link>

      <PageHeader
        title={contract.contract_number}
        description={name}
        actions={<ContractActions contractId={contract.id} status={contract.status} />}
      />

      <Card className="mb-6">
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-4">
            <StatusBadge status={contract.status} />
            {contract.email && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                {contract.email}
              </div>
            )}
            {contract.phone && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
                {contract.phone}
              </div>
            )}
          </div>
          {(contract.property_name || contract.room_name) && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground sm:justify-end">
              <Home className="h-3.5 w-3.5" />
              {contract.property_name}
              {contract.room_name ? ` · ${contract.room_name}` : ''}
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Vigencia</p>
            <p className="font-semibold">
              {formatDate(contract.start_date)} – {formatDate(contract.end_date)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Renta Mensual</p>
            <p className="font-semibold">{formatMoney(contract.monthly_rent)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Depósito</p>
            <p className="font-semibold">{formatMoney(contract.deposit_amount)}</p>
          </div>
          {contract.signed_at && (
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Firmado</p>
              <p className="font-semibold">{formatDate(contract.signed_at)}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <ObligationsSection contractId={contract.id} residentId={contract.resident_id} />
      <RenewalSection contractId={contract.id} />
    </div>
  );
}
