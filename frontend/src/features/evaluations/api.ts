import { apiClient } from '@/lib/api-client';
import type { CatalogItem, PropertyEvaluation, LineItem } from '@/types/evaluations';

export const evaluationsApi = {
  getCatalog: () =>
    apiClient.get<CatalogItem[]>('/evaluations/catalog'),

  updateCatalogItem: (id: string, data: { unit_price?: number; notes?: string; active?: boolean }) =>
    apiClient.patch<CatalogItem>(`/evaluations/catalog/${id}`, data),

  list: () =>
    apiClient.get<PropertyEvaluation[]>('/evaluations'),

  get: (id: string) =>
    apiClient.get<PropertyEvaluation>(`/evaluations/${id}`),

  create: (data: Partial<PropertyEvaluation>) =>
    apiClient.post<PropertyEvaluation>('/evaluations', data),

  update: (id: string, data: Partial<PropertyEvaluation>) =>
    apiClient.put<PropertyEvaluation>(`/evaluations/${id}`, data),

  saveLineItems: (id: string, items: Partial<LineItem>[]) =>
    apiClient.post<LineItem[]>(`/evaluations/${id}/line-items`, { items }),

  delete: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/evaluations/${id}`),
};
