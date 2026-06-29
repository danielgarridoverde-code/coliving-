import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { prospectsApi, type CompleteVisitInput, type ScheduleVisitInput } from './api';
export type { WaitlistEntry } from './api';

export const prospectKeys = {
  all: (status?: string) => ['prospects', { status }] as const,
  detail: (id: string) => ['prospects', id] as const,
};

export function useProspects(status?: string) {
  return useQuery({ queryKey: prospectKeys.all(status), queryFn: () => prospectsApi.list(status) });
}

export function useProspect(id: string) {
  return useQuery({ queryKey: prospectKeys.detail(id), queryFn: () => prospectsApi.get(id), enabled: !!id });
}

export function useSetProspectStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ status, reason }: { status: string; reason?: string }) => prospectsApi.setStatus(id, status, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: prospectKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useScheduleVisit(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ScheduleVisitInput) => prospectsApi.scheduleVisit(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: prospectKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useCompleteVisit(prospectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ visitId, input }: { visitId: string; input: CompleteVisitInput }) => prospectsApi.completeVisit(visitId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: prospectKeys.detail(prospectId) });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useWaitlist() {
  return useQuery({ queryKey: ['waitlist'], queryFn: () => prospectsApi.listWaitlist() });
}
