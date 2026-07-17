import { apiClient } from '@/lib/api-client';
import type { Prospect, ProspectVisit } from '@/types/domain';

export interface ScheduleVisitInput {
  scheduled_at: string;
}

export interface CompleteVisitInput {
  interest?: string;
  compatibility?: string;
  observations?: string;
  result?: string;
}

export interface WaitlistEntry {
  id: string;
  prospect_id: string;
  status: string;
  priority: number;
  created_at: string;
  first_name: string;
  last_name: string;
  score: number;
}

export const prospectsApi = {
  list: (status?: string, deleted?: boolean) => {
    const params = new URLSearchParams();
    if (status)  params.set('status', status);
    if (deleted) params.set('deleted', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiClient.get<Prospect[]>(`/prospects${qs}`);
  },
  get: (id: string) => apiClient.get<Prospect>(`/prospects/${id}`),
  setStatus: (id: string, status: string, reason?: string) =>
    apiClient.patch<Prospect>(`/prospects/${id}/status`, { status, reason }),
  delete: (id: string) => apiClient.delete<{ success: boolean }>(`/prospects/${id}`),
  restore: (id: string) => apiClient.patch<{ success: boolean }>(`/prospects/${id}/restore`, {}),
  scheduleVisit: (id: string, input: ScheduleVisitInput) =>
    apiClient.post<ProspectVisit>(`/prospects/${id}/visits`, input),
  completeVisit: (visitId: string, input: CompleteVisitInput) =>
    apiClient.patch<ProspectVisit>(`/visits/${visitId}/complete`, input),
  listWaitlist: () => apiClient.get<WaitlistEntry[]>('/waitlist'),
  purgeTestData: () => apiClient.delete<{ deleted: number; reason?: string }>('/prospects/test-data/purge'),
};
