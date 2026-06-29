'use client';

import Link from 'next/link';
import { Users, Star, ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useWaitlist } from '@/features/prospects/hooks';
import type { WaitlistEntry } from '@/features/prospects/hooks';

function WaitlistRow({ entry, rank }: { entry: WaitlistEntry; rank: number }) {
  const name = [entry.first_name, entry.last_name].filter(Boolean).join(' ') || 'Prospecto sin nombre';
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-4">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
            {rank}
          </span>
          <div>
            <p className="font-semibold">{name}</p>
            <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3" />
                Score {entry.score}
              </span>
              {entry.priority > 0 && (
                <Badge variant="secondary" className="text-xs">
                  Prioridad {entry.priority}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <Link
          href={`/admin/prospects/${entry.prospect_id}`}
          className="flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent"
        >
          Ver prospecto
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardContent>
    </Card>
  );
}

export default function WaitlistPage() {
  const { data, isLoading, isError, error, refetch } = useWaitlist();

  return (
    <div>
      <PageHeader
        title="Lista de espera"
        description="Prospectos aprobados esperando una habitación disponible, ordenados por prioridad y score"
      />

      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Users className="h-4 w-4" />
        {data ? `${data.length} prospecto${data.length !== 1 ? 's' : ''} en lista` : 'Cargando…'}
      </div>

      {isLoading && <ListSkeleton rows={5} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && (!data || data.length === 0) && (
        <EmptyState
          title="Lista de espera vacía"
          description="Los prospectos aprobados aparecen aquí cuando no hay habitaciones disponibles."
        />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((entry: WaitlistEntry, i: number) => (
            <WaitlistRow key={entry.id} entry={entry} rank={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
