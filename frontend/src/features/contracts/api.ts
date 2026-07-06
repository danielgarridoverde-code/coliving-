import { apiClient } from '@/lib/api-client';
import type { Contract, RenewalProcess } from '@/types/domain';

export interface ContractListFilters {
  status?: string;
  property_id?: string;
  resident_id?: string;
}

export interface CreateContractInput {
  resident_id: string;
  property_id: string;
  room_id: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
}

export interface ExpiringContract {
  id: string;
  end_date: string;
  monthly_rent: number;
  status: string;
  first_name: string;
  last_name: string;
  room_name: string;
  property_name: string;
  admin_decision: 'APPROVED' | 'NOT_RENEWED' | null;
  renewal_stage: string | null;
}

export const contractsApi = {
  create: (input: CreateContractInput) => apiClient.post<Contract>('/contracts', input),
  list: (filters: ContractListFilters = {}, limit = 200, offset = 0) => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.property_id) params.set('property_id', filters.property_id);
    if (filters.resident_id) params.set('resident_id', filters.resident_id);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Contract[]; total: number }>(`/contracts?${params}`);
  },
  get: (id: string) => apiClient.get<Contract>(`/contracts/${id}`),
  send: (id: string) => apiClient.post<Contract>(`/contracts/${id}/send`),
  sign: (id: string, signer: string) => apiClient.post<Contract>(`/contracts/${id}/sign`, {
    signer,
    consent_given_at: new Date().toISOString(),
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
  }),
  activate: (id: string) => apiClient.post<Contract>(`/contracts/${id}/activate`),
  getRenewalProcess: (id: string) => apiClient.get<RenewalProcess | undefined>(`/contracts/${id}/renewal-process`),
  respondToRenewal: (id: string, response: 'RENEW' | 'NOT_RENEW') =>
    apiClient.post<RenewalProcess>(`/contracts/${id}/renew`, { response }),
  setRenewalDecision: (id: string, decision: 'RENEW' | 'NOT_RENEW') =>
    apiClient.post(`/contracts/${id}/renewal-decision`, { decision }),
  getExpiring: (days = 15) =>
    apiClient.get<ExpiringContract[]>(`/contracts/expiring?days=${days}`),
  checkIn: (id: string, body: { inventory?: unknown; notes?: string }) =>
    apiClient.post(`/contracts/${id}/checkin`, body),
  checkOut: (id: string, body: { inventory?: unknown; damages_found?: boolean; settlement?: unknown; notes?: string }) =>
    apiClient.post(`/contracts/${id}/checkout`, body),
  cancel: (id: string, reason?: string) => apiClient.patch<Contract>(`/contracts/${id}/cancel`, { reason }),
  update: (id: string, dto: { start_date?: string; end_date?: string; monthly_rent?: number }) =>
    apiClient.patch<Contract>(`/contracts/${id}`, dto),
};
