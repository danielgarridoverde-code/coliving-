import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { evaluationsApi } from './api';
import type { CatalogItem, PropertyEvaluation, LineItem } from '@/types/evaluations';

export const evaluationKeys = {
  catalog: () => ['evaluations', 'catalog'] as const,
  list: () => ['evaluations'] as const,
  detail: (id: string) => ['evaluations', id] as const,
};

export function useCatalog() {
  return useQuery({ queryKey: evaluationKeys.catalog(), queryFn: evaluationsApi.getCatalog });
}

export function useEvaluations() {
  return useQuery({ queryKey: evaluationKeys.list(), queryFn: evaluationsApi.list });
}

export function useEvaluation(id: string) {
  return useQuery({
    queryKey: evaluationKeys.detail(id),
    queryFn: () => evaluationsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<PropertyEvaluation>) => evaluationsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: evaluationKeys.list() }),
  });
}

export function useUpdateEvaluation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<PropertyEvaluation>) => evaluationsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.detail(id) });
      qc.invalidateQueries({ queryKey: evaluationKeys.list() });
    },
  });
}

export function useSaveLineItems(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: Partial<LineItem>[]) => evaluationsApi.saveLineItems(id, items),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.detail(id) });
      qc.invalidateQueries({ queryKey: evaluationKeys.list() });
    },
  });
}

export function useUpdateCatalogItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { unit_price?: number; notes?: string | null; active?: boolean } }) =>
      evaluationsApi.updateCatalogItem(id, { ...data, notes: data.notes ?? undefined }),
    onSuccess: () => qc.invalidateQueries({ queryKey: evaluationKeys.catalog() }),
  });
}

export function useDeleteEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => evaluationsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: evaluationKeys.list() }),
  });
}
