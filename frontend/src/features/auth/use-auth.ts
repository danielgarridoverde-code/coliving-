'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { login as loginRequest, logout as logoutRequest } from './api';
import { useAuthStore, homeRouteForRole } from '@/lib/auth-store';
import type { LoginPayload } from '@/types/auth';

export function useLogin() {
  const router = useRouter();
  const setToken = useAuthStore((s) => s.setToken);

  return useMutation({
    mutationFn: (payload: LoginPayload) => loginRequest(payload),
    onSuccess: ({ access_token }) => {
      setToken(access_token);
      const user = useAuthStore.getState().user;
      const route = homeRouteForRole(user?.role);
      window.location.href = route;
    },
    onError: (err) => {
      console.error('[Login error]', err);
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const logoutLocal = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: () => logoutRequest(),
    onSettled: () => {
      logoutLocal();
      router.replace('/login');
    },
  });
}
