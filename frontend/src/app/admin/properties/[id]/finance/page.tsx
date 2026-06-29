'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Landmark, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { DetailSkeleton, ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { MetricCard } from '@/components/finance/metric-card';
import { InsightCard } from '@/components/finance/insight-card';
import { formatMoney, formatDate } from '@/lib/utils';
import { useProperty, useRooms } from '@/features/properties/hooks';
import {
  usePropertyReport,
  useValuations,
  useSaleScenarios,
  useFinancing,
  useAcquisitions,
  useInsights,
  useForecasts,
  useSetInsightStatus,
} from '@/features/finance/hooks';
import { RoomProfitabilityRow } from './room-profitability';
import { CreateValuationDialog } from './create-valuation-dialog';
import { CreateSaleScenarioDialog } from './create-sale-scenario-dialog';
import { useI18n } from '@/lib/i18n';

function num(value: string | number | null | undefined) {
  if (value == null) return null;
  return typeof value === 'string' ? Number(value) : value;
}

function series<T>(items: T[] | undefined, key: keyof T) {
  return (items ?? []).map((s) => num(s[key] as string | number) ?? 0);
}

function ProfitabilitySection({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = usePropertyReport(propertyId);
  const { data: forecasts } = useForecasts(propertyId);

  if (isLoading) return <ListSkeleton rows={3} />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={t('admin.properties.finance.noFinancialData')}
        description={t('admin.properties.finance.noFinancialDataDesc')}
      />
    );
  }

  const sorted = [...data].sort((a, b) => a.period.localeCompare(b.period));
  const latest = sorted[sorted.length - 1];

  const forecastFor = (metric: string) => {
    const f = forecasts?.find((fc) => fc.metric === metric);
    return f ? `${formatMoney(num(f.projected_value) ?? 0)} ${t('admin.properties.finance.projectedFor')} ${f.period}` : null;
  };

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {t('admin.properties.finance.period')} {latest.period} · {t('admin.properties.finance.calculated')} {formatDate(latest.computed_at)}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard title={t('admin.properties.finance.grossIncome')} value={num(latest.gross_income)} history={series(sorted, 'gross_income')} />
        <MetricCard title={t('admin.properties.finance.operatingExpenses')} value={num(latest.operating_expenses)} history={series(sorted, 'operating_expenses')} />
        <MetricCard title={t('admin.properties.finance.noi')} value={num(latest.noi)} history={series(sorted, 'noi')} forecast={forecastFor('noi')} />
        <MetricCard title={t('admin.properties.finance.ebitda')} value={num(latest.ebitda)} history={series(sorted, 'ebitda')} forecast={forecastFor('ebitda')} />
        <MetricCard title={t('admin.properties.finance.cashFlow')} value={num(latest.cash_flow)} history={series(sorted, 'cash_flow')} forecast={forecastFor('cash_flow')} />
        <MetricCard title={t('admin.properties.finance.cumulativeCashFlow')} value={num(latest.cumulative_cash_flow)} history={series(sorted, 'cumulative_cash_flow')} />
        <MetricCard title={t('admin.properties.finance.roi')} value={num(latest.roi)} format="percent" history={series(sorted, 'roi')} forecast={forecastFor('roi')} />
        <MetricCard title={t('admin.properties.finance.cashOnCash')} value={num(latest.cash_on_cash_return)} format="percent" history={series(sorted, 'cash_on_cash_return')} />
        <MetricCard title={t('admin.properties.finance.capRate')} value={num(latest.cap_rate)} format="percent" history={series(sorted, 'cap_rate')} />
        <MetricCard title={t('admin.properties.finance.equityValue')} value={num(latest.equity_value)} history={series(sorted, 'equity_value')} forecast={forecastFor('equity_value')} />
        <MetricCard title={t('admin.properties.finance.marketValue')} value={num(latest.market_value)} history={series(sorted, 'market_value')} forecast={forecastFor('market_value')} />
        <MetricCard title={t('admin.properties.finance.unrealizedGainLoss')} value={num(latest.unrealized_gain_loss)} history={series(sorted, 'unrealized_gain_loss')} />
        <MetricCard title={t('admin.properties.finance.debtService')} value={num(latest.debt_service)} history={series(sorted, 'debt_service')} />
      </div>
    </div>
  );
}

