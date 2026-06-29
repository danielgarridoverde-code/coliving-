import { apiClient } from '@/lib/api-client';
import type {
  Acquisition, AcquisitionFinancing, AcquisitionUtilities, AcquisitionOpex,
  MobileHomeParkData, InspectionZone, InspectionItem, Contractor, QuoteRequest,
} from './types';

export const acquisitionsApi = {
  // Acquisitions CRUD
  list: () => apiClient.get<Acquisition[]>('/acquisitions'),
  get: (id: string) => apiClient.get<Acquisition>(`/acquisitions/${id}`),
  create: (data: { name: string; acquisition_type?: string; address?: string; city?: string; asking_price?: number; notes?: string }) =>
    apiClient.post<Acquisition>('/acquisitions', data),
  update: (id: string, data: Partial<Acquisition>) =>
    apiClient.put<Acquisition>(`/acquisitions/${id}`, data),
  delete: (id: string) => apiClient.delete<{ deleted: boolean }>(`/acquisitions/${id}`),

  // Sub-sections (upsert)
  upsertFinancing: (id: string, data: Partial<AcquisitionFinancing>) =>
    apiClient.patch<AcquisitionFinancing>(`/acquisitions/${id}/financing`, data),
  upsertUtilities: (id: string, data: Partial<AcquisitionUtilities>) =>
    apiClient.patch<AcquisitionUtilities>(`/acquisitions/${id}/utilities`, data),
  upsertOpex: (id: string, data: Partial<AcquisitionOpex>) =>
    apiClient.patch<AcquisitionOpex>(`/acquisitions/${id}/opex`, data),
  upsertMobileHomePark: (id: string, data: Partial<MobileHomeParkData>) =>
    apiClient.patch<MobileHomeParkData>(`/acquisitions/${id}/mobile-home-park`, data),

  // Inspection zones
  createZone: (acquisitionId: string, data: { zone_type: string; zone_label?: string; sort_order?: number }) =>
    apiClient.post<InspectionZone>(`/acquisitions/${acquisitionId}/zones`, data),
  deleteZone: (acquisitionId: string, zoneId: string) =>
    apiClient.delete<{ deleted: boolean }>(`/acquisitions/${acquisitionId}/zones/${zoneId}`),

  // Inspection items
  createItem: (acquisitionId: string, zoneId: string, data: Partial<InspectionItem>) =>
    apiClient.post<InspectionItem>(`/acquisitions/${acquisitionId}/zones/${zoneId}/items`, data),
  updateItem: (acquisitionId: string, zoneId: string, itemId: string, data: Partial<InspectionItem>) =>
    apiClient.patch<InspectionItem>(`/acquisitions/${acquisitionId}/zones/${zoneId}/items/${itemId}`, data),
  deleteItem: (acquisitionId: string, zoneId: string, itemId: string) =>
    apiClient.delete<{ deleted: boolean }>(`/acquisitions/${acquisitionId}/zones/${zoneId}/items/${itemId}`),

  // Photo upload
  uploadPhotos: async (acquisitionId: string, files: File[]): Promise<string[]> => {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    const token = typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('coliving-auth') || '{}')?.state?.token
      : null;
    const res = await fetch(`/api/v1/acquisitions/${acquisitionId}/photos`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const json = await res.json() as { urls: string[] };
    return json.urls ?? [];
  },

  // Contractors
  listContractors: () => apiClient.get<Contractor[]>('/acquisitions/contractors/list'),
  createContractor: (data: Partial<Contractor>) => apiClient.post<Contractor>('/acquisitions/contractors', data),
  updateContractor: (id: string, data: Partial<Contractor>) => apiClient.patch<Contractor>(`/acquisitions/contractors/${id}`, data),
  deleteContractor: (id: string) => apiClient.delete<{ deleted: boolean }>(`/acquisitions/contractors/${id}`),

  // Quote requests
  createQuote: (acquisitionId: string, data: { contractor_id: string; message?: string; inspection_item_ids?: string[] }) =>
    apiClient.post<QuoteRequest>(`/acquisitions/${acquisitionId}/quotes`, data),
  updateQuote: (acquisitionId: string, requestId: string, data: Partial<QuoteRequest> & { items?: Array<{ description: string; quantity: number; unit: string; unit_price: number }> }) =>
    apiClient.patch<QuoteRequest>(`/acquisitions/${acquisitionId}/quotes/${requestId}`, data),
};
