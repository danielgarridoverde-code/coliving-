import { apiClient } from '@/lib/api-client';
import type { EquityScore, Reservation } from '@/types/domain';

export const RESERVATION_STATUSES = ['RESERVED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'] as const;

// ── Block definitions (must mirror shared-resources.service.ts) ──────────────

export interface Block {
  id: string;
  startH: number; startM: number;
  endH: number;   endM: number;
  prime?: boolean;
  label: string;
  shortLabel: string;
}

function fmtTime(h: number, m: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const mm = m === 0 ? '' : `:${String(m).padStart(2,'0')}`;
  return `${h12}${mm} ${suffix}`;
}

function makeBlock(id: string, sH: number, sM: number, eH: number, eM: number, prime = false): Block {
  return {
    id, startH: sH, startM: sM, endH: eH, endM: eM, prime,
    label: `${fmtTime(sH, sM)} – ${fmtTime(eH, eM)}`,
    shortLabel: fmtTime(sH, sM),
  };
}

export const KITCHEN_BLOCKS: Block[] = [
  makeBlock('k0', 10, 30, 12,  0, false),
  makeBlock('k1', 12,  0, 13, 30, false),
  makeBlock('k2', 13, 30, 15,  0, false),
  makeBlock('k3', 15,  0, 16, 30, false),
  makeBlock('k4', 16, 30, 18,  0, true ),
  makeBlock('k5', 18,  0, 19, 30, true ),
  makeBlock('k6', 19, 30, 21,  0, true ),
  makeBlock('k7', 21,  0, 22, 30, true ),
];

export const LAUNDRY_BLOCKS: Block[] = [
  makeBlock('l0',  8,  0, 10, 30),
  makeBlock('l1', 10, 30, 13,  0),
  makeBlock('l2', 13,  0, 15, 30),
  makeBlock('l3', 15, 30, 18,  0),
  makeBlock('l4', 18,  0, 20, 30),
];

export const LAUNDRY_WEEKLY_CAP = 2;
export const KITCHEN_FREE_UNTIL = '10:30 AM';  // breakfast free before this

// ── Types ────────────────────────────────────────────────────────────────────

export interface CreateReservationInput {
  resource_id: string;
  resident_id?: string;
  start_time: string;
  end_time: string;
  is_premium?: boolean;
}

export interface CreateBookingInput {
  resource_type: 'KITCHEN' | 'LAUNDRY';
  date: string;           // YYYY-MM-DD
  block_id: string;
  extended?: boolean;     // book 2 consecutive blocks
  resident_id?: string;   // admin only
}

export interface ResourceBooking {
  id: string;
  block_id: string | null;
  start_time: string;
  end_time: string;
  is_premium: boolean;
  load_count: number;
  resident_id: string;
  resident_first_name: string;
  room_name: string | null;
  paired_reservation_id: string | null;
}

export interface ResourceAccess {
  resident_id: string;
  allowed_resources: string[];
}

// ── API ──────────────────────────────────────────────────────────────────────

export const sharedResourcesApi = {
  listReservations: (resourceId?: string) => {
    const qs = resourceId ? `?resource_id=${resourceId}` : '';
    return apiClient.get<Reservation[]>(`/reservations${qs}`);
  },
  createReservation: (input: CreateReservationInput) =>
    apiClient.post<Reservation>('/reservations', input),
  cancelReservation: (id: string, reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW') => {
    const qs = reason ? `?reason=${reason}` : '';
    return apiClient.delete<Reservation>(`/reservations/${id}${qs}`);
  },

  createBooking: (input: CreateBookingInput) =>
    apiClient.post<Reservation>('/resource-bookings', input),
  listBookings: (resourceType: 'KITCHEN' | 'LAUNDRY', weekStart?: string) => {
    const qs = weekStart ? `&week_start=${weekStart}` : '';
    return apiClient.get<ResourceBooking[]>(`/resource-bookings?resource_type=${resourceType}${qs}`);
  },
  cancelBooking: (id: string) => apiClient.delete<Reservation>(`/resource-bookings/${id}`),

  getEquityScore: (residentId: string) =>
    apiClient.get<EquityScore[]>(`/residents/${residentId}/equity-score`),

  getResourceAccess: (residentId: string) =>
    apiClient.get<ResourceAccess>(`/residents/${residentId}/resource-access`),
  updateResourceAccess: (residentId: string, allowedResources: string[]) =>
    apiClient.patch<ResourceAccess>(`/residents/${residentId}/resource-access`, { allowed_resources: allowedResources }),
};
