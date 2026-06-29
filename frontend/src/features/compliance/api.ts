import { apiClient } from '@/lib/api-client';
import type { Penalty, Warning, Strike, Rule, PenaltyType } from '@/types/compliance';

export interface CreatePenaltyInput {
  contract_id: string;
  resident_id: string;
  type: PenaltyType;
  amount: number;
  reason: string;
  evidence_file_id: string;
}

export interface CreateWarningInput {
  resident_id: string;
  rule_id?: string;
  description: string;
}

export interface CreateStrikeInput {
  resident_id: string;
  contract_id?: string;
  reason: string;
  rule_id?: string;
}

export interface CreateRuleInput {
  type: string;
  description: string;
}

export const complianceApi = {
  listPenalties: (status?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Penalty[]; total: number }>(`/penalties?${params}`);
  },
  createPenalty: (input: CreatePenaltyInput) => apiClient.post<Penalty>('/penalties', input),
  setPenaltyStatus: (id: string, status: string) => apiClient.patch<Penalty>(`/penalties/${id}/status`, { status }),

  listWarnings: (residentId?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (residentId) params.set('resident_id', residentId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Warning[]; total: number }>(`/warnings?${params}`);
  },
  listResidentWarnings: (residentId: string) => apiClient.get<{ data: Warning[]; total: number }>(`/residents/${residentId}/warnings`),
  createWarning: (input: CreateWarningInput) => apiClient.post<Warning>('/warnings', input),

  listStrikes: (residentId?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (residentId) params.set('resident_id', residentId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Strike[]; total: number }>(`/strikes?${params}`);
  },
  listResidentStrikes: (residentId: string) => apiClient.get<{ data: Strike[]; total: number }>(`/residents/${residentId}/strikes`),
  getStrikeCount: (residentId: string) => apiClient.get<{ count: number }>(`/residents/${residentId}/strike-count`),
  createStrike: (input: CreateStrikeInput) => apiClient.post<Strike>('/strikes', input),

  listRules: () => apiClient.get<Rule[]>('/rules'),
  createRule: (input: CreateRuleInput) => apiClient.post<Rule>('/rules', input),
};
