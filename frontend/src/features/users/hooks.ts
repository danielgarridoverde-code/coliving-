import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi, type CreateUserInput } from './api';

export const usersKeys = {
  list: (role?: string) => ['users', role ?? 'all'] as const,
  sessions: (id: string) => ['users', id, 'sessions'] as const,
  modulePermissions: (id: string) => ['users', id, 'module-permissions'] as const,
};

export function useUsers(role?: string) {
  return useQuery({ queryKey: usersKeys.list(role), queryFn: () => usersApi.list(role) });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useSetUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => usersApi.setStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useUserSessions(id: string, enabled = true) {
  return useQuery({
    queryKey: usersKeys.sessions(id),
    queryFn: () => usersApi.listSessions(id),
    enabled: enabled && !!id,
  });
}

export function useModulePermissions(adminUserId: string, enabled = true) {
  return useQuery({
    queryKey: usersKeys.modulePermissions(adminUserId),
    queryFn: () => usersApi.listModulePermissions(adminUserId),
    enabled: enabled && !!adminUserId,
  });
}

export function useGrantModulePermission(adminUserId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (module: string) => usersApi.grantModulePermission(adminUserId, module),
    onSuccess: () => qc.invalidateQueries({ queryKey: usersKeys.modulePermissions(adminUserId) }),
  });
}

export function useRevokeModulePermission(adminUserId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (module: string) => usersApi.revokeModulePermission(adminUserId, module),
    onSuccess: () => qc.invalidateQueries({ queryKey: usersKeys.modulePermissions(adminUserId) }),
  });
}

export function useGenerateClaimToken() {
  return useMutation({
    mutationFn: (userId: string) => usersApi.generateClaimToken(userId),
  });
}
