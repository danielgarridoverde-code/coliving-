import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { operationsApi, type CreateMaintenanceOrderInput, type CreateTicketInput } from './api';

export const operationsKeys = {
  tickets: (status?: string, propertyId?: string) => ['tickets', { status, propertyId }] as const,
  maintenanceOrders: (status?: string) => ['maintenance-orders', { status }] as const,
};

export function useTickets(status?: string, propertyId?: string, roomId?: string) {
  return useQuery({
    queryKey: [...operationsKeys.tickets(status, propertyId), roomId],
    queryFn: () => operationsApi.listTickets(status, propertyId, 200, 0, roomId),
    select: (d) => d.data,
  });
}

export function useTicketsPaged(status: string | undefined, propertyId: string | undefined, limit: number, offset: number) {
  return useQuery({
    queryKey: ['tickets', 'paged', status, propertyId, limit, offset] as const,
    queryFn: () => operationsApi.listTickets(status, propertyId, limit, offset),
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => operationsApi.createTicket(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
  });
}

export function useSetTicketStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => operationsApi.setTicketStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
  });
}

export function useMaintenanceOrders(status?: string, roomId?: string) {
  return useQuery({
    queryKey: [...operationsKeys.maintenanceOrders(status), roomId],
    queryFn: () => operationsApi.listMaintenanceOrders(status, roomId),
  });
}

export function useCreateMaintenanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, input }: { ticketId: string; input: CreateMaintenanceOrderInput }) =>
      operationsApi.createMaintenanceOrder(ticketId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tickets'] });
      qc.invalidateQueries({ queryKey: ['maintenance-orders'] });
    },
  });
}

export function useCompleteMaintenanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => operationsApi.completeMaintenanceOrder(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance-orders'] });
      qc.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
}
