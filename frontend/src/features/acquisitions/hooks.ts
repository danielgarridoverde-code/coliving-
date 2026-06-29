import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { acquisitionsApi } from './api';
import type { Acquisition, InspectionItem, Contractor, QuoteRequest } from './types';

export const acqKeys = {
  all: ['acquisitions'] as const,
  list: () => ['acquisitions', 'list'] as const,
  detail: (id: string) => ['acquisitions', id] as const,
  contractors: () => ['acquisitions', 'contractors'] as const,
};

export function useAcquisitions() {
  return useQuery({
    queryKey: acqKeys.list(),
    queryFn: acquisitionsApi.list,
  });
}

export function useAcquisition(id: string) {
  return useQuery({
    queryKey: acqKeys.detail(id),
    queryFn: () => acquisitionsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateAcquisition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: acquisitionsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.list() }),
  });
}

export function useUpdateAcquisition(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Acquisition>) => acquisitionsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: acqKeys.detail(id) });
      qc.invalidateQueries({ queryKey: acqKeys.list() });
    },
  });
}

export function useDeleteAcquisition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: acquisitionsApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.list() }),
  });
}

export function useUpsertFinancing(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof acquisitionsApi.upsertFinancing>[1]) =>
      acquisitionsApi.upsertFinancing(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(id) }),
  });
}

export function useUpsertUtilities(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof acquisitionsApi.upsertUtilities>[1]) =>
      acquisitionsApi.upsertUtilities(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(id) }),
  });
}

export function useUpsertOpex(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof acquisitionsApi.upsertOpex>[1]) =>
      acquisitionsApi.upsertOpex(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(id) }),
  });
}

export function useUpsertMobileHomePark(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof acquisitionsApi.upsertMobileHomePark>[1]) =>
      acquisitionsApi.upsertMobileHomePark(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(id) }),
  });
}

export function useCreateZone(acquisitionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { zone_type: string; zone_label?: string; sort_order?: number }) =>
      acquisitionsApi.createZone(acquisitionId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useDeleteZone(acquisitionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zoneId: string) => acquisitionsApi.deleteZone(acquisitionId, zoneId),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useCreateItem(acquisitionId: string, zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<InspectionItem>) =>
      acquisitionsApi.createItem(acquisitionId, zoneId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useUpdateItem(acquisitionId: string, zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, data }: { itemId: string; data: Partial<InspectionItem> }) =>
      acquisitionsApi.updateItem(acquisitionId, zoneId, itemId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useDeleteItem(acquisitionId: string, zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => acquisitionsApi.deleteItem(acquisitionId, zoneId, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useContractors() {
  return useQuery({
    queryKey: acqKeys.contractors(),
    queryFn: acquisitionsApi.listContractors,
  });
}

export function useCreateContractor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Contractor>) => acquisitionsApi.createContractor(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.contractors() }),
  });
}

export function useUpdateContractor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Contractor> }) =>
      acquisitionsApi.updateContractor(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.contractors() }),
  });
}

export function useCreateQuote(acquisitionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof acquisitionsApi.createQuote>[1]) =>
      acquisitionsApi.createQuote(acquisitionId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}

export function useUpdateQuote(acquisitionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, data }: { requestId: string; data: Parameters<typeof acquisitionsApi.updateQuote>[2] }) =>
      acquisitionsApi.updateQuote(acquisitionId, requestId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: acqKeys.detail(acquisitionId) }),
  });
}
