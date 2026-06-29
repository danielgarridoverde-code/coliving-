'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useRecommendations, useApplyRecommendation } from '@/features/finance/hooks';
import { useI18n } from '@/lib/i18n';

const RECOMMENDATION_STATUSES = ['PENDING', 'APPLIED'] as const;

export default function RecommendationsPage() {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const { data, isLoading, isError, error, refetch } = useRecommendations(statusFilter === 'ALL' ? undefined : statusFilter);
  const apply = useApplyRecommendation();

  return (
    <div>
      <PageHeader title={t('admin.intelligence.recommendations.title')} description={t('admin.intelligence.recommendations.description')} />

      <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="ALL">{t('admin.intelligence.recommendations.allTab')}</TabsTrigger>
          {RECOMMENDATION_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.intelligence.recommendations.empty')} description={t('admin.intelligence.recommendations.emptyDesc')} />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-3">
          {data.map((rec) => (
            <Card key={rec.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{rec.description}</p>
                  {rec.expected_impact && (
                    <p className="text-sm text-muted-foreground">
                      {t('admin.intelligence.recommendations.expectedImpact')}{' '}
                      {typeof rec.expected_impact === 'string' ? rec.expected_impact : JSON.stringify(rec.expected_impact)}
                    </p>
                  )}
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{rec.action_type.replace(/_/g, ' ')}</p>
                </div>
                {rec.status === 'PENDING' ? (
                  <Button size="sm" disabled={apply.isPending} onClick={() => apply.mutate(rec.id)}>
                    {t('admin.intelligence.recommendations.apply')}
                  </Button>
                ) : (
                  <StatusBadge status={rec.status} />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
