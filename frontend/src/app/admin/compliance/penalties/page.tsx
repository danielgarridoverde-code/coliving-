'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { usePenaltiesPaged, useCreatePenalty, useSetPenaltyStatus } from '@/features/compliance/hooks';
import { Pagination } from '@/components/ui/pagination';
import { useContracts } from '@/features/contracts/hooks';
import { useFiles } from '@/features/files/hooks';
import { PENALTY_TYPES, PENALTY_STATUSES } from '@/types/compliance';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';

const STATUSES = ['ALL', ...PENALTY_STATUSES] as const;

const penaltySchema = z.object({
  contract_id: z.string().min(1, 'Contract is required'),
  type: z.enum(PENALTY_TYPES),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  reason: z.string().min(1, 'Reason is required'),
  evidence_file_id: z.string().min(1, 'Evidence file is required'),
});

type PenaltyForm = z.infer<typeof penaltySchema>;

function CreatePenaltyDialog() {
  const [open, setOpen] = useState(false);
  const createPenalty = useCreatePenalty();
  const { data: contracts } = useContracts();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PenaltyForm>({
    resolver: zodResolver(penaltySchema),
    defaultValues: { contract_id: '', type: 'OTHER', amount: 0, reason: '', evidence_file_id: '' },
  });

  const selectedContractId = watch('contract_id');
  const selectedContract = contracts?.find((c) => c.id === selectedContractId);
  const residentId = selectedContract?.resident_id ?? '';
  const { data: files } = useFiles('RESIDENT', residentId);

  const onSubmit = (values: PenaltyForm) => {
    const contract = contracts?.find((c) => c.id === values.contract_id);
    if (!contract) return;
    createPenalty.mutate(
      {
        contract_id: values.contract_id,
        resident_id: contract.resident_id,
        type: values.type,
        amount: values.amount,
        reason: values.reason,
        evidence_file_id: values.evidence_file_id,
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
          Nueva Penalización
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nueva Penalización</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Contrato</Label>
            <Select
              value={watch('contract_id')}
              onValueChange={(v) => {
                setValue('contract_id', v);
                setValue('evidence_file_id', '');
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar contrato" />
              </SelectTrigger>
              <SelectContent>
                {contracts?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.contract_number} ({c.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.contract_id && <p className="text-sm text-destructive">{errors.contract_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={watch('type')} onValueChange={(v) => setValue('type', v as PenaltyForm['type'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PENALTY_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Monto</Label>
              <Input id="amount" type="number" step="0.01" {...register('amount')} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Archivo de Evidencia</Label>
            <Select value={watch('evidence_file_id')} onValueChange={(v) => setValue('evidence_file_id', v)} disabled={!residentId}>
              <SelectTrigger>
                <SelectValue placeholder={residentId ? 'Select a file' : 'Seleccionar contrato first'} />
              </SelectTrigger>
              <SelectContent>
                {files?.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.file_name ?? f.file_url}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.evidence_file_id && <p className="text-sm text-destructive">{errors.evidence_file_id.message}</p>}
            {residentId && files?.length === 0 && (
              <p className="text-xs text-muted-foreground">Sin archivos para este residente — sube uno en la página de Archivos primero.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Razón</Label>
            <Textarea id="reason" rows={3} {...register('reason')} />
            {errors.reason && <p className="text-sm text-destructive">{errors.reason.message}</p>}
          </div>
          {createPenalty.isError && (
            <p className="text-sm text-destructive">
              {createPenalty.error instanceof ApiError ? createPenalty.error.message : 'Error al crear la penalización'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createPenalty.isPending}>
              {createPenalty.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PenaltiesPage() {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUSES)[number]>('ALL');
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = usePenaltiesPaged(statusFilter === 'ALL' ? undefined : statusFilter, limit, offset);
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;
  const setStatus = useSetPenaltyStatus();

  return (
    <div>
      <PageHeader title="Penalizaciones" description="Penalizaciones financieras a residentes por violaciones a las reglas" actions={<CreatePenaltyDialog />} />

      <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v as (typeof STATUSES)[number]); setOffset(0); }} className="mb-4">
        <TabsList>
          {STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title="Sin penalizaciones" description="Las penalizaciones cobradas a residentes aparecerán aquí." />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
          {data.map((p) => {
            const residentName = `${p.resident_first_name ?? ''} ${p.resident_last_name ?? ''}`.trim() || p.resident_id;
            const initials = [(p.resident_first_name ?? '')[0], (p.resident_last_name ?? '')[0]].filter(Boolean).join('').toUpperCase() || '?';
            return (
            <div key={p.id}
              style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16, transition:'background .15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
            >
              <div style={{ display:'flex', alignItems:'flex-start', gap:12, minWidth:0 }}>
                <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <span style={{ fontSize:12, fontWeight:700, color:'#1D1D1F' }}>{initials}</span>
                </div>
                <div style={{ minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{formatMoney(p.amount)}</p>
                    <Badge variant="outline">{p.type.replace(/_/g, ' ')}</Badge>
                  </div>
                  <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>{p.reason}</p>
                  <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>
                    {residentName}
                    {p.contract_number ? ` · ${p.contract_number}` : ''}
                    {p.property_name ? ` · ${p.property_name}` : ''}
                    {p.room_name ? ` · ${p.room_name}` : ''}
                  </p>
                  <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>{formatDate(p.created_at)}</p>
                </div>
              </div>
              <div style={{ display:'flex', flexShrink:0, flexDirection:'column', alignItems:'flex-end', gap:8 }}>
                <StatusBadge status={p.status} />
                <Select value={p.status} onValueChange={(v) => setStatus.mutate({ id: p.id, status: v })} disabled={setStatus.isPending}>
                  <SelectTrigger className="h-8 w-36 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PENALTY_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            );
          })}
        </div>
        <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
        </>
      )}
    </div>
  );
}
