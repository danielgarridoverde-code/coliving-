'use client';

import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNotifications, useMarkNotificationRead } from '@/features/notifications/hooks';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatDate } from '@/lib/utils';
import type { NotificationItem } from '@/types/system';

const PRIORITY_DOT: Record<string, string> = {
  CRITICAL: '#FF3B30',
  HIGH: '#FF9500',
  MEDIUM: '#0071E3',
  LOW: '#8FA0B0',
};

function NotificationCard({ n }: { n: NotificationItem }) {
  const markRead = useMarkNotificationRead();
  const isUnread = n.status !== 'READ';

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 rounded-[16px] bg-white px-4 py-3"
      style={{ boxShadow: '0px 1px 4px rgba(0,0,0,0.06)' }}
    >
      <div className="relative mt-0.5 flex-shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: '#F2F2F7' }}>
          <Bell className="h-4 w-4" style={{ color: '#5F7488' }} />
        </div>
        {isUnread && (
          <span
            className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white"
            style={{ background: PRIORITY_DOT[n.priority] ?? '#0071E3' }}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[15px] font-semibold leading-snug text-ios-label1">{n.title ?? 'Notificación'}</p>
          <span className="shrink-0 text-[12px] text-ios-label3">{formatDate(n.created_at)}</span>
        </div>
        {n.message && (
          <p className="mt-0.5 text-[13px] leading-snug text-ios-label2 line-clamp-2">{n.message}</p>
        )}
        {isUnread && (
          <button
            className="mt-2 text-[13px] font-semibold"
            style={{ color: '#0071E3' }}
            disabled={markRead.isPending}
            onClick={() => markRead.mutate(n.id)}
          >
            <CheckCheck className="mr-1 inline h-3.5 w-3.5" />
            Marcar como leída
          </button>
        )}
      </div>
    </motion.div>
  );
}

export default function PortalNotificationsPage() {
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const { data, isLoading, isError, error, refetch } = useNotifications(filter === 'UNREAD' ? 'UNREAD' : undefined);

  return (
    <div className="px-4 pb-8 pt-2">
      <h1 className="mb-3 text-[18px] font-bold tracking-tight text-ios-label1">Notificaciones</h1>

      <div className="mb-4 flex gap-2">
        {(['ALL', 'UNREAD'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors"
            style={
              filter === f
                ? { background: '#0071E3', color: '#fff' }
                : { background: '#F2F2F7', color: '#5F7488' }
            }
          >
            {f === 'ALL' ? 'Todas' : 'Sin leer'}
          </button>
        ))}
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState
          title={filter === 'UNREAD' ? 'Sin notificaciones nuevas' : 'Sin notificaciones'}
          description="Las notificaciones de tu cuenta aparecerán aquí."
        />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((n) => (
            <NotificationCard key={n.id} n={n} />
          ))}
        </div>
      )}
    </div>
  );
}
