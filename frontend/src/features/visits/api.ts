import { apiClient } from '@/lib/api-client';

export interface Visit {
  id: string;
  resident_id: string;
  visitor_name: string;
  phone?: string | null;
  vehicle?: string | null;
  plate?: string | null;
  scheduled_at: string;
  scheduled_end_at?: string | null;
  status: string;
  approved_at?: string | null;
  rejected_at?: string | null;
  rejected_reason?: string | null;
  reminder_sent_at?: string | null;
  checkin_at?: string | null;
  checkout_at?: string | null;
  resident_email?: string | null;
  resident_phone?: string | null;
  first_name?: string;
  last_name?: string;
  room_name?: string;
  property_name?: string;
  created_at?: string;
}

export interface ProspectSlot {
  id: string;
  slot_datetime: string;
  duration_min: number;
  slot_status: string;
  notes?: string | null;
  bookings_count: number;
  max_bookings: number;
  room_name?: string | null;
  property_name?: string | null;
  prospect_id?: string | null;
  prospect_first_name?: string | null;
  prospect_last_name?: string | null;
  prospect_email?: string | null;
  prospect_phone?: string | null;
  booking_status?: string | null;
  confirmed_at?: string | null;
}

export const visitsApi = {
  listProspectSlots: (params?: { property_id?: string }) => {
    const qs = new URLSearchParams();
    if (params?.property_id) qs.set('property_id', params.property_id);
    const q = qs.toString();
    return apiClient.get<ProspectSlot[]>(`/visit-slots/admin${q ? `?${q}` : ''}`);
  },
  listAll: (params?: { date?: string; status?: string; property_id?: string }) => {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.status) qs.set('status', params.status);
    if (params?.property_id) qs.set('property_id', params.property_id);
    const q = qs.toString();
    return apiClient.get<Visit[]>(`/visits${q ? `?${q}` : ''}`);
  },
  approve: (visitId: string, dto: { scheduled_end_at: string }) =>
    apiClient.patch<Visit>(`/visits/${visitId}/approve`, dto),
  reject: (visitId: string, dto: { reason?: string }) =>
    apiClient.patch<Visit>(`/visits/${visitId}/reject`, dto),
};
