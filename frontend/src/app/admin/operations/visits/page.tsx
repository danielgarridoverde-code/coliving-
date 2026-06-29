'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users2, LogIn, LogOut, Calendar, Building2, Home, Phone, Car, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatDate } from '@/lib/utils';
import { useAllVisits, useAdminCheckIn, useAdminCheckOut } from '@/features/residents/hooks';
import type { ResidentVisit } from '@/features/residents/api';

const STATUS_LABELS: Record<string, string> = {
  REGISTERED: 'Esperada',
  ARRIVED:    'En el edificio',
  DEPARTED:   'Retirada',
  CANCELLED:  'Cancelada',
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  REGISTERED: 'outline',
  ARRIVED:    'default',
  DEPARTED:   'secondary',
  CANCELLED:  'destructive',
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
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
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b last:border-b-0">
      {/* Visitor info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-sm truncate">{visit.visitor_name}</p>
          <Badge variant={STATUS_VARIANT[visit.status] ?? 'outline'}>
            {STATUS_LABELS[visit.status] ?? visit.status}
          </Badge>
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
              {visit.room_name}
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
      </div>

      {/* Time column */}
      <div className="flex flex-col items-start sm:items-end text-xs text-muted-foreground gap-0.5 shrink-0">
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {formatDate(visit.scheduled_at)}
        </span>
        {visit.checkin_at && (
          <span className="text-green-600 font-medium">Entrada: {new Date(visit.checkin_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</span>
        )}
        {visit.checkout_at && (
          <span className="text-gray-500">Salida: {new Date(visit.checkout_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 shrink-0">
        {visit.status === 'REGISTERED' && (
          <Button
            size="sm"
            variant="outline"
            className="text-green-700 border-green-200 hover:bg-green-50"
            disabled={checkingIn}
            onClick={() => onCheckIn(visit.id)}
          >
            <LogIn className="h-3.5 w-3.5 mr-1" />
            Entrada
          </Button>
        )}
        {visit.status === 'ARRIVED' && (
          <Button
            size="sm"
            variant="outline"
            className="text-gray-700"
            disabled={checkingOut}
            onClick={() => onCheckOut(visit.id)}
          >
            <LogOut className="h-3.5 w-3.5 mr-1" />
            Salida
          </Button>
        )}
      </div>
    </div>
  );
}

export default function AdminVisitsPage() {
  const [date, setDate] = useState(todayISO());
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data: visits, isLoading, isError, error, refetch } = useAllVisits(
    date || undefined,
    statusFilter || undefined,
  );

  const checkIn  = useAdminCheckIn();
  const checkOut = useAdminCheckOut();

  const arrived   = visits?.filter(v => v.status === 'ARRIVED').length  ?? 0;
  const expected  = visits?.filter(v => v.status === 'REGISTERED').length ?? 0;
  const departed  = visits?.filter(v => v.status === 'DEPARTED').length ?? 0;

  return (
    <div>
      <PageHeader
        title="Control de visitas"
        description="Registra entradas y salidas de visitantes en tiempo real."
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1.5" /> Actualizar
          </Button>
        }
      />

      {/* Summary pills */}
      <div className="px-4 pb-3 flex gap-3 flex-wrap text-sm">
        <span className="flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-3 py-1 text-green-700 font-medium">
          <span className="h-2 w-2 rounded-full bg-green-500 inline-block" />
          En el edificio: {arrived}
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-blue-700 font-medium">
          <span className="h-2 w-2 rounded-full bg-blue-400 inline-block" />
          Esperadas: {expected}
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-gray-50 border px-3 py-1 text-gray-600 font-medium">
          Retiradas hoy: {departed}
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
        <div className="flex gap-1.5">
          {(['', 'REGISTERED', 'ARRIVED', 'DEPARTED'] as const).map(s => (
            <Button
              key={s}
              size="sm"
              variant={statusFilter === s ? 'default' : 'outline'}
              className="h-8 text-xs"
              onClick={() => setStatusFilter(s)}
            >
              {s === '' ? 'Todas' : STATUS_LABELS[s]}
            </Button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="mx-4 rounded-[12px] border bg-card overflow-hidden">
        {isLoading && <ListSkeleton rows={5} />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isLoading && !isError && (visits?.length ?? 0) === 0 && (
          <EmptyState
            title="Sin visitas"
            description="No hay visitas registradas para los filtros seleccionados."
          />
        )}
        {!isLoading && visits && visits.length > 0 && visits.map(v => (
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
    </div>
  );
}
