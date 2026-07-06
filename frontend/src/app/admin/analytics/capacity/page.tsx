'use client';

import Link from 'next/link';
import { Landmark, TrendingUp, TrendingDown, Building2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { MetricCard } from '@/components/finance/metric-card';
import { useCapacity } from '@/features/finance/hooks';
import { useI18n } from '@/lib/i18n';
import { AssumptionsForm } from './assumptions-form';

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export default function CapacityPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useCapacity();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.analytics.capacity.title')}
        description={t('admin.analytics.capacity.description')}
      />

      <AssumptionsForm />

      {isLoading && <ListSkeleton rows={3} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !isError && data && data.portfolio.total_properties === 0 && (
        <EmptyState title={t('admin.analytics.capacity.noProperties')} description={t('admin.analytics.capacity.noPropertiesDesc')} />
      )}

      {!isLoading && !isError && data && data.portfolio.total_properties > 0 && (
        <>
          <div>
            <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.capacity.refiTitle')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                title={t('admin.analytics.capacity.equityExtraction')}
                value={data.refinance.available_equity_extraction}
                cause={`Calculado en ${data.portfolio.total_properties} propiedades con LTV máx. ${formatPercent(data.assumptions.max_ltv)} y DSCR mín. ${data.assumptions.min_dscr.toFixed(2)}x, neto de deuda existente de ${formatMoney(data.portfolio.total_existing_debt)}.`}
              />
              <MetricCard
                title={t('admin.analytics.capacity.maxRefiAmount')}
                value={data.refinance.max_total_refinance_amount}
                cause="El saldo combinado máximo que el portafolio podría soportar bajo los límites actuales de LTV y DSCR."
              />
              <MetricCard
                title={t('admin.analytics.capacity.addedDebtService')}
                value={data.refinance.added_annual_debt_service}
                recommendation={
                  data.refinance.available_equity_extraction > 0
                    ? `Extraer ${formatMoney(data.refinance.available_equity_extraction)} agregaría aprox. ${formatMoney(data.refinance.added_annual_debt_service)}/año en servicio de deuda al ${formatPercent(data.assumptions.interest_rate)} en ${data.assumptions.loan_term_months} meses.`
                    : 'Sin disponibilidad de refinanciamiento con los supuestos actuales — las propiedades ya están cerca de sus límites de LTV/DSCR.'
                }
              />
            </div>

            {data.refinance.per_property.length > 0 && (
              <div className="mt-4 space-y-2">
                {data.refinance.per_property.map((p) => (
                  <div key={p.property_id} style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <Link href={`/admin/properties/${p.property_id}/finance`} className="font-medium hover:underline">
                          {p.property_name}
                        </Link>
                      </div>
                      <div className="flex flex-wrap gap-4 text-muted-foreground">
                        <span>{t('admin.analytics.capacity.marketValue')} {formatMoney(p.market_value)}</span>
                        <span>{t('admin.analytics.capacity.existingDebt')} {formatMoney(p.existing_debt)}</span>
                        <span>{t('admin.analytics.capacity.maxLoan')} ({p.binding_constraint}): {formatMoney(p.max_loan_amount)}</span>
                        <span className={p.refinance_proceeds > 0 ? 'font-medium text-success' : ''}>
                          {t('admin.analytics.capacity.refiAvailable')} {formatMoney(p.refinance_proceeds)}
                        </span>
                      </div>
                    </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.capacity.acquisitionTitle')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                title={t('admin.analytics.capacity.acquisitionBudget')}
                value={data.acquisition.acquisition_budget}
                cause={`${formatMoney(data.refinance.available_equity_extraction)} de refinanciamiento + ${formatMoney(data.acquisition.liquidity_contribution)} de flujo de caja retenido (después de una reserva operativa de ${data.assumptions.cash_flow_reserve_months} meses).`}
              />
              <MetricCard
                title={t('admin.analytics.capacity.maxPurchasePrice')}
                value={data.acquisition.max_purchase_price}
                cause={`Asume que el presupuesto completo se usa como enganche con un LTV efectivo de ${formatPercent(data.acquisition.effective_ltv)} (el menor entre tu LTV máx. y el LTV implícito por DSCR de ${formatPercent(data.acquisition.ltv_cap_by_dscr)}, dado un cap rate promedio del portafolio de ${formatPercent(data.portfolio.avg_cap_rate)}).`}
              />
              <MetricCard
                title={t('admin.analytics.capacity.acquirableProperties')}
                value={data.acquisition.estimated_acquirable_properties}
                format="number"
                cause={`Basado en un valor promedio de propiedad de ${formatMoney(data.acquisition.avg_property_value)} y un enganche de ${formatMoney(data.acquisition.down_payment_per_property)} por adquisición al ${formatPercent(data.acquisition.effective_ltv)} LTV.`}
                recommendation={
                  data.acquisition.estimated_acquirable_properties > 0
                    ? `Con los supuestos actuales, el portafolio podría soportar ${data.acquisition.estimated_acquirable_properties} adquisición${data.acquisition.estimated_acquirable_properties === 1 ? '' : 'es'} adicional${data.acquisition.estimated_acquirable_properties === 1 ? '' : 'es'} de tamaño promedio sin exceder los límites de LTV o DSCR.`
                    : 'Aumenta el patrimonio disponible (refinanciamiento), reduce el requerimiento de enganche o aumenta el flujo de caja del portafolio antes de perseguir nuevas adquisiciones.'
                }
              />
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold">{t('admin.analytics.capacity.cashFlowImpactTitle')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard title={t('admin.analytics.capacity.currentMonthlyCF')} value={data.portfolio_impact.current_monthly_cash_flow} />
              <MetricCard
                title={t('admin.analytics.capacity.projectedMonthlyCF')}
                value={data.portfolio_impact.projected_monthly_cash_flow}
                recommendation={
                  data.portfolio_impact.net_annual_cash_flow_change >= 0
                    ? `Ejecutar este plan agregaría ${formatMoney(data.portfolio_impact.net_annual_cash_flow_change)}/año en flujo de caja neto (NOI nuevo de ${formatMoney(data.portfolio_impact.acquisition_noi_annual)}/año menos servicio de deuda adicional de ${formatMoney(data.portfolio_impact.acquisition_debt_service_annual + data.portfolio_impact.refinance_debt_service_annual)}/año).`
                    : `Este plan reduciría el flujo de caja anual en ${formatMoney(Math.abs(data.portfolio_impact.net_annual_cash_flow_change))} — el servicio de deuda adicional supera el NOI generado por las nuevas adquisiciones al cap rate promedio actual.`
                }
              />
              <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 16px rgba(0,0,0,.06)', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    {data.portfolio_impact.net_annual_cash_flow_change >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-success" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-destructive" />
                    )}
                    <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t('admin.analytics.capacity.netAnnualChange')}</span>
                  </div>
                  <p className={`text-2xl font-semibold ${data.portfolio_impact.net_annual_cash_flow_change >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatMoney(data.portfolio_impact.net_annual_cash_flow_change)}
                  </p>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <Landmark className="h-3.5 w-3.5" />
                      {t('admin.analytics.capacity.acquisitionNOI')} {formatMoney(data.portfolio_impact.acquisition_noi_annual)}/yr
                    </p>
                    <p>{t('admin.analytics.capacity.acquisitionDebt')} {formatMoney(data.portfolio_impact.acquisition_debt_service_annual)}/yr</p>
                    <p>{t('admin.analytics.capacity.refinanceDebt')} {formatMoney(data.portfolio_impact.refinance_debt_service_annual)}/yr</p>
                  </div>
                </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
