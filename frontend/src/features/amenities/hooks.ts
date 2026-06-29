import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { amenitiesApi, type CreateAmenityInput, type CreateDayBookingInput, type SetRestrictionInput } from './api';

export const amenityKeys = {
  list: (propertyId?: string) => ['amenities', { propertyId }] as const,
  bookings: (amenityId: string, date?: string, month?: string) =>
    ['amenities', amenityId, 'bookings', { date, month }] as const,
  restrictions: (amenityId: string) => ['amenities', amenityId, 'restrictions'] as const,
};

export function usePropertyAmenities(propertyId?: string) {
  return useQuery({
    queryKey: amenityKeys.list(propertyId),
    queryFn: () => amenitiesApi.list(propertyId),
  });
}

export function useCreateAmenity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateAmenityInput) => amenitiesApi.create(dto),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: amenityKeys.list(vars.property_id) }),
  });
}

export function useUpdateAmenity(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<CreateAmenityInput> & { active?: boolean } }) =>
      amenitiesApi.update(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.list(propertyId) }),
  });
}

export function useDeleteAmenity(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => amenitiesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.list(propertyId) }),
  });
}

export function useAmenityBookings(amenityId: string, date?: string, month?: string) {
  return useQuery({
    queryKey: amenityKeys.bookings(amenityId, date, month),
    queryFn: () => amenitiesApi.listBookings(amenityId, date, month),
    enabled: !!amenityId,
  });
}

export function useCreateDayBooking(amenityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateDayBookingInput) => amenitiesApi.createBooking(amenityId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.bookings(amenityId) }),
  });
}

export function useCancelDayBooking(amenityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => amenitiesApi.cancelBooking(amenityId, bookingId),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.bookings(amenityId) }),
  });
}

export function useAmenityRestrictions(amenityId: string) {
  return useQuery({
    queryKey: amenityKeys.restrictions(amenityId),
    queryFn: () => amenitiesApi.listRestrictions(amenityId),
    enabled: !!amenityId,
  });
}

export function useSetRestriction(amenityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: SetRestrictionInput) => amenitiesApi.setRestriction(amenityId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.restrictions(amenityId) }),
  });
}

export function useRemoveRestriction(amenityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (restrictionId: string) => amenitiesApi.removeRestriction(amenityId, restrictionId),
    onSuccess: () => qc.invalidateQueries({ queryKey: amenityKeys.restrictions(amenityId) }),
  });
}
