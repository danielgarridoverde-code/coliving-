'use client';

import React, { useState } from 'react';
import {
  Users2, LogIn, LogOut, Calendar, Building2, Home, Phone, Car,
  RefreshCw, Check, X, Clock, CheckCircle,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatDate } from '@/lib/utils';
import { useAllVisits, useAdminCheckIn, useAdminCheckOut } from '@/features/residents/hooks';
import { useApproveVisit, useRejectVisit } from '@/features/visits/hooks';
import type { ResidentVisit } from '@/features/residents/api';

const STATUS_LABELS: Record<string, string> = {
  PENDING_APPROVAL: 'Pendiente de aprobación',
  APPROVED:  'Aprobada',
  REGISTERED:'Esperada',
  ARRIVED:   'En el edificio',
  DEPARTED:  'Retirada',
  REJECTED:  'Rechazada',
  CANCELLED: 'Cancelada',
};

const STATUS_COLOR: Record<string, { bg: string; text: string }> = {
  PENDING_APPROVAL: { bg: '#FDF0EC', text: '#E07A5F' },
  APPROVED:  { bg: '#E8F8EC', text: '#1A7A35' },
  REGISTERED:{ bg: 'rgba(0,0,0,.04)', text: '#1D1D1F' },
  ARRIVED:   { bg: '#E8F8EC', text: '#1A7A35' },
  DEPARTED:  { bg: '#F8F6F2', text: '#5F7488' },
  REJECTED:  { bg: '#FFF0EF', text: '#FF3B30' },
  CANCELLED: { bg: '#FFF0EF', text: '#FF3B30' },
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function StatusChip({ status }: { status: string }) {
  const { bg, text } = STATUS_COLOR[status] ?? { bg: '#F8F6F2', text: '#5F7488' };
  return (
    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-[700] shrink-0"
      style={{ background: bg, color: text }}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function VisitRow({ visit, onCheckIn, onCheckOut, checkingIn, checkingOut }: {
  visit: ResidentVisit;
  onCheckIn: (id: string) => void;
  onCheckOut: (id: string) => void;
  checkingIn: boolean;
  checkingOut: boolean;
}) {
  const residentName = [visit.first_name, visit.last_name].filter(Boolean).join(' ') || 'Residente';
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b last:border-b-0" style={{ transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-sm truncate">{visit.visitor_name}</p>
          <StatusChip status={visit.status} />
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users2 className="h-3 w-3" />
            {residentName}
          </span>
          {visit.property_name && (
            <span className="flex items-center gap-1">
              <Building2 className="h-3 w-3" />
              {visit.property_name}
            </span>
          )}
          {visit.room_name && (
            <span className="flex items-center gap-1">
              <Home className="h-3 w-3" />
              Hab. residente: {visit.room_name}
            </span>
          )}
          {visit.phone && (
            <span className="flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {visit.phone}
            </span>
          )}
          {visit.vehicle && (
            <span className="flex items-center gap-1">
              <Car className="h-3 w-3" />
              {visit.vehicle}{visit.plate ? ` · ${visit.plate}` : ''}
            </span>
          )}
        </div>
        {visit.rejected_reason && (
          <p className="text-xs mt-0.5" style={{ color: '#E07A5F' }}>Motivo: {visit.rejected_reason}</p>
        )}
      </div>

      <div className="flex flex-col items-start sm:items-end text-xs text-muted-foreground gap-0.5 shrink-0">
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {formatDate(visit.scheduled_at)}
        </span>
        {(visit as { scheduled_end_at?: string }).scheduled_end_at && (
          <span className="text-xs text-muted-foreground">
            Salida antes: {formatDate((visit as { scheduled_end_at?: string }).scheduled_end_at!)}
          </span>
        )}
        {visit.checkin_at && (
          <span className="text-green-600 font-medium">
            Entrada: {new Date(visit.checkin_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        {visit.checkout_at && (
          <span className="text-gray-500">
            Salida: {new Date(visit.checkout_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      <div className="flex gap-2 shrink-0">
        {visit.status === 'REGISTERED' && (
          <Button size="sm" variant="outline"
            className="text-green-700 border-green-200 hover:bg-green-50"
            disabled={checkingIn}
            onClick={() => onCheckIn(visit.id)}>
            <LogIn className="h-3.5 w-3.5 mr-1" /> Entrada
          </Button>
        )}
        {visit.status === 'ARRIVED' && (
          <Button size="sm" variant="outline" className="text-gray-700"
            disabled={checkingOut}
            onClick={() => onCheckOut(visit.id)}>
            <LogOut className="h-3.5 w-3.5 mr-1" /> Salida
          </Button>
        )}
      </div>
    </div>
  );
}

function PendingRow({ visit, refetch }: { visit: ResidentVisit; refetch: () => void }) {
  const approve = useApproveVisit();
  const reject  = useRejectVisit();
  const [expanding, setExpanding] = useState(false);
  const [endAt, setEndAt]         = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason]       = useState('');
  const residentName = [visit.first_name, visit.last_name].filter(Boolean).join(' ') || 'Residente';

  return (
    <div className="rounded-[12px] border mb-2 overflow-hidden"
      style={{ borderColor: 'rgba(224,122,95,.25)', background: '#FFFBF9' }}>
      <div className="flex items-start gap-3 px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: '#FDF0EC' }}>
          <Users2 className="h-4 w-4" style={{ color: '#E07A5F' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm" style={{ color: '#1D1D1F' }}>{visit.visitor_name}</p>
            <StatusChip status={visit.status} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Residente: {residentName}
            {visit.room_name && ` · Hab. ${visit.room_name}`}
            {visit.property_name && ` · ${visit.property_name}`}
          </p>
          <p className="text-xs text-muted-foreground">
            Llegada: {formatDate(visit.scheduled_at)}
            {visit.phone && ` · ${visit.phone}`}
            {visit.vehicle && ` · ${visit.vehicle}${visit.plate ? ` (${visit.plate})` : ''}`}
          </p>
        </div>
        {!expanding && !rejecting && (
          <div className="flex gap-1.5 shrink-0">
            <button onClick={() => { setExpanding(true); setRejecting(false); }}
              className="flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-[600] text-white"
              style={{ background: '#3DAA6E' }}>
              <Check className="h-3 w-3" /> Aprobar
            </button>
            <button onClick={() => { setRejecting(true); setExpanding(false); }}
              className="flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-[600]"
              style={{ background: '#FDF0EC', color: '#E07A5F' }}>
              <X className="h-3 w-3" /> Rechazar
            </button>
          </div>
        )}
      </div>

      {expanding && (
        <div className="px-4 pb-3 pt-0 border-t" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F8FFF9' }}>
          <p className="text-xs font-[600] text-muted-foreground mb-2 mt-2">Hora máxima de salida *</p>
          <div className="flex gap-2 items-center">
            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input type="datetime-local" value={endAt} onChange={e => setEndAt(e.target.value)}
              className="flex-1 rounded-[8px] border px-2.5 py-1.5 text-sm"
              style={{ borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
            <button disabled={!endAt || approve.isPending}
              onClick={() => approve.mutate({ visitId: visit.id, dto: { scheduled_end_at: endAt } }, {
                onSuccess: () => { setExpanding(false); setEndAt(''); refetch(); },
              })}
              className="flex items-center gap-1 rounded-[8px] px-3 py-1.5 text-[12px] font-[600] text-white disabled:opacity-50"
              style={{ background: '#3DAA6E' }}>
              <CheckCircle className="h-3 w-3" /> {approve.isPending ? '…' : 'Confirmar'}
            </button>
            <button onClick={() => setExpanding(false)} className="rounded-[8px] px-2 py-1.5" style={{ background: '#E5E5EA' }}>
              <X className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
            </button>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="px-4 pb-3 pt-0 border-t" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#FFF9F8' }}>
          <p className="text-xs font-[600] text-muted-foreground mb-2 mt-2">Motivo (opcional)</p>
          <div className="flex gap-2">
            <input value={reason} onChange={e => setReason(e.target.value)}
              placeholder="Ej. No hay cupo disponible ese día"
              className="flex-1 rounded-[8px] border px-2.5 py-1.5 text-sm"
              style={{ borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
            <button disabled={reject.isPending}
              onClick={() => reject.mutate({ visitId: visit.id, dto: { reason: reason || undefined } }, {
                onSuccess: () => { setRejecting(false); setReason(''); refetch(); },
              })}
              className="flex items-center gap-1 rounded-[8px] px-3 py-1.5 text-[12px] font-[600] text-white disabled:opacity-50"
              style={{ background: '#E07A5F' }}>
              {reject.isPending ? '…' : 'Rechazar'}
            </button>
            <button onClick={() => setRejecting(false)} className="rounded-[8px] px-2 py-1.5" style={{ background: '#E5E5EA' }}>
              <X className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const STATUS_FILTERS = ['', 'PENDING_APPROVAL', 'APPROVED', 'REGISTERED', 'ARRIVED', 'DEPARTED'] as const;
const FILTER_LABELS: Record<string, string> = {
  '': 'Todas', PENDING_APPROVAL: 'Pendientes', APPROVED: 'Aprobadas',
  REGISTERED: 'Esperadas', ARRIVED: 'En edificio', DEPARTED: 'Retiradas',
};

export default function AdminVisitsPage() {
  const [date, setDate]             = useState(todayISO());
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data: visits, isLoading, isError, error, refetch } = useAllVisits(
    date || undefined,
    statusFilter || undefined,
  );

  const checkIn  = useAdminCheckIn();
  const checkOut = useAdminCheckOut();

  const pending  = visits?.filter(v => v.status === 'PENDING_APPROVAL') ?? [];
  const rest     = visits?.filter(v => v.status !== 'PENDING_APPROVAL') ?? [];
  const arrived  = visits?.filter(v => v.status === 'ARRIVED').length  ?? 0;
  const expected = visits?.filter(v => v.status === 'REGISTERED').length ?? 0;
  const departed = visits?.filter(v => v.status === 'DEPARTED').length ?? 0;

  return (
    <div>
      <PageHeader
        title="Visitas de residentes"
        description="Visitas personales agendadas por los residentes. Para ver visitas de prospectos ve a Entrevistas."
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1.5" /> Actualizar
          </Button>
        }
      />

      {/* Summary pills */}
      <div className="px-4 pb-3 flex gap-2 flex-wrap text-sm">
        {pending.length > 0 && (
          <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-[700]"
            style={{ background: '#FDF0EC', color: '#E07A5F', border: '1px solid rgba(224,122,95,.2)' }}>
            <span className="h-2 w-2 rounded-full inline-block" style={{ background: '#E07A5F' }} />
            Pendientes: {pending.length}
          </span>
        )}
        <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-[600]"
          style={{ background: '#E8F8EC', color: '#1A7A35', border: '1px solid rgba(52,199,89,.2)' }}>
          <span className="h-2 w-2 rounded-full bg-green-500 inline-block" />
          En edificio: {arrived}
        </span>
        <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-[600]"
          style={{ background: 'rgba(0,0,0,.04)', color: '#1D1D1F', border: '1px solid rgba(0,122,255,.15)' }}>
          <span className="h-2 w-2 rounded-full bg-blue-400 inline-block" />
          Esperadas: {expected}
        </span>
        <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-[600]"
          style={{ background: '#F8F6F2', color: '#5F7488', border: '1px solid rgba(0,0,0,.06)' }}>
          Retiradas: {departed}
        </span>
      </div>

      {/* Filters */}
      <div className="px-4 pb-4 flex flex-wrap gap-2 items-center">
        <Input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="w-40 h-8 text-sm"
        />
        <div className="flex gap-1.5 flex-wrap">
          {STATUS_FILTERS.map(s => (
            <Button key={s} size="sm"
              variant={statusFilter === s ? 'default' : 'outline'}
              className="h-8 text-xs"
              onClick={() => setStatusFilter(s)}>
              {FILTER_LABELS[s]}
            </Button>
          ))}
        </div>
      </div>

      {isLoading && <div className="mx-4"><ListSkeleton rows={5} /></div>}
      {isError && <div className="mx-4"><ErrorState error={error} onRetry={() => refetch()} /></div>}

      {!isLoading && !isError && (
        <>
          {/* Pending approval section — always shown first */}
          {pending.length > 0 && (
            <div className="mx-4 mb-4">
              <p className="text-xs font-[700] uppercase tracking-wide mb-2"
                style={{ color: '#E07A5F' }}>
                Pendientes de aprobación ({pending.length})
              </p>
              {pending.map(v => <PendingRow key={v.id} visit={v} refetch={refetch} />)}
            </div>
          )}

          {/* Rest of visits */}
          {rest.length > 0 && (
            <div className="mx-4" style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
              {rest.map(v => (
                <VisitRow
                  key={v.id}
                  visit={v}
                  onCheckIn={id => checkIn.mutate(id)}
                  onCheckOut={id => checkOut.mutate(id)}
                  checkingIn={checkIn.isPending && checkIn.variables === v.id}
                  checkingOut={checkOut.isPending && checkOut.variables === v.id}
                />
              ))}
            </div>
          )}

          {pending.length === 0 && rest.length === 0 && (
            <div className="mx-4">
              <EmptyState
                title="Sin visitas"
                description="No hay visitas registradas para los filtros seleccionados."
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
