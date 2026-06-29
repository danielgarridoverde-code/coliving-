import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { complianceApi, type CreatePenaltyInput, type CreateWarningInput, type CreateStrikeInput, type CreateRuleInput } from './api';

export const complianceKeys = {
  penalties: (status?: string) => ['compliance', 'penalties', status ?? 'all'] as const,
  penaltiesPaged: (status?: string, limit?: number, offset?: number) => ['compliance', 'penalties', 'paged', { status, limit, offset }] as const,
  warnings: (residentId?: string) => ['compliance', 'warnings', residentId ?? 'all'] as const,
  warningsPaged: (residentId?: string, limit?: number, offset?: number) => ['compliance', 'warnings', 'paged', { residentId, limit, offset }] as const,
  strikes: (residentId?: string) => ['compliance', 'strikes', residentId ?? 'all'] as const,
  strikesPaged: (residentId?: string, limit?: number, offset?: number) => ['compliance', 'strikes', 'paged', { residentId, limit, offset }] as const,
  strikeCount: (residentId: string) => ['compliance', 'strike-count', residentId] as const,
  rules: () => ['compliance', 'rules'] as const,
};

export function usePenalties(status?: string) {
  return useQuery({
    queryKey: complianceKeys.penalties(status),
    queryFn: async () => (await complianceApi.listPenalties(status)).data,
  });
}

export function usePenaltiesPaged(status?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: complianceKeys.penaltiesPaged(status, limit, offset),
    queryFn: () => complianceApi.listPenalties(status, limit, offset),
  });
}

export function useCreatePenalty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePenaltyInput) => complianceApi.createPenalty(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['compliance', 'penalties'] }),
  });
}

export function useSetPenaltyStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => complianceApi.setPenaltyStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['compliance', 'penalties'] }),
  });
}

export function useWarnings(residentId?: string) {
  return useQuery({
    queryKey: complianceKeys.warnings(residentId),
    queryFn: async () => residentId
      ? (await complianceApi.listResidentWarnings(residentId)).data
      : (await complianceApi.listWarnings()).data,
  });
}

export function useWarningsPaged(residentId?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: complianceKeys.warningsPaged(residentId, limit, offset),
    queryFn: () => complianceApi.listWarnings(residentId, limit, offset),
  });
}

export function useCreateWarning(residentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWarningInput) => complianceApi.createWarning(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['compliance', 'warnings'] });
      if (residentId) qc.invalidateQueries({ queryKey: complianceKeys.warnings(residentId) });
    },
  });
}

export function useStrikes(residentId?: string) {
  return useQuery({
    queryKey: complianceKeys.strikes(residentId),
    queryFn: async () => residentId
      ? (await complianceApi.listResidentStrikes(residentId)).data
      : (await complianceApi.listStrikes()).data,
  });
}

export function useStrikesPaged(residentId?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: complianceKeys.strikesPaged(residentId, limit, offset),
    queryFn: () => complianceApi.listStrikes(residentId, limit, offset),
  });
}

export function useStrikeCount(residentId: string) {
  return useQuery({
    queryKey: complianceKeys.strikeCount(residentId),
    queryFn: () => complianceApi.getStrikeCount(residentId),
    enabled: !!residentId,
  });
}

export function useCreateStrike(residentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateStrikeInput) => complianceApi.createStrike(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['compliance', 'strikes'] });
      if (residentId) {
        qc.invalidateQueries({ queryKey: complianceKeys.strikes(residentId) });
        qc.invalidateQueries({ queryKey: complianceKeys.strikeCount(residentId) });
      }
    },
  });
}

export function useRules() {
  return useQuery({ queryKey: complianceKeys.rules(), queryFn: () => complianceApi.listRules() });
}

export function useCreateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRuleInput) => complianceApi.createRule(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: complianceKeys.rules() }),
  });
}
