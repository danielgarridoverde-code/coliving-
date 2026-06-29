import { useQuery } from '@tanstack/react-query';
import { auditApi } from './api';

export const auditKeys = {
  list: (filters?: { entity_type?: string; entity_id?: string; from?: string; to?: string }) =>
    ['audit', 'list', filters ?? {}] as const,
};

export function useAuditLog(filters?: { entity_type?: string; entity_id?: string; from?: string; to?: string }) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => auditApi.list(filters),
    staleTime: 30_000,
  });
}
