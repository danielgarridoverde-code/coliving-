import { apiClient } from '@/lib/api-client';
import type { Setting } from '@/types/system';

export interface UpsertSettingInput {
  scope_type: string;
  scope_id?: string;
  key: string;
  value: unknown;
}

export const settingsApi = {
  list: (scopeType?: string, scopeId?: string) => {
    const params = new URLSearchParams();
    if (scopeType) params.set('scope_type', scopeType);
    if (scopeId) params.set('scope_id', scopeId);
    const qs = params.toString();
    return apiClient.get<Setting[]>(`/settings${qs ? `?${qs}` : ''}`);
  },
  upsert: (input: UpsertSettingInput) => apiClient.put<Setting>('/settings', input),
};
