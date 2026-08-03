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

export interface MoveInOfferInput {
  room_id?: string | null;
  room_letter?: string | null;
  rent?: number | null;
  payment_day?: number | null;
  payment_window?: string | null;
  deposit?: number | null;
  deposit_reserva?: number | null;
  deposit_saldo?: number | null;
  deposit_method?: string | null;
  duration_unit?: string | null;   // DAYS | MONTHS | YEARS
  duration_qty?: number | null;
  start_date?: string | null;       // YYYY-MM-DD
  areas?: string[] | null;
  room_inventory?: { item: string; checked?: boolean; qty?: string | number }[] | null;
  kitchen_inventory?: { item: string; checked?: boolean; qty?: string | number }[] | null;
  notes?: string | null;
  move_in_slots?: string[]; // ISO datetimes (property-TZ → UTC)
}

/** Full prospect row + resolved offer room + chosen move-in (for conversion prefill). */
export interface OnboardingData extends Prospect {
  identity_verified?: boolean | null;
  identity_verified_at?: string | null;
  offer_room_id?: string | null;
  offer_room_name?: string | null;
  offer_rent?: number | null;
  offer_payment_day?: number | null;
  offer_deposit?: number | null;
  offer_deposit_method?: string | null;
  offer_notes?: string | null;
  onboarding_submitted_at?: string | null;
  move_in_datetime?: string | null;
  chosen_move_in?: string | null;
  dob?: string | null;
  vehicle?: string | null;
  plate?: string | null;
  vehicle_color?: string | null;
  photo_url?: string | null;
  id_document_url?: string | null;
  emergency_name?: string | null;
  emergency_phone?: string | null;
  onboarding_pin?: string | null;
  legal_name?: string | null;
  legal_address?: string | null;
  id_type?: string | null;
  id_number?: string | null;
  id_iss_date?: string | null;
  id_exp_date?: string | null;
  id_doc_verified?: boolean | null;
  contract_signature?: string | null;
  contract_signed_at?: string | null;
  contract_status?: string | null;   // PENDING_REVIEW | APPROVED | SIGNED
  contract_html?: string | null;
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
  approveWithOffer: (id: string, input: MoveInOfferInput) =>
    apiClient.post<Prospect>(`/prospects/${id}/approve-offer`, input),
  getOnboarding: (id: string) => apiClient.get<OnboardingData>(`/prospects/${id}/onboarding`),
  verifyIdentity: (id: string, verified: boolean, notes?: string) =>
    apiClient.post<{ id: string; identity_verified: boolean; identity_verified_at: string | null }>(
      `/prospects/${id}/verify-identity`, { verified, notes }),
  approveContract: (id: string, contract_html?: string) =>
    apiClient.post<Prospect>(`/prospects/${id}/approve-contract`, { contract_html }),
  getTemplate: () => apiClient.get<{ id: string; body: string }>('/contract-template'),
  updateTemplate: (body: string) => apiClient.put<{ id: string; body: string }>('/contract-template', { body }),
  listWaitlist: () => apiClient.get<WaitlistEntry[]>('/waitlist'),
  purgeTestData: () => apiClient.delete<{ deleted: number; reason?: string }>('/prospects/test-data/purge'),
};
