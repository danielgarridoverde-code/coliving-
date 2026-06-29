'use client';

import { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useForecasts } from '@/features/finance/hooks';
import { useI18n } from '@/lib/i18n';

function num(value: string | number | null | undefined) {
  if (value == null) return null;
  return typeof value === 'string' ? Number(value) : value;
}

export default function ForecastsPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useForecasts();
  const [metricFilter, setMetricFilter] = useState('ALL');

  const metrics = useMemo(() => Array.from(new Set((data ?? []).map((f) => f.metric))).sort(), [data]);
  const filtered = metricFilter === 'ALL' ? data : data?.filter((f) => f.metric === metricFilter);

  return (
    <div>
      <PageHeader title={t('admin.intelligence.forecasts.title')} description={t('admin.intelligence.forecasts.description')} />

      {!isLoading && !isError && metrics.length > 1 && (
        <Tabs value={metricFilter} onValueChange={setMetricFilter} className="mb-4">
          <TabsList>
            <TabsTrigger value="ALL">{t('admin.intelligence.forecasts.allTab')}</TabsTrigger>
            {metrics.map((m) => (
              <TabsTrigger key={m} value={m}>
                {m.replace(/_/g, ' ')}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.intelligence.forecasts.empty')} description={t('admin.intelligence.forecasts.emptyDesc')} />
      )}

      {!isLoading && !isError && filtered && filtered.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((f) => (
            <Card key={f.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-wide">{f.metric.replace(/_/g, ' ')}</span>
                </div>
                <p className="mt-1 text-xl font-semibold">{num(f.projected_value)?.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">
                  {t('admin.intelligence.forecasts.projectedFor', {
                    period: f.period,
                    method: f.projection_method.replace(/_/g, ' '),
                  })}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
