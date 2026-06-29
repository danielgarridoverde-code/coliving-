import { apiClient } from '@/lib/api-client';
import type { LoginPayload, LoginResponse } from '@/types/auth';

export function login(payload: LoginPayload) {
  return apiClient.post<LoginResponse>('/auth/login', payload, { unauthenticated: true });
}

export function logout() {
  return apiClient.post<{ ok: boolean }>('/auth/logout');
}
