'use client';

import Link from 'next/link';
import { TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { MetricCard } from '@/components/finance/metric-card';
import { InsightCard } from '@/components/finance/insight-card';
import { formatDate } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import {
  usePortfolioSnapshots,
  useInsights,
  useRecommendations,
  useForecasts,
  useSetInsightStatus,
  useApplyRecommendation,
} from '@/features/finance/hooks';

function num(value: string | number | null | undefined) {
  if (value == null) return null;
  return typeof value === 'string' ? Number(value) : value;
}

function series<T>(snapshots: T[] | undefined, key: keyof T) {
  return (snapshots ?? []).map((s) => num(s[key] as string | number) ?? 0);
}

function PortfolioMetrics() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = usePortfolioSnapshots();

  if (isLoading) return <ListSkeleton rows={3} />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return <EmptyState title={t('admin.analytics.portfolio.snapshotEmpty')} description={t('admin.analytics.portfolio.snapshotEmptyDesc')} />;
  }

  const sorted = [...data].sort((a, b) => a.period.localeCompare(b.period));
  const latest = sorted[sorted.length - 1];

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {t('admin.analytics.portfolio.asOf', { date: formatDate(latest.computed_at), n: latest.total_properties })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard title={t('admin.analytics.portfolio.portfolioNOI')} value={num(latest.portfolio_noi)} history={series(sorted, 'portfolio_noi')} />
        <MetricCard title={t('admin.analytics.portfolio.portfolioCashFlow')} value={num(latest.portfolio_cash_flow)} history={series(sorted, 'portfolio_cash_flow')} />
        <MetricCard title={t('admin.analytics.portfolio.portfolioROI')} value={num(latest.portfolio_roi)} format="percent" history={series(sorted, 'portfolio_roi')} />
        <MetricCard title={t('admin.analytics.portfolio.totalEquity')} value={num(latest.total_equity)} history={series(sorted, 'total_equity')} />
        <MetricCard title={t('admin.analytics.portfolio.totalMarketValue')} value={num(latest.total_market_value)} history={series(sorted, 'total_market_value')} />
        <MetricCard title={t('admin.analytics.portfolio.totalDebt')} value={num(latest.total_debt)} history={series(sorted, 'total_debt')} />
        <MetricCard title={t('admin.analytics.portfolio.totalInvestedCapital')} value={num(latest.total_invested_capital)} history={series(sorted, 'total_invested_capital')} />
      </div>
    </div>
  );
}

function InsightsSection() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useInsights('OPEN');
  const setStatus = useSetInsightStatus();

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.portfolio.insightsTitle')}</h2>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.analytics.portfolio.insightsEmpty')} description={t('admin.analytics.portfolio.insightsEmptyDesc')} />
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

function RecommendationsSection() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useRecommendations('PENDING');
  const apply = useApplyRecommendation();

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.portfolio.recommendationsTitle')}</h2>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.analytics.portfolio.recommendationsEmpty')} description={t('admin.analytics.portfolio.recommendationsEmptyDesc')} />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-3">
          {data.map((rec) => (
            <div key={rec.id} style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div className="min-w-0">
                <p className="font-medium">{rec.description}</p>
                {rec.expected_impact && (
                  <p className="text-sm text-muted-foreground">
                    {t('admin.analytics.portfolio.expectedImpact')}{' '}
                    {typeof rec.expected_impact === 'string' ? rec.expected_impact : JSON.stringify(rec.expected_impact)}
                  </p>
                )}
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{rec.action_type.replace(/_/g, ' ')}</p>
              </div>
              <Button size="sm" disabled={apply.isPending} onClick={() => apply.mutate(rec.id)}>
                {t('admin.analytics.portfolio.apply')}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ForecastsSection() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useForecasts();

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.portfolio.forecastsTitle')}</h2>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.analytics.portfolio.forecastsEmpty')} description={t('admin.analytics.portfolio.forecastsEmptyDesc')} />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((f) => (
            <div key={f.id} style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16 }}>
              <div className="flex items-center gap-2" style={{ color: '#8FA0B0' }}>
                <TrendingUp className="h-4 w-4" />
                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{f.metric.replace(/_/g, ' ')}</span>
              </div>
              <p className="mt-1 text-xl font-semibold">{Number(f.projected_value)?.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">
                {t('admin.analytics.portfolio.projectedFor', {
                  period: f.period,
                  method: f.projection_method.replace(/_/g, ' '),
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PortfolioAnalyticsPage() {
  const { t } = useI18n();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.analytics.portfolio.title')}
        description={t('admin.analytics.portfolio.description')}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/analytics/capacity">{t('admin.analytics.portfolio.acquisitionCapacityLink')}</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/properties">{t('admin.analytics.portfolio.viewProperties')}</Link>
            </Button>
          </div>
        }
      />

      <PortfolioMetrics />
      <InsightsSection />
      <RecommendationsSection />
      <ForecastsSection />
    </div>
  );
}
