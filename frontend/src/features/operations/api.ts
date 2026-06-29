import { apiClient } from '@/lib/api-client';
import type { MaintenanceOrder, Ticket } from '@/types/domain';

export const TICKET_CATEGORIES = [
  'TRASH',
  'BATHROOM',
  'KITCHEN_DIRTY',
  'KITCHEN_OCCUPIED',
  'HOT',
  'COLD',
  'DAMAGE_ROOM',
  'DAMAGE_COMMON',
  'OTHER',
] as const;

export const TICKET_STATUSES = ['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;

export interface CreateTicketInput {
  property_id?: string;
  room_id?: string;
  place_id?: string;
  resident_id?: string;
  category: string;
  priority?: string;
  description?: string;
}

export interface CreateMaintenanceOrderInput {
  responsible?: string;
  cost?: number;
  scheduled_date?: string;
}

export const operationsApi = {
  listTickets: (status?: string, propertyId?: string, limit = 200, offset = 0, roomId?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (propertyId) params.set('property_id', propertyId);
    if (roomId) params.set('room_id', roomId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Ticket[]; total: number }>(`/tickets?${params}`);
  },
  createTicket: (input: CreateTicketInput) => apiClient.post<Ticket>('/tickets', input),
  setTicketStatus: (id: string, status: string) => apiClient.patch<Ticket>(`/tickets/${id}/status`, { status }),

  listMaintenanceOrders: (status?: string, roomId?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (roomId) params.set('room_id', roomId);
    const qs = params.toString();
    return apiClient.get<MaintenanceOrder[]>(`/maintenance-orders${qs ? `?${qs}` : ''}`);
  },
  createMaintenanceOrder: (ticketId: string, input: CreateMaintenanceOrderInput) =>
    apiClient.post<MaintenanceOrder>(`/tickets/${ticketId}/maintenance-orders`, input),
  completeMaintenanceOrder: (id: string) => apiClient.patch<MaintenanceOrder>(`/maintenance-orders/${id}/complete`),
};
