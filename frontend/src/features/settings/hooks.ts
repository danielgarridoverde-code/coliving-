import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi, type UpsertSettingInput } from './api';

export const settingsKeys = {
  list: (scopeType?: string, scopeId?: string) => ['settings', { scopeType, scopeId }] as const,
};

export function useSettings(scopeType?: string, scopeId?: string) {
  return useQuery({
    queryKey: settingsKeys.list(scopeType, scopeId),
    queryFn: () => settingsApi.list(scopeType, scopeId),
  });
}

export function useUpsertSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertSettingInput) => settingsApi.upsert(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
}
