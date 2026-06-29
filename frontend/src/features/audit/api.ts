import { apiClient } from '@/lib/api-client';
import type { AuditLogEntry } from '@/types/domain';

export const auditApi = {
  list: (filters?: { entity_type?: string; entity_id?: string; from?: string; to?: string }) => {
    const qs = new URLSearchParams();
    if (filters?.entity_type) qs.set('entity_type', filters.entity_type);
    if (filters?.entity_id) qs.set('entity_id', filters.entity_id);
    if (filters?.from) qs.set('from', filters.from);
    if (filters?.to) qs.set('to', filters.to);
    const query = qs.toString();
    return apiClient.get<AuditLogEntry[]>(`/audit${query ? `?${query}` : ''}`);
  },
};
