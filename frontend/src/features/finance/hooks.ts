import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  financeApi,
  type CreateAcquisitionInput,
  type CreateCapexInput,
  type CreateFinancingInput,
  type CreateSaleScenarioInput,
  type CreateValuationInput,
  type DateRangeFilters,
} from './api';
import type { UpdateUnderwritingAssumptionsInput } from '@/types/finance';

export const financeKeys = {
  propertyReport: (id: string, filters: DateRangeFilters = {}) => ['finance', 'property-report', id, filters] as const,
  roomReport: (id: string, filters: DateRangeFilters = {}) => ['finance', 'room-report', id, filters] as const,
  portfolioSnapshots: (filters: DateRangeFilters = {}) => ['finance', 'portfolio-snapshots', filters] as const,
  portfolioLatest: () => ['finance', 'portfolio-latest'] as const,
  insights: (status?: string) => ['finance', 'insights', status] as const,
  recommendations: (status?: string) => ['finance', 'recommendations', status] as const,
  forecasts: (scopeId?: string, metric?: string) => ['finance', 'forecasts', scopeId, metric] as const,
  acquisitions: () => ['finance', 'acquisitions'] as const,
  capex: (propertyId?: string) => ['finance', 'capex', propertyId] as const,
  financing: (propertyId?: string) => ['finance', 'financing', propertyId] as const,
  valuations: (propertyId: string) => ['finance', 'valuations', propertyId] as const,
  saleScenarios: (propertyId: string) => ['finance', 'sale-scenarios', propertyId] as const,
  debtService: (financingId: string) => ['finance', 'debt-service', financingId] as const,
  underwritingAssumptions: () => ['finance', 'underwriting-assumptions'] as const,
  capacity: () => ['finance', 'capacity'] as const,
  financialOverview: (year: number) => ['finance', 'overview', year] as const,
  roomsBreakdown: (propertyId: string, year: number) => ['finance', 'rooms-breakdown', propertyId, year] as const,
};

export function usePropertyReport(propertyId: string, filters: DateRangeFilters = {}) {
  return useQuery({
    queryKey: financeKeys.propertyReport(propertyId, filters),
    queryFn: () => financeApi.getPropertyReport(propertyId, filters),
    enabled: !!propertyId,
  });
}

export function useRoomReport(roomId: string, filters: DateRangeFilters = {}) {
  return useQuery({
    queryKey: financeKeys.roomReport(roomId, filters),
    queryFn: () => financeApi.getRoomReport(roomId, filters),
    enabled: !!roomId,
  });
}

export function usePortfolioSnapshots(filters: DateRangeFilters = {}) {
  return useQuery({ queryKey: financeKeys.portfolioSnapshots(filters), queryFn: () => financeApi.getPortfolioSnapshots(filters) });
}

export function usePortfolioLatest() {
  return useQuery({ queryKey: financeKeys.portfolioLatest(), queryFn: () => financeApi.getPortfolioLatest() });
}

export function useInsights(status?: string) {
  return useQuery({ queryKey: financeKeys.insights(status), queryFn: () => financeApi.getInsights(status) });
}

export function useSetInsightStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => financeApi.setInsightStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'insights'] }),
  });
}

export function useRecommendations(status?: string) {
  return useQuery({ queryKey: financeKeys.recommendations(status), queryFn: () => financeApi.getRecommendations(status) });
}

export function useApplyRecommendation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => financeApi.applyRecommendation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'recommendations'] }),
  });
}

export function useForecasts(scopeId?: string, metric?: string) {
  return useQuery({ queryKey: financeKeys.forecasts(scopeId, metric), queryFn: () => financeApi.getForecasts(scopeId, metric) });
}

export function useAcquisitions() {
  return useQuery({ queryKey: financeKeys.acquisitions(), queryFn: () => financeApi.getAcquisitions() });
}

export function useCreateAcquisition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAcquisitionInput) => financeApi.createAcquisition(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.acquisitions() }),
  });
}

export function useCapex(propertyId?: string) {
  return useQuery({ queryKey: financeKeys.capex(propertyId), queryFn: () => financeApi.getCapex(propertyId) });
}

export function useCreateCapex() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCapexInput) => financeApi.createCapex(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'capex'] }),
  });
}

export function useFinancing(propertyId?: string) {
  return useQuery({ queryKey: financeKeys.financing(propertyId), queryFn: () => financeApi.getFinancing(propertyId) });
}

export function useCreateFinancing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateFinancingInput) => financeApi.createFinancing(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'financing'] }),
  });
}

export function useDebtService(financingId: string) {
  return useQuery({
    queryKey: financeKeys.debtService(financingId),
    queryFn: () => financeApi.getDebtService(financingId),
    enabled: !!financingId,
  });
}

export function useValuations(propertyId: string) {
  return useQuery({ queryKey: financeKeys.valuations(propertyId), queryFn: () => financeApi.getValuations(propertyId), enabled: !!propertyId });
}

export function useCreateValuation(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateValuationInput) => financeApi.createValuation(propertyId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.valuations(propertyId) }),
  });
}

export function useSaleScenarios(propertyId: string) {
  return useQuery({ queryKey: financeKeys.saleScenarios(propertyId), queryFn: () => financeApi.getSaleScenarios(propertyId), enabled: !!propertyId });
}

export function useCreateSaleScenario(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSaleScenarioInput) => financeApi.createSaleScenario(propertyId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.saleScenarios(propertyId) }),
  });
}

export function useUnderwritingAssumptions() {
  return useQuery({ queryKey: financeKeys.underwritingAssumptions(), queryFn: () => financeApi.getUnderwritingAssumptions() });
}

export function useUpdateUnderwritingAssumptions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUnderwritingAssumptionsInput) => financeApi.updateUnderwritingAssumptions(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.underwritingAssumptions() });
      qc.invalidateQueries({ queryKey: financeKeys.capacity() });
    },
  });
}

export function useCapacity() {
  return useQuery({ queryKey: financeKeys.capacity(), queryFn: () => financeApi.getCapacity() });
}

export function useFinancialOverview(year: number) {
  return useQuery({
    queryKey: financeKeys.financialOverview(year),
    queryFn: () => financeApi.getFinancialOverview(year),
  });
}

export function usePropertyRoomsBreakdown(propertyId: string | null, year: number) {
  return useQuery({
    queryKey: financeKeys.roomsBreakdown(propertyId ?? '', year),
    queryFn: () => financeApi.getPropertyRoomsBreakdown(propertyId!, year),
    enabled: !!propertyId,
  });
}