function RoomProfitabilitySection({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useRooms(propertyId);

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.properties.finance.roomProfitability')}</h2>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.properties.finance.noRoomData')} description={t('admin.properties.finance.noRoomDataDesc')} />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((room) => (
            <RoomProfitabilityRow key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}

function AcquisitionAndFinancingSection({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const { data: acquisitions, isLoading: acqLoading } = useAcquisitions();
  const { data: financing, isLoading: finLoading, isError, error, refetch } = useFinancing(propertyId);

  const acquisition = acquisitions?.find((a) => a.property_id === propertyId);

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.properties.finance.acquisitionCapacity')}</h2>
      {(acqLoading || finLoading) && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!acqLoading && !finLoading && !isError && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Landmark className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wide">{t('admin.properties.finance.acquisitionLabel')}</span>
              </div>
              {acquisition ? (
                <>
                  <p className="text-sm">{t('admin.properties.finance.acquired')} {formatDate(acquisition.acquisition_date)}</p>
                  <p className="text-sm text-muted-foreground">{t('admin.properties.finance.purchasePrice')}: {formatMoney(num(acquisition.acquisition_price) ?? 0)}</p>
                  <p className="text-sm text-muted-foreground">{t('admin.properties.finance.closingCosts')}: {formatMoney(num(acquisition.closing_costs) ?? 0)}</p>
                  <p className="text-sm text-muted-foreground">{t('admin.properties.finance.renovation')}: {formatMoney(num(acquisition.initial_renovation_cost) ?? 0)}</p>
                  <p className="font-semibold">{t('admin.properties.finance.totalInvested')}: {formatMoney(num(acquisition.total_initial_investment) ?? 0)}</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t('admin.properties.finance.noAcquisition')}</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wide">{t('admin.properties.finance.financing')}</span>
              </div>
              {financing && financing.length > 0 ? (
                financing.map((f) => (
                  <div key={f.id} className="text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">
                      {f.type.replace(/_/g, ' ')} · {formatMoney(num(f.principal_amount) ?? 0)}
                    </p>
                    <p>
                      {(num(f.interest_rate) ?? 0) * 100}% · {f.term_months} {t('admin.properties.finance.months')} · {formatMoney(num(f.monthly_payment) ?? 0)}/{t('admin.properties.finance.month')}
                    </p>
                    <p>{t('common.status')}: {f.status} · {t('admin.properties.finance.started')} {formatDate(f.start_date)}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">{t('admin.properties.finance.noActiveFinancing')}</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function ValuationSection({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useValuations(propertyId);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('admin.properties.finance.propertyValuation')}</h2>
        <CreateValuationDialog propertyId={propertyId} />
      </div>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.valuations.empty')} description={t('admin.investment.valuations.emptyDesc')} />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {[...data]
            .sort((a, b) => b.valuation_date.localeCompare(a.valuation_date))
            .map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
                <span className="font-semibold">{formatMoney(num(v.value) ?? 0)}</span>
                <span className="text-muted-foreground">
                  {v.source} · {formatDate(v.valuation_date)}
                  {v.notes ? ` · ${v.notes}` : ''}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

function SaleScenariosSection({ propertyId, defaultPrice }: { propertyId: string; defaultPrice?: number }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useSaleScenarios(propertyId);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('admin.properties.finance.saleScenarios')}</h2>
        <CreateSaleScenarioDialog propertyId={propertyId} defaultPrice={defaultPrice} />
      </div>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title={t('admin.investment.saleScenarios.empty')} description={t('admin.investment.saleScenarios.emptyDesc')} />
      )}
      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...data]
            .sort((a, b) => b.scenario_date.localeCompare(a.scenario_date))
            .map((s) => {
              const gain = num(s.realized_gain_loss) ?? 0;
              return (
                <Card key={s.id}>
                  <CardContent className="space-y-1 p-4">
                    <p className="text-xs text-muted-foreground">{formatDate(s.scenario_date)}</p>
                    <p className="font-semibold">{t('admin.properties.finance.salePrice')}: {formatMoney(num(s.hypothetical_sale_price) ?? 0)}</p>
                    <p className="text-sm text-muted-foreground">{t('admin.properties.finance.netProfit')}: {formatMoney(num(s.net_proceeds) ?? 0)}</p>
                    <p className={`text-sm font-medium ${gain >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {gain >= 0 ? t('admin.properties.finance.gainLabel') : t('admin.properties.finance.lossLabel')}: {formatMoney(Math.abs(gain))}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
        </div>
      )}
    </div>
  );
}

function PropertyInsightsSection({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useInsights('OPEN');
  const setStatus = useSetInsightStatus();

  const propertyInsights = data?.filter((i) => i.scope_id === propertyId);

  if (isLoading) return <ListSkeleton rows={2} />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!propertyInsights || propertyInsights.length === 0) return null;

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">{t('admin.properties.finance.propertyAnalysis')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {propertyInsights.map((insight) => (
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
    </div>
  );
}

export default function PropertyFinancePage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const { data: property, isLoading, isError, error, refetch } = useProperty(params.id);
  const { data: report } = usePropertyReport(params.id);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !property) return <ErrorState error={error} onRetry={() => refetch()} />;

  const latest = report && report.length > 0 ? [...report].sort((a, b) => a.period.localeCompare(b.period)).at(-1) : undefined;
  const latestMarketValue = latest ? num(latest.market_value) ?? undefined : undefined;

  return (
    <div className="space-y-8">
      <Link
        href={`/admin/properties/${params.id}`}
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('admin.properties.finance.backToProperty')}
      </Link>

      <PageHeader
        title={`${property.name} — ${t('admin.properties.finance.pageFinance')}`}
        description={t('admin.properties.finance.pageDesc')}
      />

      <ProfitabilitySection propertyId={params.id} />
      <RoomProfitabilitySection propertyId={params.id} />
      <PropertyInsightsSection propertyId={params.id} />
      <AcquisitionAndFinancingSection propertyId={params.id} />
      <ValuationSection propertyId={params.id} />
      <SaleScenariosSection propertyId={params.id} defaultPrice={latestMarketValue} />
    </div>
  );
}
