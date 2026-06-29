import { apiClient } from '@/lib/api-client';
import type { EquityScore, Reservation } from '@/types/domain';

export const RESERVATION_STATUSES = ['RESERVED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'] as const;

export interface CreateReservationInput {
  resource_id: string;
  resident_id?: string;
  start_time: string;
  end_time: string;
  is_premium?: boolean;
}

export const sharedResourcesApi = {
  listReservations: (resourceId?: string) => {
    const qs = resourceId ? `?resource_id=${resourceId}` : '';
    return apiClient.get<Reservation[]>(`/reservations${qs}`);
  },
  createReservation: (input: CreateReservationInput) => apiClient.post<Reservation>('/reservations', input),
  cancelReservation: (id: string, reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW') => {
    const qs = reason ? `?reason=${reason}` : '';
    return apiClient.delete<Reservation>(`/reservations/${id}${qs}`);
  },
  getEquityScore: (residentId: string) => apiClient.get<EquityScore[]>(`/residents/${residentId}/equity-score`),
};
