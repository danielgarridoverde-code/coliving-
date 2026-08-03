import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { prospectsApi, type CompleteVisitInput, type ScheduleVisitInput, type MoveInOfferInput } from './api';
export type { WaitlistEntry } from './api';

export const prospectKeys = {
  all: (status?: string) => ['prospects', { status }] as const,
  detail: (id: string) => ['prospects', id] as const,
};

export function useProspects(status?: string, deleted?: boolean) {
  return useQuery({ queryKey: [...prospectKeys.all(status), { deleted }], queryFn: () => prospectsApi.list(status, deleted) });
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

export function useApproveWithOffer(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MoveInOfferInput) => prospectsApi.approveWithOffer(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: prospectKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useOnboardingData(id: string, enabled = true) {
  return useQuery({
    queryKey: [...prospectKeys.detail(id), 'onboarding'],
    queryFn: () => prospectsApi.getOnboarding(id),
    enabled: !!id && enabled,
  });
}

export function useApproveContract(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contractHtml?: string) => prospectsApi.approveContract(id, contractHtml),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: prospectKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}

export function useVerifyIdentity(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { verified: boolean; notes?: string }) =>
      prospectsApi.verifyIdentity(id, args.verified, args.notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...prospectKeys.detail(id), 'onboarding'] });
      qc.invalidateQueries({ queryKey: prospectKeys.detail(id) });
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

export function useDeleteProspect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => prospectsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}

export function useRestoreProspect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => prospectsApi.restore(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}

export function useWaitlist() {
  return useQuery({ queryKey: ['waitlist'], queryFn: () => prospectsApi.listWaitlist() });
}

export function usePurgeTestData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => prospectsApi.purgeTestData(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}
