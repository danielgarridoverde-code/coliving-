'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useProperties } from '@/features/properties/hooks';
import { useMaintenanceOrders, useCompleteMaintenanceOrder } from '@/features/operations/hooks';
import type { MaintenanceOrder } from '@/types/domain';

const STATUS_FILTERS = ['ALL', 'PENDING', 'COMPLETED'] as const;

function formatCurrency(value?: string | number | null) {
  if (value === null || value === undefined) return null;
  const num = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(num)) return null;
  return num.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

function MaintenanceOrderCard({ order, propertyName }: { order: MaintenanceOrder; propertyName?: string }) {
  const completeOrder = useCompleteMaintenanceOrder();
  const cost = formatCurrency(order.cost);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{(order.category ?? '').replace(/_/g, ' ') || 'Maintenance Order'}</p>
            <p className="truncate text-sm text-muted-foreground">
              {[propertyName, order.place_name].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Responsible</dt>
            <dd>{order.responsible ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Cost</dt>
            <dd>{cost ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Scheduled</dt>
            <dd>{order.scheduled_date ?? '—'}</dd>
          </div>
        </dl>
        {order.status === 'PENDING' && (
          <div className="pt-1">
            <Button size="sm" variant="outline" disabled={completeOrder.isPending} onClick={() => completeOrder.mutate(order.id)}>
              <Check className="mr-2 h-3.5 w-3.5" />
              {completeOrder.isPending ? 'Completando…' : 'Marcar Completo'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function MaintenanceOrdersPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const { data, isLoading, isError, error, refetch } = useMaintenanceOrders(statusFilter === 'ALL' ? undefined : statusFilter);
  const { data: properties } = useProperties();
  const propertyNames = new Map((properties ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader title="Órdenes de Mantenimiento" description="Seguimiento de trabajo y costos programados contra tickets abiertos" />

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList>
          {STATUS_FILTERS.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState
          title="Sin órdenes de mantenimiento"
          description="Crea una orden de mantenimiento desde un ticket para programar trabajo y rastrear su costo."
        />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((order) => (
            <MaintenanceOrderCard key={order.id} order={order} propertyName={propertyNames.get(order.property_id ?? '')} />
          ))}
        </div>
      )}
    </div>
  );
}
