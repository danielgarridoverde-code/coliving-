import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { entrevistasApi, type CreateSlotInput } from './api';

const SLOTS_KEY = ['visit-slots'] as const;

export function useVisitSlots() {
  return useQuery({ queryKey: SLOTS_KEY, queryFn: () => entrevistasApi.list() });
}

export function useCreateSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSlotInput) => entrevistasApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: SLOTS_KEY }),
  });
}

export function useDeleteSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => entrevistasApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: SLOTS_KEY }),
  });
}

export function useClearAvailableSlots() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => entrevistasApi.clearAvailable(),
    onSuccess: () => qc.invalidateQueries({ queryKey: SLOTS_KEY }),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) => entrevistasApi.cancelBooking(slotId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SLOTS_KEY });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useRecontactWaitlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => entrevistasApi.recontactWaitlist(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}

export function useNotifyAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => entrevistasApi.notifyAvailability(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}
