import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sharedResourcesApi, type CreateReservationInput } from './api';

export const reservationKeys = {
  all: (resourceId?: string) => ['reservations', { resourceId }] as const,
};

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
