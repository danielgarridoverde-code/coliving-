import { apiClient } from '@/lib/api-client';
import type { NotificationItem } from '@/types/system';

export const notificationsApi = {
  list: (status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return apiClient.get<NotificationItem[]>(`/notifications${qs}`);
  },
  markRead: (id: string) => apiClient.patch<NotificationItem>(`/notifications/${id}/read`),
  send: (dto: { user_id: string; title: string; message?: string; priority?: string }) =>
    apiClient.post<NotificationItem>('/notifications/send', dto),
  broadcast: (dto: { title: string; message?: string; priority?: string; property_id?: string }) =>
    apiClient.post<{ sent: number }>('/notifications/broadcast', dto),
};
