import { apiClient } from '@/lib/api-client';
import type { AmenityDayBooking, AmenityRestriction, PropertyAmenity } from '@/types/domain';

export interface CreateAmenityInput {
  property_id: string;
  name: string;
  description?: string;
  icon?: string;
  access_type: 'LIBRE' | 'DIA' | 'HORA';
  opening_time?: string;
  closing_time?: string;
  deposit_required?: boolean;
  deposit_amount?: number;
  deposit_policy?: string;
  max_daily_bookings?: number;
  sort_order?: number;
  shared_resource_id?: string;
}

export interface CreateDayBookingInput {
  resident_id?: string;
  booking_date: string;
  notes?: string;
}

export interface SetRestrictionInput {
  resident_id: string;
  blocked: boolean;
  reason?: string;
  expires_at?: string;
}

export const amenitiesApi = {
  list: (propertyId?: string) => {
    const qs = propertyId ? `?property_id=${propertyId}` : '';
    return apiClient.get<PropertyAmenity[]>(`/amenities${qs}`);
  },
  create: (dto: CreateAmenityInput) => apiClient.post<PropertyAmenity>('/amenities', dto),
  update: (id: string, dto: Partial<CreateAmenityInput> & { active?: boolean }) =>
    apiClient.patch<PropertyAmenity>(`/amenities/${id}`, dto),
  remove: (id: string) => apiClient.delete<{ id: string }>(`/amenities/${id}`),

  listBookings: (amenityId: string, date?: string, month?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (month) qs.set('month', month);
    const query = qs.toString();
    return apiClient.get<AmenityDayBooking[]>(`/amenities/${amenityId}/bookings${query ? `?${query}` : ''}`);
  },
  createBooking: (amenityId: string, dto: CreateDayBookingInput) =>
    apiClient.post<AmenityDayBooking>(`/amenities/${amenityId}/bookings`, dto),
  updateBookingStatus: (amenityId: string, bookingId: string, status: string) =>
    apiClient.patch<AmenityDayBooking>(`/amenities/${amenityId}/bookings/${bookingId}`, { status }),
  cancelBooking: (amenityId: string, bookingId: string) =>
    apiClient.delete<{ id: string }>(`/amenities/${amenityId}/bookings/${bookingId}`),

  listRestrictions: (amenityId: string) =>
    apiClient.get<AmenityRestriction[]>(`/amenities/${amenityId}/restrictions`),
  setRestriction: (amenityId: string, dto: SetRestrictionInput) =>
    apiClient.post<AmenityRestriction>(`/amenities/${amenityId}/restrictions`, dto),
  removeRestriction: (amenityId: string, restrictionId: string) =>
    apiClient.delete<{ id: string }>(`/amenities/${amenityId}/restrictions/${restrictionId}`),
};
