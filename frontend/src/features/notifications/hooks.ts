import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from './api';

export const notificationsKeys = {
  list: (status?: string) => ['notifications', { status }] as const,
};

export function useNotifications(status?: string) {
  return useQuery({
    queryKey: notificationsKeys.list(status),
    queryFn: () => notificationsApi.list(status),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useSendNotification() {
  return useMutation({
    mutationFn: (dto: { user_id: string; title: string; message?: string; priority?: string }) =>
      notificationsApi.send(dto),
  });
}

export function useBroadcastNotification() {
  return useMutation({
    mutationFn: (dto: { title: string; message?: string; priority?: string; property_id?: string }) =>
      notificationsApi.broadcast(dto),
  });
}
