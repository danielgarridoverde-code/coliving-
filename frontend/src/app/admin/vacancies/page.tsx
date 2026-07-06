'use client';

import { useState } from 'react';
import { Home, Users, DoorOpen, SendHorizontal } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useVacancies, useInviteCandidates, useReserveRoom } from '@/features/vacancies/hooks';
import type { Vacancy } from '@/features/vacancies/api';
import { ApiError } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';

function InviteDialog({ vacancy }: { vacancy: Vacancy }) {
  const [open, setOpen] = useState(false);
  const [topN, setTopN] = useState('3');
  const invite = useInviteCandidates(vacancy.id);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Users className="mr-1.5 h-3.5 w-3.5" />
        Invitar candidatos
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invitar candidatos</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Se notificará a los prospectos con mayor score (APPROVED) sobre esta vacante en{' '}
            <strong>{vacancy.property_name ?? 'propiedad'}</strong> — {vacancy.room_name ?? vacancy.room_id.slice(0, 8)}.
          </p>
          <div className="space-y-2">
            <Label htmlFor="top_n">Número de candidatos a invitar</Label>
            <Input
              id="top_n"
              type="number"
              min={1}
              max={10}
              value={topN}
              onChange={(e) => setTopN(e.target.value)}
            />
          </div>
          {invite.isError && (
            <p className="text-sm text-destructive">
              {invite.error instanceof ApiError ? invite.error.message : 'Error al invitar candidatos'}
            </p>
          )}
          {invite.isSuccess && (
            <p className="text-sm text-green-600">
              {(invite.data as { invited?: number })?.invited ?? 0} candidato(s) invitado(s).
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOpen(false); invite.reset(); }}>Cerrar</Button>
            {!invite.isSuccess && (
              <Button
                disabled={invite.isPending || !topN || Number(topN) < 1}
                onClick={() => invite.mutate(Number(topN))}
              >
                <SendHorizontal className="mr-1.5 h-3.5 w-3.5" />
                {invite.isPending ? 'Enviando…' : 'Invitar'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReserveDialog({ vacancy }: { vacancy: Vacancy }) {
  const [open, setOpen] = useState(false);
  const [prospectId, setProspectId] = useState('');
  const reserve = useReserveRoom(vacancy.id);

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <DoorOpen className="mr-1.5 h-3.5 w-3.5" />
        Reservar habitación
      </Button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { reserve.reset(); setProspectId(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reservar habitación para prospecto</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Habitación: <strong>{vacancy.room_name ?? vacancy.room_id.slice(0, 8)}</strong> en{' '}
            <strong>{vacancy.property_name ?? 'propiedad'}</strong>. La habitación cambiará a estado RESERVED y el prospecto a CONTRACTED.
          </p>
          <div className="space-y-2">
            <Label htmlFor="prospect_id">ID del prospecto (UUID)</Label>
            <Input
              id="prospect_id"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={prospectId}
              onChange={(e) => setProspectId(e.target.value)}
            />
          </div>
          {reserve.isError && (
            <p className="text-sm text-destructive">
              {reserve.error instanceof ApiError ? reserve.error.message : 'Error al reservar'}
            </p>
          )}
          {reserve.isSuccess && (
            <p className="text-sm text-green-600">Habitación reservada correctamente.</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOpen(false); }}>Cancelar</Button>
            {!reserve.isSuccess && (
              <Button
                disabled={reserve.isPending || !prospectId.trim()}
                onClick={() => reserve.mutate(prospectId.trim(), { onSuccess: () => setTimeout(() => setOpen(false), 1200) })}
              >
                {reserve.isPending ? 'Reservando…' : 'Confirmar reserva'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  const location = [vacancy.property_name, vacancy.room_name].filter(Boolean).join(' · ');
  return (
    <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)', transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='#fff'}
    >
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12 }}>
        <div style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.1)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Home className="h-4 w-4" style={{ color:'#1D1D1F' }} />
          </div>
          <div>
            <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{location || vacancy.room_id.slice(0, 8) + '…'}</p>
            <div style={{ marginTop:4, display:'flex', alignItems:'center', gap:8 }}>
              <StatusBadge status={vacancy.status} />
              {vacancy.type && (
                <Badge variant="outline" className="text-xs">{vacancy.type}</Badge>
              )}
              <span style={{ fontSize:11, color:'#8FA0B0' }}>{formatDate(vacancy.created_at)}</span>
            </div>
          </div>
        </div>
        {vacancy.status === 'AVAILABLE' && (
          <div style={{ display:'flex', flexShrink:0, gap:8 }}>
            <InviteDialog vacancy={vacancy} />
            <ReserveDialog vacancy={vacancy} />
          </div>
        )}
      </div>
    </div>
  );
}

const STATUS_FILTERS = ['ALL', 'AVAILABLE', 'RESERVED', 'FILLED'] as const;

export default function VacanciesPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const { data, isLoading, isError, error, refetch } = useVacancies(
    statusFilter === 'ALL' ? undefined : statusFilter,
  );

  const available = data?.filter((v) => v.status === 'AVAILABLE') ?? [];

  return (
    <div>
      <PageHeader
        title="Vacantes"
        description="Habitaciones disponibles — invita candidatos o reserva directamente para un prospecto"
      />

      {/* Status pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{ borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:600, border:'none', cursor:'pointer', transition:'all .15s', background: statusFilter === s ? '#1D1D1F' : 'rgba(0,0,0,.06)', color: statusFilter === s ? '#fff' : '#8FA0B0' }}
          >
            {s === 'ALL' ? 'Todas' : s}
          </button>
        ))}
      </div>

      {statusFilter === 'ALL' && !isLoading && available.length > 0 && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          <strong>{available.length}</strong> habitación{available.length !== 1 ? 'es disponibles' : ' disponible'} — considera invitar candidatos de la lista de espera.
        </div>
      )}

      {isLoading && <ListSkeleton rows={4} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && (!data || data.length === 0) && (
        <EmptyState
          title="Sin vacantes"
          description="Las vacantes se generan automáticamente cuando un residente hace check-out o una habitación queda disponible."
        />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((v) => (
            <VacancyCard key={v.id} vacancy={v} />
          ))}
        </div>
      )}
    </div>
  );
}
