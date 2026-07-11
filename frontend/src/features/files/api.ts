import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/auth-store';
import type { FileRecord } from '@/types/system';

export const FILE_ENTITY_TYPES = ['PROPERTY', 'RESIDENT', 'CONTRACT'] as const;

export interface UploadFileInput {
  entity_type: string;
  entity_id: string;
  file_name?: string;
  file_url: string;
  file_type?: string;
}

// Strip /api/v1 suffix so file URLs point to the backend root, not the API prefix
const _apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
const BASE_URL = _apiUrl.replace(/\/api\/v1\/?$/, '');

export const filesApi = {
  list: (entityType: string, entityId: string) =>
    apiClient.get<FileRecord[]>(`/files?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId)}`),

  upload: (input: UploadFileInput) => apiClient.post<FileRecord>('/files', input),

  uploadMultipart: async (entityType: string, entityId: string, file: File): Promise<FileRecord> => {
    const formData = new FormData();
    formData.append('file', file);
    const token = useAuthStore.getState().token;
    const res = await fetch(
      `${BASE_URL}/api/v1/files/upload/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`,
      {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
        credentials: 'include',
      },
    );
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Upload failed (${res.status})`);
    }
    return res.json() as Promise<FileRecord>;
  },

  // Full URL for a stored file
  fileUrl: (path: string) => `${BASE_URL}${path}`,
};
