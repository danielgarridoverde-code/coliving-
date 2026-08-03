import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sharedResourcesApi, type CreateReservationInput, type CreateBookingInput } from './api';

export const reservationKeys = {
  all: (resourceId?: string) => ['reservations', { resourceId }] as const,
};

export const bookingKeys = {
  list: (type: string, weekStart?: string) => ['resource-bookings', type, weekStart] as const,
};

export const resourceAccessKeys = {
  one: (residentId: string) => ['resource-access', residentId] as const,
};

// ── Legacy reservation hooks (parking, gym, etc.) ────────────────────────────

export function useReservations(resourceId?: string) {
  return useQuery({
    queryKey: reservationKeys.all(resourceId),
    queryFn: () => sharedResourcesApi.listReservations(resourceId),
  });
}

export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReservationInput) => sharedResourcesApi.createReservation(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW' }) =>
      sharedResourcesApi.cancelReservation(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

export function useEquityScore(residentId: string) {
  return useQuery({
    queryKey: ['equity-score', residentId],
    queryFn: () => sharedResourcesApi.getEquityScore(residentId),
    enabled: !!residentId,
  });
}

// ── Kitchen / Laundry block booking hooks ────────────────────────────────────

export function useResourceBookings(
  resourceType: 'KITCHEN' | 'LAUNDRY',
  weekStart?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: bookingKeys.list(resourceType, weekStart),
    queryFn: () => sharedResourcesApi.listBookings(resourceType, weekStart),
    enabled,
  });
}

export function useCreateResourceBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookingInput) => sharedResourcesApi.createBooking(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resource-bookings'] });
      qc.invalidateQueries({ queryKey: ['reservations'] });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sharedResourcesApi.cancelBooking(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resource-bookings'] }),
  });
}

// ── Resource access hooks ─────────────────────────────────────────────────────

export function useResidentResourceAccess(residentId: string) {
  return useQuery({
    queryKey: resourceAccessKeys.one(residentId),
    queryFn: () => sharedResourcesApi.getResourceAccess(residentId),
    enabled: !!residentId,
  });
}

export function useUpdateResidentResourceAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ residentId, allowedResources }: { residentId: string; allowedResources: string[] }) =>
      sharedResourcesApi.updateResourceAccess(residentId, allowedResources),
    onSuccess: (_, { residentId }) => {
      qc.invalidateQueries({ queryKey: resourceAccessKeys.one(residentId) });
    },
  });
}

// ── Notificaciones de turnos (admin) ──────────────────────────────────────────

export function useNotificationSettings() {
  return useQuery({
    queryKey: ['resource-notification-settings'],
    queryFn: () => sharedResourcesApi.getNotificationSettings(),
  });
}

export function useUpdateNotificationSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, body }: { type: string; body: Record<string, unknown> }) =>
      sharedResourcesApi.updateNotificationSettings(type, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['resource-notification-settings'] }),
  });
}

export function useCleaningDone() {
  return useMutation({
    mutationFn: ({ type, notes }: { type: string; notes?: string }) =>
      sharedResourcesApi.cleaningDone(type, notes),
  });
}
