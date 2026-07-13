import { apiClient } from '@/lib/api-client';

export interface VisitSlot {
  id: string;
  slot_datetime: string;
  duration_min: number;
  notes: string | null;
  status: 'AVAILABLE' | 'BOOKED' | 'CANCELLED';
  room_id: string | null;
  room_name: string | null;
  created_at: string;
  prospect_id: string | null;
  prospect_first_name: string | null;
  prospect_last_name: string | null;
  prospect_score: number | null;
}

export interface CreateSlotInput {
  slot_datetime: string;
  duration_min?: number;
  notes?: string;
  room_id?: string;
}

export const entrevistasApi = {
  list: () => apiClient.get<VisitSlot[]>('/visit-slots'),
  create: (input: CreateSlotInput) => apiClient.post<VisitSlot>('/visit-slots', input),
  delete: (id: string) => apiClient.delete<void>(`/visit-slots/${id}`),
  clearAvailable: () => apiClient.delete<{ cancelled: number }>('/visit-slots/available/all'),
  cancelBooking: (slotId: string) =>
    apiClient.patch<{ cancelled: boolean; prospect_name: string; rebook_email_sent: boolean }>(`/visit-slots/${slotId}/cancel-booking`, {}),
  recontactWaitlist: () =>
    apiClient.post<{ notified: number }>(`/waitlist/recontact`, {}),
  notifyAvailability: () =>
    apiClient.post<{ notified: number }>(`/visit-slots/notify-availability`, {}),
};
