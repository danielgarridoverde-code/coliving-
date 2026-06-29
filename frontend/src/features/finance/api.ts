import { apiClient } from '@/lib/api-client';
import type {
  FinancialMetricSnapshot,
  PortfolioSnapshot,
  Insight,
  Recommendation,
  Forecast,
  PropertyAcquisition,
  CapexEntry,
  Financing,
  DebtServiceEntry,
  PropertyValuation,
  SaleScenario,
  UnderwritingAssumptions,
  CapacityReport,
  UpdateUnderwritingAssumptionsInput,
  MonthlyPropertyRow,
  MonthlyRoomRow,
} from '@/types/finance';

export interface DateRangeFilters {
  from?: string;
  to?: string;
}

function toQuery(params: object) {
  const usp = new URLSearchParams();
  Object.entries(params as Record<string, string | undefined>).forEach(([key, value]) => {
    if (value) usp.set(key, value);
  });
  const qs = usp.toString();
  return qs ? `?${qs}` : '';
}

export interface CreateSaleScenarioInput {
  hypothetical_sale_price: number;
  selling_costs?: number;
  mortgage_payoff?: number;
  capital_gains_tax_estimate?: number;
  scenario_date?: string;
}

export interface CreateValuationInput {
  valuation_date: string;
  value: number;
  source: string;
  notes?: string;
}

export const CAPEX_CATEGORIES = ['STRUCTURAL', 'SYSTEMS', 'FURNITURE', 'APPLIANCES', 'OTHER'] as const;
export const FINANCING_TYPES = ['MORTGAGE', 'HELOC', 'PRIVATE', 'SELLER_FINANCING', 'REFI'] as const;
export const VALUATION_SOURCES = ['APPRAISAL', 'MARKET_ESTIMATE', 'AVM', 'MANUAL', 'SALE_OFFER'] as const;

export interface CreateAcquisitionInput {
  property_id: string;
  acquisition_date: string;
  acquisition_price: number;
  closing_costs?: number;
  initial_renovation_cost?: number;
}

export interface CreateCapexInput {
  property_id: string;
  room_id?: string;
  description: string;
  amount: number;
  entry_date: string;
  category: (typeof CAPEX_CATEGORIES)[number];
  depreciation_life_months?: number;
  financed_by?: string;
}

export interface CreateFinancingInput {
  property_id: string;
  type: (typeof FINANCING_TYPES)[number];
  principal_amount: number;
  interest_rate: number;
  term_months: number;
  start_date: string;
}

export const financeApi = {
  getPropertyReport: (propertyId: string, filters: DateRangeFilters = {}) =>
    apiClient.get<FinancialMetricSnapshot[]>(`/reports/properties/${propertyId}${toQuery(filters)}`),

  getRoomReport: (roomId: string, filters: DateRangeFilters = {}) =>
    apiClient.get<FinancialMetricSnapshot[]>(`/reports/rooms/${roomId}${toQuery(filters)}`),

  getPortfolioSnapshots: (filters: DateRangeFilters = {}) =>
    apiClient.get<PortfolioSnapshot[]>(`/portfolio/snapshots${toQuery(filters)}`),

  getPortfolioLatest: () => apiClient.get<PortfolioSnapshot | null>('/portfolio/latest'),

  getInsights: (status?: string) => apiClient.get<Insight[]>(`/insights${toQuery({ status })}`),

  setInsightStatus: (id: string, status: string) => apiClient.patch<Insight>(`/insights/${id}/status`, { status }),

  getRecommendations: (status?: string) => apiClient.get<Recommendation[]>(`/recommendations${toQuery({ status })}`),

  applyRecommendation: (id: string) => apiClient.post<{ recommendation_id: string; task_id: string }>(`/recommendations/${id}/apply`),

  getForecasts: (scopeId?: string, metric?: string) => apiClient.get<Forecast[]>(`/forecasts${toQuery({ scope_id: scopeId, metric })}`),

  getAcquisitions: () => apiClient.get<PropertyAcquisition[]>('/property-acquisitions'),

  createAcquisition: (input: CreateAcquisitionInput) => apiClient.post<PropertyAcquisition>('/property-acquisitions', input),

  getCapex: (propertyId?: string) => apiClient.get<CapexEntry[]>(`/capex${toQuery({ property_id: propertyId })}`),

  createCapex: (input: CreateCapexInput) => apiClient.post<CapexEntry>('/capex', input),

  getFinancing: (propertyId?: string) => apiClient.get<Financing[]>(`/financing${toQuery({ property_id: propertyId })}`),

  createFinancing: (input: CreateFinancingInput) => apiClient.post<Financing>('/financing', input),

  getDebtService: (financingId: string) => apiClient.get<DebtServiceEntry[]>(`/financing/${financingId}/debt-service`),

  getValuations: (propertyId: string) => apiClient.get<PropertyValuation[]>(`/properties/${propertyId}/valuations`),

  createValuation: (propertyId: string, input: CreateValuationInput) =>
    apiClient.post<PropertyValuation>('/valuations', { property_id: propertyId, ...input }),

  getSaleScenarios: (propertyId: string) => apiClient.get<SaleScenario[]>(`/properties/${propertyId}/sale-scenarios`),

  createSaleScenario: (propertyId: string, input: CreateSaleScenarioInput) =>
    apiClient.post<SaleScenario>('/sale-scenarios', { property_id: propertyId, ...input }),

  getUnderwritingAssumptions: () => apiClient.get<UnderwritingAssumptions>('/underwriting/assumptions'),

  updateUnderwritingAssumptions: (input: UpdateUnderwritingAssumptionsInput) =>
    apiClient.patch<UnderwritingAssumptions>('/underwriting/assumptions', input),

  getCapacity: () => apiClient.get<CapacityReport>('/underwriting/capacity'),

  getFinancialOverview: (year: number) =>
    apiClient.get<MonthlyPropertyRow[]>(`/reports/overview?year=${year}`),

  getPropertyRoomsBreakdown: (propertyId: string, year: number) =>
    apiClient.get<MonthlyRoomRow[]>(`/reports/rooms-breakdown?property_id=${propertyId}&year=${year}`),
};
