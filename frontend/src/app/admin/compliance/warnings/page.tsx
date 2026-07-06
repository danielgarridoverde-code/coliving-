'use client';

import { useState } from 'react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useWarningsPaged, useCreateWarning, useRules } from '@/features/compliance/hooks';
import { Pagination } from '@/components/ui/pagination';
import { useResidents } from '@/features/residents/hooks';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';

const NO_RULE = 'NONE';

const LEVEL_VARIANTS: Record<number, BadgeProps['variant']> = {
  1: 'secondary',
  2: 'warning',
  3: 'destructive',
};

const warningSchema = z.object({
  resident_id: z.string().min(1, 'Resident is required'),
  rule_id: z.string(),
  description: z.string().min(1, 'Description is required'),
});

type WarningForm = z.infer<typeof warningSchema>;

function CreateWarningDialog() {
  const [open, setOpen] = useState(false);
  const createWarning = useCreateWarning();
  const { data: residents } = useResidents();
  const { data: rules } = useRules();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WarningForm>({
    resolver: zodResolver(warningSchema),
    defaultValues: { resident_id: '', rule_id: NO_RULE, description: '' },
  });

  const residentOptions = residents?.map((r) => ({ id: r.id, label: `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || r.id })) ?? [];

  const onSubmit = (values: WarningForm) => {
    createWarning.mutate(
      {
        resident_id: values.resident_id,
        rule_id: values.rule_id === NO_RULE ? undefined : values.rule_id,
        description: values.description,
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
          Nuevo Aviso
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo Aviso</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Residente</Label>
            <Select value={watch('resident_id')} onValueChange={(v) => setValue('resident_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar residente" />
              </SelectTrigger>
              <SelectContent>
                {residentOptions.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.resident_id && <p className="text-sm text-destructive">{errors.resident_id.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Regla (opcional)</Label>
            <Select value={watch('rule_id')} onValueChange={(v) => setValue('rule_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Sin regla específica" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_RULE}>Sin regla específica</SelectItem>
                {rules?.map((rule) => (
                  <SelectItem key={rule.id} value={rule.id}>
                    {rule.type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" rows={3} {...register('description')} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          {createWarning.isError && (
            <p className="text-sm text-destructive">
              {createWarning.error instanceof ApiError ? createWarning.error.message : 'Error al crear el aviso'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createWarning.isPending}>
              {createWarning.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function WarningsPage() {
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = useWarningsPaged(undefined, limit, offset);
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;

  return (
    <div>
      <PageHeader title="Avisos" description="Avisos de violación de reglas emitidos a residentes" actions={<CreateWarningDialog />} />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title="Sin avisos" description="Los avisos emitidos a residentes aparecerán aquí." />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
          {data.map((w) => {
            const residentName = `${w.resident_first_name ?? ''} ${w.resident_last_name ?? ''}`.trim() || w.resident_id;
            const initials = [(w.resident_first_name ?? '')[0], (w.resident_last_name ?? '')[0]].filter(Boolean).join('').toUpperCase() || '?';
            return (
            <div key={w.id}
              style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16, transition:'background .15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
            >
              <div style={{ display:'flex', alignItems:'flex-start', gap:12, minWidth:0 }}>
                <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <span style={{ fontSize:12, fontWeight:700, color:'#1D1D1F' }}>{initials}</span>
                </div>
                <div style={{ minWidth:0 }}>
                  <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{residentName}</p>
                  {w.rule_type && (
                    <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>
                      {w.rule_type}
                      {w.rule_description ? ` — ${w.rule_description}` : ''}
                    </p>
                  )}
                  {w.description && <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>{w.description}</p>}
                  <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>{formatDate(w.created_at)}</p>
                </div>
              </div>
              <Badge variant={LEVEL_VARIANTS[w.level] ?? 'outline'} className="shrink-0">
                Level {w.level}
              </Badge>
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
