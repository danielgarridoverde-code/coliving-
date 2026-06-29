import { apiClient } from '@/lib/api-client';

export interface Vacancy {
  id: string;
  company_id: string;
  room_id: string;
  property_id: string;
  status: 'AVAILABLE' | 'RESERVED' | 'FILLED' | string;
  type?: string | null;
  created_at: string;
  room_name?: string;
  property_name?: string;
}

export const vacanciesApi = {
  list: (status?: string, type?: string) => {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (type) qs.set('type', type);
    const query = qs.toString();
    return apiClient.get<Vacancy[]>(`/vacancies${query ? `?${query}` : ''}`);
  },
  inviteCandidates: (vacancyId: string, topN?: number) =>
    apiClient.post<{ vacancy_id: string; invited: number }>(`/vacancies/${vacancyId}/invite-candidates`, topN ? { top_n: topN } : {}),
  reserveRoom: (vacancyId: string, prospectId: string) =>
    apiClient.post<{ vacancy_id: string; room_id: string; prospect_id: string }>(`/vacancies/${vacancyId}/reserve`, { prospect_id: prospectId }),
};
