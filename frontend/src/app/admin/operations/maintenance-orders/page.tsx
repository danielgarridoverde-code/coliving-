'use client';

import { useState } from 'react';
import { Check, Wrench, Calendar, DollarSign, User } from 'lucide-react';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useProperties } from '@/features/properties/hooks';
import { useMaintenanceOrders, useCompleteMaintenanceOrder } from '@/features/operations/hooks';
import type { MaintenanceOrder } from '@/types/domain';

// ── Tokens ───────────────────────────────────────────────────────────────────
const N      = '#1D1D1F';
const T      = '#0071E3';
const G      = '#3DAA6E';
const GBG    = 'rgba(61,170,110,.10)';
const OR     = '#E07A5F';
const ORBG   = 'rgba(224,122,95,.10)';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.09)';

const CAT_LABEL: Record<string, string> = {
  TRASH: 'Basura', BATHROOM: 'Baño', KITCHEN_DIRTY: 'Cocina sucia',
  KITCHEN_OCCUPIED: 'Cocina ocupada', HOT: 'Temperatura alta',
  COLD: 'Temperatura baja', DAMAGE_ROOM: 'Daño en habitación',
  DAMAGE_COMMON: 'Daño en área común', OTHER: 'Otro',
};

function fmt(v?: string | number | null) {
  if (v === null || v === undefined) return null;
  const n = typeof v === 'string' ? Number(v) : v;
  if (Number.isNaN(n)) return null;
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function fmtDate(s?: string | null) {
  if (!s) return null;
  try {
    return new Date(s + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return s; }
}

function OrderCard({ order, propertyName }: { order: MaintenanceOrder; propertyName?: string }) {
  const complete = useCompleteMaintenanceOrder();
  const done = order.status === 'COMPLETED';
  const cost = fmt(order.cost);

  return (
    <div style={{
      background: '#fff', border: `1px solid ${done ? 'rgba(61,170,110,.2)' : BORDER}`,
      borderRadius: 14, padding: '14px 16px',
      boxShadow: done ? 'none' : '0 1px 4px rgba(0,0,0,.04)',
      opacity: done ? 0.8 : 1,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: N, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {CAT_LABEL[order.category ?? ''] ?? (order.category ?? 'Orden de mantenimiento')}
          </p>
          <p style={{ fontSize: 11, color: G3, margin: '2px 0 0' }}>
            {[propertyName, order.place_name].filter(Boolean).join(' · ') || '—'}
          </p>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 999,
          background: done ? GBG : ORBG, color: done ? G : OR,
          whiteSpace: 'nowrap', flexShrink: 0,
        }}>
          {done ? 'Completada' : 'Pendiente'}
        </span>
      </div>

      {/* Details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12 }}>
        {order.responsible && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <User size={12} color={G3} strokeWidth={1.75} />
            <span style={{ fontSize: 12, color: G3 }}>{order.responsible}</span>
          </div>
        )}
        {cost && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <DollarSign size={12} color={G3} strokeWidth={1.75} />
            <span style={{ fontSize: 12, color: N, fontWeight: 600 }}>{cost}</span>
          </div>
        )}
        {order.scheduled_date && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={12} color={T} strokeWidth={1.75} />
            <span style={{ fontSize: 12, color: T, fontWeight: 600 }}>{fmtDate(order.scheduled_date)}</span>
          </div>
        )}
      </div>

      {!done && (
        <button
          disabled={complete.isPending}
          onClick={() => complete.mutate(order.id)}
          style={{ height: 34, padding: '0 14px', borderRadius: 9, background: GBG, border: `1px solid rgba(61,170,110,.2)`, color: G, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Check size={13} color={G} />
          {complete.isPending ? 'Marcando…' : 'Marcar como completada'}
        </button>
      )}
    </div>
  );
}

const FILTERS = ['ALL', 'PENDING', 'COMPLETED'] as const;
const FILTER_LABEL = { ALL: 'Todas', PENDING: 'Pendientes', COMPLETED: 'Completadas' };

export default function MaintenanceOrdersPage() {
  const [filter, setFilter] = useState<string>('ALL');
  const { data, isLoading, isError, error, refetch } = useMaintenanceOrders(filter === 'ALL' ? undefined : filter);
  const { data: properties } = useProperties();
  const propNames = new Map((properties ?? []).map(p => [p.id, p.name]));

  const pending   = (data ?? []).filter(o => o.status === 'PENDING').length;
  const completed = (data ?? []).filter(o => o.status === 'COMPLETED').length;

  return (
    <div style={{  }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: N, margin: 0, letterSpacing: '-.5px', lineHeight: 1.15 }}>Mantenimiento</h1>
          <p style={{ fontSize: 12, color: G3, margin: '3px 0 0' }}>Órdenes de trabajo programadas contra tickets abiertos</p>
        </div>
        {!isLoading && (data ?? []).length > 0 && (
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ textAlign: 'center', padding: '5px 12px', background: ORBG, borderRadius: 10, border: `1px solid rgba(224,122,95,.2)` }}>
              <p style={{ fontSize: 16, fontWeight: 800, color: OR, margin: 0 }}>{pending}</p>
              <p style={{ fontSize: 9, color: OR, margin: 0, fontWeight: 700 }}>PENDIENTES</p>
            </div>
            <div style={{ textAlign: 'center', padding: '5px 12px', background: GBG, borderRadius: 10, border: `1px solid rgba(61,170,110,.2)` }}>
              <p style={{ fontSize: 16, fontWeight: 800, color: G, margin: 0 }}>{completed}</p>
              <p style={{ fontSize: 9, color: G, margin: 0, fontWeight: 700 }}>COMPLETADAS</p>
            </div>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
        {FILTERS.map(f => {
          const active = filter === f;
          return (
            <button key={f} onClick={() => setFilter(f)} style={{ height: 30, padding: '0 14px', borderRadius: 999, border: `1.5px solid ${active ? T : BORDER}`, background: active ? T : '#fff', color: active ? '#fff' : G3, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
              {FILTER_LABEL[f]}
            </button>
          );
        })}
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && (data ?? []).length === 0 && (
        <EmptyState
          title="Sin órdenes de mantenimiento"
          description="Crea una orden de mantenimiento desde un ticket para programar trabajo y rastrear costos."
        />
      )}

      {!isLoading && !isError && (data ?? []).length > 0 && (
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {(data ?? []).map(order => (
            <OrderCard key={order.id} order={order} propertyName={propNames.get(order.property_id ?? '')} />
          ))}
        </div>
      )}
    </div>
  );
}
