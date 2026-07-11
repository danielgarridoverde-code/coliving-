'use client';

import { useState, type CSSProperties } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { InsightCard } from '@/components/finance/insight-card';
import { useInsights, useSetInsightStatus } from '@/features/finance/hooks';
import { useI18n } from '@/lib/i18n';

const INSIGHT_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'ACTED', 'DISMISSED'] as const;

export default function InsightsPage() {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const { data, isLoading, isError, error, refetch } = useInsights(statusFilter === 'ALL' ? undefined : statusFilter);
  const setStatus = useSetInsightStatus();

  return (
    <div>
      <PageHeader
        title={t('admin.intelligence.insights.title')}
        description={t('admin.intelligence.insights.description')}
      />

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList className="flex overflow-x-auto gap-0.5 h-auto p-1 w-full justify-start [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' } as CSSProperties}>
          <TabsTrigger value="ALL">{t('admin.intelligence.insights.allTab')}</TabsTrigger>
          {INSIGHT_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.intelligence.insights.empty')} description={t('admin.intelligence.insights.emptyDesc')} />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((insight) => (
            <InsightCard
              key={insight.id}
              insight={insight}
              isMutating={setStatus.isPending}
              onAcknowledge={() => setStatus.mutate({ id: insight.id, status: 'ACKNOWLEDGED' })}
              onAct={() => setStatus.mutate({ id: insight.id, status: 'ACTED' })}
              onDismiss={() => setStatus.mutate({ id: insight.id, status: 'DISMISSED' })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
