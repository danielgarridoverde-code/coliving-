'use client';

import { useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatDate } from '@/lib/utils';
import { useAuditLog } from '@/features/audit/hooks';
import type { AuditLogEntry } from '@/types/domain';

const ENTITY_TYPES = [
  'contract_id', 'resident_id', 'property_id', 'room_id',
  'prospect_id', 'event', 'payment', 'obligation',
];

function categoryVariant(category: string): 'outline' | 'secondary' | 'destructive' {
  if (category === 'FINANCIAL') return 'destructive';
  return 'secondary';
}

function resultVariant(result: string): 'outline' | 'secondary' {
  return result === 'OK' ? 'secondary' : 'outline';
}

function AuditRow({ entry }: { entry: AuditLogEntry }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div
          className="flex cursor-pointer items-start justify-between gap-3"
          onClick={() => entry.new_value && setExpanded((v) => !v)}
        >
          <div className="flex min-w-0 items-start gap-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="font-medium text-sm">{entry.action}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {entry.entity_type}
                {entry.entity_id ? ` · ${entry.entity_id.slice(0, 8)}…` : ''}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {entry.role ?? '—'}
                {entry.user_id ? ` · ${entry.user_id.slice(0, 8)}…` : ''}
                {' · '}{formatDate(entry.created_at)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Badge variant={categoryVariant(entry.category)} className="text-xs">
              {entry.category}
            </Badge>
            <Badge variant={resultVariant(entry.result)} className="text-xs">
              {entry.result}
            </Badge>
          </div>
        </div>
        {expanded && entry.new_value && (
          <pre className="mt-3 overflow-x-auto rounded-md bg-muted p-3 text-xs text-muted-foreground">
            {JSON.stringify(entry.new_value, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

export default function AuditPage() {
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

  const filters = {
    entity_type: entityType || undefined,
    entity_id: entityId || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const { data, isLoading, isError, error, refetch } = useAuditLog(filters);

  const rows = (data ?? []).filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.action.toLowerCase().includes(q) ||
      e.entity_type.toLowerCase().includes(q) ||
      (e.entity_id ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Registro de auditoría"
        description="Historial completo de eventos del sistema (solo propietarios)"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Tipo de entidad
          </Label>
          <select
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
          >
            <option value="">Todos</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            ID de entidad
          </Label>
          <Input
            placeholder="UUID…"
            value={entityId}
            onChange={(e) => setEntityId(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Desde
          </Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Hasta
          </Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por acción o entidad…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading && <ListSkeleton rows={8} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && rows.length === 0 && (
        <EmptyState
          title="Sin registros"
          description="No hay entradas de auditoría para los filtros seleccionados."
        />
      )}

      {!isLoading && !isError && rows.length > 0 && (
        <>
          <p className="mb-3 text-xs text-muted-foreground">{rows.length} registros (máx. 200)</p>
          <div className="space-y-2">
            {rows.map((entry) => (
              <AuditRow key={entry.id} entry={entry} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
