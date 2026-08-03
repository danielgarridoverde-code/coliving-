import { useMutation, useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import {
  propertiesApi,
  type CreatePropertyInput,
  type CreateRoomInput,
  type RoomInventoryItem,
  type RoomEvent,
  type UpdatePropertyInput,
  type UpdateRoomInput,
} from './api';

export const propertyKeys = {
  all: ['properties'] as const,
  detail: (id: string) => ['properties', id] as const,
  rooms: (propertyId?: string) => ['rooms', { propertyId }] as const,
  room: (id: string) => ['rooms', 'detail', id] as const,
  sharedResources: (propertyId?: string) => ['shared-resources', { propertyId }] as const,
  exclusiveResources: (roomId: string) => ['exclusive-resources', roomId] as const,
  places: (propertyId?: string, placeType?: string) => ['places', { propertyId, placeType }] as const,
};

export function useProperties() {
  return useQuery({ queryKey: propertyKeys.all, queryFn: propertiesApi.list });
}

export function useProperty(id: string) {
  return useQuery({ queryKey: propertyKeys.detail(id), queryFn: () => propertiesApi.get(id), enabled: !!id });
}

export function useCreateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePropertyInput) => propertiesApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: propertyKeys.all }),
  });
}

export function useUpdateProperty(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePropertyInput) => propertiesApi.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: propertyKeys.detail(id) });
      qc.invalidateQueries({ queryKey: propertyKeys.all });
    },
  });
}

export function useRooms(propertyId?: string, status?: string) {
  return useQuery({
    queryKey: [...propertyKeys.rooms(propertyId), status],
    queryFn: () => propertiesApi.listRooms(propertyId, status),
    enabled: !!propertyId,
  });
}

/**
 * Habitaciones disponibles de TODA la empresa (sin exigir propiedad).
 * Existe porque useRooms está deshabilitado sin propertyId, lo que dejaba
 * vacíos los selectores de "asignar habitación" cuando no había propiedad.
 */
export function useAvailableRooms() {
  return useQuery({
    queryKey: [...propertyKeys.rooms(undefined), 'AVAILABLE', 'company'],
    queryFn: () => propertiesApi.listRooms(undefined, 'AVAILABLE'),
  });
}

export function useAllRooms() {
  const { data: properties = [], isLoading: propsLoading } = useProperties();
  const queries = useQueries({
    queries: properties.map(p => ({
      queryKey: propertyKeys.rooms(p.id),
      queryFn: () => propertiesApi.listRooms(p.id),
    })),
  });
  return {
    data: queries.flatMap(q => q.data ?? []) as import('@/types/domain').Room[],
    isLoading: propsLoading || queries.some(q => q.isLoading),
    isError: queries.some(q => q.isError),
  };
}

export function useRoom(id: string) {
  return useQuery({ queryKey: propertyKeys.room(id), queryFn: () => propertiesApi.getRoom(id), enabled: !!id });
}

export function useCreateRoom(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRoomInput) => propertiesApi.createRoom(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: propertyKeys.rooms(propertyId) }),
  });
}

export function useUpdateRoom(id: string, propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateRoomInput) => propertiesApi.updateRoom(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: propertyKeys.room(id) });
      qc.invalidateQueries({ queryKey: propertyKeys.rooms(propertyId) });
    },
  });
}

export function useSharedResources(propertyId?: string) {
  return useQuery({
    queryKey: propertyKeys.sharedResources(propertyId),
    queryFn: () => propertiesApi.listSharedResources(propertyId),
    enabled: !!propertyId,
  });
}

export function useExclusiveResources(roomId: string) {
  return useQuery({
    queryKey: propertyKeys.exclusiveResources(roomId),
    queryFn: () => propertiesApi.listExclusiveResources(roomId),
    enabled: !!roomId,
  });
}

export function usePlaces(propertyId?: string, placeType?: string) {
  return useQuery({
    queryKey: propertyKeys.places(propertyId, placeType),
    queryFn: () => propertiesApi.listPlaces(propertyId, placeType),
    enabled: !!propertyId,
  });
}

// ─── Room profile hooks ────────────────────────────────────────────────────────

export function usePropertyAnalytics(propertyId: string) {
  return useQuery({
    queryKey: ['property-analytics', propertyId],
    queryFn: () => propertiesApi.getPropertyAnalytics(propertyId),
    enabled: !!propertyId,
    staleTime: 60_000,
  });
}

export function useRoomHistory(roomId: string) {
  return useQuery({
    queryKey: ['room-history', roomId],
    queryFn: () => propertiesApi.getRoomHistory(roomId),
    enabled: !!roomId,
  });
}

export function useRoomInventory(roomId: string) {
  return useQuery({
    queryKey: ['room-inventory', roomId],
    queryFn: () => propertiesApi.listInventory(roomId),
    enabled: !!roomId,
  });
}

export function useAddInventoryItem(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Omit<RoomInventoryItem, 'id' | 'room_id' | 'created_at' | 'updated_at'>) =>
      propertiesApi.addInventoryItem(roomId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-inventory', roomId] }),
  });
}

export function useUpdateInventoryItem(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, dto }: { itemId: string; dto: Partial<RoomInventoryItem> }) =>
      propertiesApi.updateInventoryItem(roomId, itemId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-inventory', roomId] }),
  });
}

export function useDeleteInventoryItem(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => propertiesApi.deleteInventoryItem(roomId, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-inventory', roomId] }),
  });
}

export function useRoomEvents(roomId: string) {
  return useQuery({
    queryKey: ['room-events', roomId],
    queryFn: () => propertiesApi.listRoomEvents(roomId),
    enabled: !!roomId,
  });
}

export function useAddRoomEvent(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Omit<RoomEvent, 'id' | 'room_id' | 'created_at'>) =>
      propertiesApi.addRoomEvent(roomId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-events', roomId] }),
  });
}

export function useDeleteRoomEvent(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => propertiesApi.deleteRoomEvent(roomId, eventId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-events', roomId] }),
  });
}

export function useCreateHistoricalContract(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: { first_name: string; last_name: string; start_date: string; end_date: string; monthly_rent: number }) =>
      propertiesApi.createHistoricalContract(roomId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-history', roomId] }),
  });
}

export function useMonthDetail(propertyId: string, yr: number | null, mo: number | null) {
  return useQuery({
    queryKey: ['month-detail', propertyId, yr, mo],
    queryFn: () => propertiesApi.getMonthDetail(propertyId, yr!, mo!),
    enabled: !!propertyId && yr !== null && mo !== null,
  });
}

export function useDeleteRoomContract(roomId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contractId: string) => propertiesApi.deleteRoomContract(roomId, contractId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-history', roomId] }),
  });
}
