'use client';

import { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip,
  Legend, ResponsiveContainer, Cell,
} from 'recharts';
import { Download, TrendingUp, TrendingDown, DollarSign, Percent, Building2, ChevronDown, BedDouble } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { useFinancialOverview, usePropertyRoomsBreakdown } from '@/features/finance/hooks';
import { useProperties } from '@/features/properties/hooks';
import type { MonthlyPropertyRow, MonthlyRoomRow } from '@/types/finance';
import { useI18n } from '@/lib/i18n';

// ── constants ─────────────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 4 }, (_, i) => CURRENT_YEAR - i);

const PROPERTY_COLORS = [
  '#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE',
  '#5AC8FA', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
];

// ── helpers ───────────────────────────────────────────────────────────────────

type TFn = (key: string, params?: Record<string, string | number>) => string;

function fmt(n: number) {
  return new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function monthLabel(iso: string, t: TFn) {
  const m = iso.slice(5, 7);
  return t(`admin.finance.resumen.month${m}`);
}

function downloadCSV(rows: MonthlyPropertyRow[], roomRows: MonthlyRoomRow[], year: number, t: TFn) {
  const lines: string[] = [t('admin.finance.resumen.csvTitle', { year }), ''];

  lines.push(t('admin.finance.resumen.csvHeaderProps'));
  rows.forEach(r => {
    lines.push([
      monthLabel(r.month, t), r.property_name,
      r.gross_income, r.operating_expenses, r.noi, r.pending_income, r.vacancy_loss,
    ].join(','));
  });

  if (roomRows.length) {
    lines.push('', t('admin.finance.resumen.csvHeaderRooms'));
    roomRows.forEach(r => {
      lines.push([monthLabel(r.month, t), r.room_name, r.expected_rent, r.income_collected, r.vacancy_loss].join(','));
    });
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financial-summary-${year}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── KPI card ──────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, positive, icon,
}: { label: string; value: string; sub?: string; positive?: boolean; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-white p-5 flex flex-col gap-3 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
      {sub !== undefined && (
        <p className={`text-xs font-medium flex items-center gap-1 ${positive ? 'text-emerald-600' : 'text-red-500'}`}>
          {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {sub}
        </p>
      )}
    </div>
  );
}

// ── Monthly chart data ────────────────────────────────────────────────────────

function buildMonthlyAgg(rows: MonthlyPropertyRow[], propertyId: string | null, t: TFn) {
  const filtered = propertyId ? rows.filter(r => r.property_id === propertyId) : rows;
  const byMonth: Record<string, { month: string; ingresos: number; gastos: number; utilidad: number; vacancia: number }> = {};

  filtered.forEach(r => {
    const key = r.month;
    if (!byMonth[key]) byMonth[key] = { month: monthLabel(r.month, t), ingresos: 0, gastos: 0, utilidad: 0, vacancia: 0 };
    byMonth[key].ingresos  += Number(r.gross_income);
    byMonth[key].gastos    += Number(r.operating_expenses);
    byMonth[key].utilidad  += Number(r.noi);
    byMonth[key].vacancia  += Number(r.vacancy_loss);
  });

  return Object.values(byMonth);
}

function buildPropertyAgg(rows: MonthlyPropertyRow[]) {
  const byProp: Record<string, { name: string; ingresos: number; gastos: number; utilidad: number }> = {};
  rows.forEach(r => {
    if (!byProp[r.property_id]) byProp[r.property_id] = { name: r.property_name, ingresos: 0, gastos: 0, utilidad: 0 };
    byProp[r.property_id].ingresos += Number(r.gross_income);
    byProp[r.property_id].gastos += Number(r.operating_expenses);
    byProp[r.property_id].utilidad += Number(r.noi);
  });
  return Object.values(byProp);
}

// ── Room matrix ───────────────────────────────────────────────────────────────

function RoomMatrix({ rows }: { rows: MonthlyRoomRow[] }) {
  const { t } = useI18n();
  const rooms = useMemo(() => [...new Set(rows.map(r => r.room_name))].sort(), [rows]);
  const months = useMemo(() => [...new Set(rows.map(r => r.month))].sort(), [rows]);

  const cellIncome = useMemo(() => {
    const m: Record<string, Record<string, number>> = {};
    rows.forEach(r => {
      if (!m[r.room_name]) m[r.room_name] = {};
      m[r.room_name][r.month] = Number(r.income_collected);
    });
    return m;
  }, [rows]);

  const cellVacancy = useMemo(() => {
    const m: Record<string, Record<string, number>> = {};
    rows.forEach(r => {
      if (!m[r.room_name]) m[r.room_name] = {};
      m[r.room_name][r.month] = Number(r.vacancy_loss);
    });
    return m;
  }, [rows]);

  const roomIncomeTotal   = (room: string) => months.reduce((s, mo) => s + (cellIncome[room]?.[mo]   ?? 0), 0);
  const roomVacancyTotal  = (room: string) => months.reduce((s, mo) => s + (cellVacancy[room]?.[mo]  ?? 0), 0);
  const monthIncomeTotal  = (mo: string)   => rooms.reduce((s, room) => s + (cellIncome[room]?.[mo]  ?? 0), 0);
  const monthVacancyTotal = (mo: string)   => rooms.reduce((s, room) => s + (cellVacancy[room]?.[mo] ?? 0), 0);
  const grandIncome   = rooms.reduce((s, r) => s + roomIncomeTotal(r),  0);
  const grandVacancy  = rooms.reduce((s, r) => s + roomVacancyTotal(r), 0);

  if (!rooms.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground text-sm">
        {t('admin.finance.resumen.noRoomData')}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b">
            <th className="text-left py-2 pr-4 font-semibold text-muted-foreground whitespace-nowrap min-w-[140px]">
              {t('admin.finance.resumen.colRoom')}
            </th>
            {months.map(mo => (
              <th key={mo} className="text-right py-2 px-2 font-semibold text-muted-foreground whitespace-nowrap">
                {monthLabel(mo, t)}
              </th>
            ))}
            <th className="text-right py-2 pl-4 font-bold text-foreground whitespace-nowrap border-l">
              {t('admin.finance.resumen.colCollected')}
            </th>
            <th className="text-right py-2 pl-3 font-bold text-orange-500 whitespace-nowrap">
              {t('admin.finance.resumen.colVacancy')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((room, i) => {
            const incTotal = roomIncomeTotal(room);
            const vacTotal = roomVacancyTotal(room);
            const pct = grandIncome > 0 ? (incTotal / grandIncome) * 100 : 0;
            return (
              <tr key={room} className={`border-b last:border-b-0 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                <td className="py-2.5 pr-4 font-medium text-foreground whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full shrink-0" style={{ background: PROPERTY_COLORS[i % PROPERTY_COLORS.length] }} />
                    {room}
                  </div>
                  <div className="h-1 mt-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: PROPERTY_COLORS[i % PROPERTY_COLORS.length] }} />
                  </div>
                </td>
                {months.map(mo => {
                  const inc = cellIncome[room]?.[mo]   ?? 0;
                  const vac = cellVacancy[room]?.[mo]  ?? 0;
                  const isVacant = vac > 0;
                  return (
                    <td key={mo} className="text-right py-2.5 px-2 tabular-nums whitespace-nowrap">
                      {isVacant ? (
                        <span className="inline-flex flex-col items-end gap-0.5">
                          <span className="text-orange-500 font-medium text-xs">{t('admin.finance.resumen.vacant')}</span>
                          <span className="text-orange-400 text-xs">-{fmt(vac)}</span>
                        </span>
                      ) : inc > 0 ? (
                        <span className="text-emerald-600 font-medium">{fmt(inc)}</span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="text-right py-2.5 pl-4 font-bold tabular-nums whitespace-nowrap border-l text-foreground">
                  {fmt(incTotal)}
                  <span className="ml-1 text-xs text-muted-foreground font-normal">({pct.toFixed(0)}%)</span>
                </td>
                <td className={`text-right py-2.5 pl-3 font-semibold tabular-nums whitespace-nowrap ${vacTotal > 0 ? 'text-orange-500' : 'text-muted-foreground/40'}`}>
                  {vacTotal > 0 ? `-${fmt(vacTotal)}` : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 bg-muted/30">
            <td className="py-2.5 pr-4 font-bold text-foreground">Total</td>
            {months.map(mo => (
              <td key={mo} className="text-right py-2.5 px-2 font-bold tabular-nums whitespace-nowrap text-foreground">
                {monthVacancyTotal(mo) > 0 ? (
                  <span className="flex flex-col items-end gap-0.5">
                    <span>{fmt(monthIncomeTotal(mo))}</span>
                    <span className="text-orange-500 text-xs font-medium">-{fmt(monthVacancyTotal(mo))}</span>
                  </span>
                ) : (
                  fmt(monthIncomeTotal(mo))
                )}
              </td>
            ))}
            <td className="text-right py-2.5 pl-4 font-bold tabular-nums whitespace-nowrap border-l text-foreground">
              {fmt(grandIncome)}
            </td>
            <td className={`text-right py-2.5 pl-3 font-bold tabular-nums whitespace-nowrap ${grandVacancy > 0 ? 'text-orange-500' : 'text-muted-foreground/40'}`}>
              {grandVacancy > 0 ? `-${fmt(grandVacancy)}` : '—'}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ── Custom tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-white shadow-lg p-3 text-sm min-w-[180px]">
      <p className="font-semibold text-foreground mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full" style={{ background: p.fill ?? p.color }} />
            <span className="text-muted-foreground">{p.name}</span>
          </div>
          <span className="font-medium text-foreground tabular-nums">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ResumenFinancieroPage() {
  const { t } = useI18n();
  const [year, setYear] = useState(CURRENT_YEAR);
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);

  const { data: overview = [], isLoading: loadingOverview } = useFinancialOverview(year);
  const { data: roomRows = [], isLoading: loadingRooms } = usePropertyRoomsBreakdown(selectedProperty, year);
  const { data: propertiesData } = useProperties();
  const properties = propertiesData ?? [];

  const kpis = useMemo(() => {
    const filtered = selectedProperty ? overview.filter(r => r.property_id === selectedProperty) : overview;
    const totalIngresos = filtered.reduce((s, r) => s + Number(r.gross_income), 0);
    const totalGastos = filtered.reduce((s, r) => s + Number(r.operating_expenses), 0);
    const totalUtilidad = totalIngresos - totalGastos;
    const totalPendiente = filtered.reduce((s, r) => s + Number(r.pending_income), 0);
    const totalVacancia = filtered.reduce((s, r) => s + Number(r.vacancy_loss), 0);
    const tasaCobro = (totalIngresos + totalPendiente) > 0
      ? (totalIngresos / (totalIngresos + totalPendiente)) * 100
      : 0;
    return { totalIngresos, totalGastos, totalUtilidad, tasaCobro, totalPendiente, totalVacancia };
  }, [overview, selectedProperty]);

  const monthlyData = useMemo(() => buildMonthlyAgg(overview, selectedProperty, t), [overview, selectedProperty, t]);
  const propertyData = useMemo(() => buildPropertyAgg(overview), [overview]);
  const multiProperty = properties.length > 1;

  const isLoading = loadingOverview || (!!selectedProperty && loadingRooms);

  const selectedPropertyName = selectedProperty
    ? (properties.find(p => p.id === selectedProperty)?.name ?? t('common.property'))
    : null;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title={t('admin.finance.resumen.title')}
          description={t('admin.finance.resumen.description')}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={year}
              onChange={e => setYear(Number(e.target.value))}
              className="appearance-none h-9 rounded-lg border bg-white pl-3 pr-8 text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>

          {multiProperty && (
            <div className="relative">
              <select
                value={selectedProperty ?? ''}
                onChange={e => setSelectedProperty(e.target.value || null)}
                className="appearance-none h-9 rounded-lg border bg-white pl-3 pr-8 text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">{t('admin.finance.resumen.allProperties')}</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          )}

          <button
            onClick={() => downloadCSV(overview, roomRows, year, t)}
            className="flex items-center gap-2 h-9 rounded-lg border bg-white px-3 text-sm font-medium shadow-sm hover:bg-muted/40 transition-colors"
          >
            <Download className="h-4 w-4" />
            {t('admin.finance.resumen.exportCsv')}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[0,1,2,3].map(i => (
            <div key={i} className="h-28 rounded-xl border bg-muted/40 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* ── KPI cards ── */}
          <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
            <KpiCard label={t('admin.finance.resumen.kpiIncome')} value={fmt(kpis.totalIngresos)} icon={<DollarSign className="h-4 w-4" />} />
            <KpiCard label={t('admin.finance.resumen.kpiExpenses')} value={fmt(kpis.totalGastos)} icon={<TrendingDown className="h-4 w-4" />} />
            <KpiCard
              label={t('admin.finance.resumen.kpiNoi')}
              value={fmt(kpis.totalUtilidad)}
              sub={kpis.totalUtilidad >= 0 ? t('admin.finance.resumen.profitableOp') : t('admin.finance.resumen.operatingLoss')}
              positive={kpis.totalUtilidad >= 0}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KpiCard
              label={t('admin.finance.resumen.kpiCollectionRate')}
              value={`${kpis.tasaCobro.toFixed(1)}%`}
              sub={t('admin.finance.resumen.pendingAmount', { amount: fmt(kpis.totalPendiente) })}
              positive={kpis.tasaCobro >= 90}
              icon={<Percent className="h-4 w-4" />}
            />
            <KpiCard
              label={t('admin.finance.resumen.kpiVacancyLoss')}
              value={fmt(kpis.totalVacancia)}
              sub={kpis.totalVacancia > 0 ? t('admin.finance.resumen.unearned') : t('admin.finance.resumen.noVacancies')}
              positive={kpis.totalVacancia === 0}
              icon={<BedDouble className="h-4 w-4" />}
            />
          </div>

          {/* ── Monthly P&L chart ── */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-foreground mb-1">
              {t('admin.finance.resumen.chartIncomeExpenses', { year })}
              {selectedPropertyName
                ? ` · ${selectedPropertyName}`
                : multiProperty ? ` · ${t('admin.finance.resumen.allProperties')}` : ''}
            </p>
            <p className="text-xs text-muted-foreground mb-4">{t('admin.finance.resumen.chartMonthByMonth')}</p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData} barCategoryGap="30%" barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={52} />
                <RechartTooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                <Bar dataKey="ingresos" name={t('admin.finance.resumen.chartIncome')}   fill="#34C759" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos"   name={t('admin.finance.resumen.chartExpenses')} fill="#FF3B30" radius={[4, 4, 0, 0]} />
                <Bar dataKey="utilidad" name={t('admin.finance.resumen.chartProfit')}   fill="#007AFF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="vacancia" name={t('admin.finance.resumen.chartVacancy')}  fill="#FF9500" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* ── Per-property breakdown ── */}
          {multiProperty && !selectedProperty && (
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-foreground mb-1">
                {t('admin.finance.resumen.propertyPerformance', { year })}
              </p>
              <p className="text-xs text-muted-foreground mb-4">{t('admin.finance.resumen.annualCumulative')}</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={propertyData} layout="vertical" barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={120} />
                  <RechartTooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="ingresos" name={t('admin.finance.resumen.chartIncome')} radius={[0, 4, 4, 0]}>
                    {propertyData.map((_, i) => (
                      <Cell key={i} fill={PROPERTY_COLORS[i % PROPERTY_COLORS.length]} />
                    ))}
                  </Bar>
                  <Bar dataKey="gastos" name={t('admin.finance.resumen.chartExpenses')} fill="#FF3B30" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-4 border-t pt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left font-semibold pb-2">{t('admin.finance.resumen.colProperty')}</th>
                      <th className="text-right font-semibold pb-2">{t('admin.finance.resumen.colIncome')}</th>
                      <th className="text-right font-semibold pb-2">{t('admin.finance.resumen.colExpenses')}</th>
                      <th className="text-right font-semibold pb-2">{t('admin.finance.resumen.colProfit')}</th>
                      <th className="text-right font-semibold pb-2">{t('admin.finance.resumen.colPercent')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {propertyData.map((p, i) => {
                      const totalI = propertyData.reduce((s, x) => s + x.ingresos, 0);
                      const pct = totalI > 0 ? (p.ingresos / totalI) * 100 : 0;
                      return (
                        <tr key={p.name} className="border-t">
                          <td className="py-2 flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: PROPERTY_COLORS[i % PROPERTY_COLORS.length] }} />
                            <button
                              className="font-medium text-primary hover:underline text-left"
                              onClick={() => setSelectedProperty(properties.find(x => x.name === p.name)?.id ?? null)}
                            >
                              {p.name}
                            </button>
                          </td>
                          <td className="text-right tabular-nums py-2">{fmt(p.ingresos)}</td>
                          <td className="text-right tabular-nums py-2 text-red-600">{fmt(p.gastos)}</td>
                          <td className={`text-right tabular-nums py-2 font-semibold ${p.utilidad >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {fmt(p.utilidad)}
                          </td>
                          <td className="text-right tabular-nums py-2">
                            <div className="flex items-center justify-end gap-2">
                              <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: PROPERTY_COLORS[i % PROPERTY_COLORS.length] }} />
                              </div>
                              <span className="text-muted-foreground w-10 text-right">{pct.toFixed(0)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Room breakdown ── */}
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t('admin.finance.resumen.roomIncome', { year })}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedPropertyName
                    ? t('admin.finance.resumen.roomCollectedDesc', { name: selectedPropertyName })
                    : t('admin.finance.resumen.roomSelectPrompt')}
                </p>
              </div>
              {!selectedProperty && properties.length > 0 && (
                <div className="relative">
                  <select
                    defaultValue=""
                    onChange={e => setSelectedProperty(e.target.value || null)}
                    className="appearance-none h-8 rounded-lg border bg-muted/40 pl-3 pr-7 text-xs font-medium focus:outline-none"
                  >
                    <option value="">{t('admin.finance.resumen.chooseProperty')}</option>
                    {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              )}
            </div>

            {selectedProperty ? (
              loadingRooms ? (
                <div className="h-32 animate-pulse bg-muted/40 rounded-lg mt-4" />
              ) : (
                <div className="mt-4">
                  <RoomMatrix rows={roomRows} />
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Building2 className="h-10 w-10 mb-3 opacity-30" />
                <p className="text-sm">{t('admin.finance.resumen.roomSelectPrompt')}</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
