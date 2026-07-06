import { apiClient } from '@/lib/api-client';
import type { User, UserSession, CreatableRole } from '@/types/users';

export interface ModulePermission {
  id: string;
  admin_user_id: string;
  module: string;
  granted_by: string;
  granted_at: string;
}

export const ADMIN_MODULES = [
  { key: 'compliance:warnings', label: 'Emitir Warnings', description: 'Puede registrar llamados de atención a residentes' },
  { key: 'compliance:strikes', label: 'Emitir Strikes', description: 'Puede emitir strikes (hasta provocar desalojo automático)' },
  { key: 'payments:confirm', label: 'Confirmar Pagos', description: 'Puede confirmar recibo manual de pagos y enviar comprobante' },
] as const;

export type AdminModuleKey = typeof ADMIN_MODULES[number]['key'];

export interface CreateUserInput {
  username?: string;
  email?: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  role: CreatableRole;
  pin: string;
}

export const usersApi = {
  listModulePermissions: (adminUserId: string) =>
    apiClient.get<ModulePermission[]>(`/admin-module-permissions?admin_user_id=${adminUserId}`),
  grantModulePermission: (adminUserId: string, module: string) =>
    apiClient.post<ModulePermission>('/admin-module-permissions', { admin_user_id: adminUserId, module }),
  revokeModulePermission: (adminUserId: string, module: string) =>
    apiClient.delete(`/admin-module-permissions`, { body: { admin_user_id: adminUserId, module } }),

  list: (role?: string) => {
    const qs = role ? `?role=${role}` : '';
    return apiClient.get<User[]>(`/users${qs}`);
  },
  create: (input: CreateUserInput) => apiClient.post<User>('/users', input),
  setStatus: (id: string, status: string) => apiClient.patch<{ id: string; status: string }>(`/users/${id}/status`, { status }),
  listSessions: (id: string) => apiClient.get<UserSession[]>(`/users/${id}/sessions`),
  generateClaimToken: (userId: string) =>
    apiClient.post<{ token: string; claim_url: string; email_sent: boolean }>(`/users/${userId}/claim-token`, {}),
};
