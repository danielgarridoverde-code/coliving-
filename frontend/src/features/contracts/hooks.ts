import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { contractsApi, type ContractListFilters, type CreateContractInput } from './api';

export const contractKeys = {
  all: (filters: ContractListFilters = {}) => ['contracts', filters] as const,
  detail: (id: string) => ['contracts', id] as const,
  renewal: (id: string) => ['contracts', id, 'renewal-process'] as const,
};

export function useCreateContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateContractInput) => contractsApi.create(input),
    onSuccess: (contract) => {
      qc.invalidateQueries({ queryKey: ['contracts'] });
      return contract;
    },
  });
}

export function useContracts(filters: ContractListFilters = {}) {
  return useQuery({
    queryKey: contractKeys.all(filters),
    queryFn: () => contractsApi.list(filters, 200, 0),
    select: (d) => d.data,
  });
}

export function useContractsPaged(filters: ContractListFilters, limit: number, offset: number) {
  return useQuery({
    queryKey: ['contracts', 'paged', filters, limit, offset] as const,
    queryFn: () => contractsApi.list(filters, limit, offset),
  });
}

export function useContract(id: string) {
  return useQuery({ queryKey: contractKeys.detail(id), queryFn: () => contractsApi.get(id), enabled: !!id });
}

export function useRenewalProcess(id: string) {
  return useQuery({ queryKey: contractKeys.renewal(id), queryFn: () => contractsApi.getRenewalProcess(id), enabled: !!id });
}

function useContractAction(id: string, fn: (id: string) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['contracts'] });
    },
  });
}

export function useSendContract(id: string) {
  return useContractAction(id, contractsApi.send);
}

export function useActivateContract(id: string) {
  return useContractAction(id, contractsApi.activate);
}

export function useSignContract(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (signer: string) => contractsApi.sign(id, signer),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['contracts'] });
    },
  });
}

export function useRespondToRenewal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (response: 'RENEW' | 'NOT_RENEW') => contractsApi.respondToRenewal(id, response),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.renewal(id) });
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
    },
  });
}

export function useCheckIn(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { notes?: string }) => contractsApi.checkIn(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: contractKeys.detail(id) }),
  });
}

export function useCheckOut(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { damages_found?: boolean; notes?: string }) => contractsApi.checkOut(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['contracts'] });
    },
  });
}

export function useCancelContract(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => contractsApi.cancel(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['contracts'] });
    },
  });
}

export function useUpdateContract(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: { start_date?: string; end_date?: string; monthly_rent?: number }) =>
      contractsApi.update(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['contracts'] });
      qc.invalidateQueries({ queryKey: ['room-history'] });
    },
  });
}

export function useExpiringContracts(days = 15) {
  return useQuery({
    queryKey: ['contracts', 'expiring', days],
    queryFn: () => contractsApi.getExpiring(days),
  });
}

export function useSetRenewalDecision(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (decision: 'RENEW' | 'NOT_RENEW') => contractsApi.setRenewalDecision(id, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contracts', 'expiring'] });
      qc.invalidateQueries({ queryKey: contractKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['room-history'] });
    },
  });
}
