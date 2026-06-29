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
  list: (status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return apiClient.get<Prospect[]>(`/prospects${qs}`);
  },
  get: (id: string) => apiClient.get<Prospect>(`/prospects/${id}`),
  setStatus: (id: string, status: string, reason?: string) =>
    apiClient.patch<Prospect>(`/prospects/${id}/status`, { status, reason }),
  scheduleVisit: (id: string, input: ScheduleVisitInput) =>
    apiClient.post<ProspectVisit>(`/prospects/${id}/visits`, input),
  completeVisit: (visitId: string, input: CompleteVisitInput) =>
    apiClient.patch<ProspectVisit>(`/visits/${visitId}/complete`, input),
  listWaitlist: () => apiClient.get<WaitlistEntry[]>('/waitlist'),
};
