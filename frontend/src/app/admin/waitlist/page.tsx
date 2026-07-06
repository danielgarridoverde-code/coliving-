'use client';

import Link from 'next/link';
import { Users, Star, ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useWaitlist } from '@/features/prospects/hooks';
import type { WaitlistEntry } from '@/features/prospects/hooks';

function WaitlistRow({ entry, rank }: { entry: WaitlistEntry; rank: number }) {
  const name = [entry.first_name, entry.last_name].filter(Boolean).join(' ') || 'Prospecto sin nombre';
  const initials = [(entry.first_name ?? '')[0], (entry.last_name ?? '')[0]].filter(Boolean).join('').toUpperCase() || '#';
  return (
    <div style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
    >
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <span style={{ fontSize:12, fontWeight:700, color:'#1D1D1F' }}>{initials}</span>
        </div>
        <div>
          <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{name}</p>
          <div style={{ marginTop:2, display:'flex', alignItems:'center', gap:12 }}>
            <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:11, color:'#8FA0B0' }}>
              <Star className="h-3 w-3" />
              Score {entry.score}
            </span>
            <span style={{ fontSize:11, fontWeight:600, color:'#8FA0B0' }}>#{rank}</span>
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
        style={{ display:'flex', alignItems:'center', gap:4, borderRadius:8, border:'1px solid rgba(0,0,0,.08)', padding:'5px 10px', fontSize:12, color:'#8FA0B0', textDecoration:'none', transition:'background .15s' }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
      >
        Ver prospecto
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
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
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
          {data.map((entry: WaitlistEntry, i: number) => (
            <WaitlistRow key={entry.id} entry={entry} rank={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
