import { apiClient } from '@/lib/api-client';
import type { ExclusiveResource, Place, Property, Room, SharedResource } from '@/types/domain';

export interface PropertyAnalyticsMonth {
  yr: number;
  mo: number;
  revenue: number;
  expenses: number;
  net: number;
  occupied: number;
  occupancyPct: number;
}

export interface PropertyAnalyticsYear {
  year: number;
  revenue: number;
  expenses: number;
  net: number;
  occupancyAvg: number;
}

export interface PropertyAnalytics {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  mrr: number;
  firstContractDate: string | null;
  totalRooms: number;
  byMonth: PropertyAnalyticsMonth[];
  byYear: PropertyAnalyticsYear[];
}

export interface RoomInventoryItem {
  id: string;
  room_id: string;
  category: 'FURNITURE' | 'ELECTRONICS' | 'FIXTURE' | 'APPLIANCE' | 'BEDDING' | 'OTHER';
  name: string;
  condition: 'NEW' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  quantity: number;
  notes?: string;
  added_at: string;
  created_at: string;
  updated_at: string;
}

export interface RoomEvent {
  id: string;
  room_id: string;
  event_type: 'PAINTING' | 'LOCK_CHANGE' | 'REPAIR' | 'CLEANING' | 'FURNITURE_CHANGE' | 'APPLIANCE_CHANGE' | 'INSPECTION' | 'OTHER';
  description: string;
  event_date: string;
  cost?: number;
  created_at: string;
}

export interface RoomHistoryContract {
  id: string;
  contract_number: string;
  status: string;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
  first_name: string;
  last_name: string;
  resident_id: string;
  user_id: string;
}

export interface RoomHistory {
  contracts: RoomHistoryContract[];
  totalRevenue: number;
  revenueByYear: Record<string, number>;
  revenueByMonth: { year: number; month: number; amount: number; contract_id: string }[];
  totalMonthsOccupied: number;
  totalContracts: number;
}

export interface MonthPayment {
  id: string;
  amount: number;
  payment_date: string;
  status: string;
  method: string;
  contract_number: string;
  room_name: string;
  resident: string;
}

export interface MonthExpense {
  id: string;
  vendor: string;
  amount: number;
  category: string;
  expense_date: string;
}

export interface MonthOccupancy {
  contract_id: string;
  resident_id: string;
  room_name: string;
  contract_number: string;
  status: string;
  start_date: string;
  end_date: string | null;
  monthly_rent: number;
  resident: string;
}

export interface MonthTicket {
  id: string;
  title: string | null;
  category: string;
  status: string;
  priority: string;
  created_at: string;
  room_name: string;
}

export interface PropertyMonthDetail {
  yr: number;
  mo: number;
  payments: MonthPayment[];
  expenses: MonthExpense[];
  occupancy: MonthOccupancy[];
  tickets: MonthTicket[];
}

export interface CreatePropertyInput {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
}

export interface UpdatePropertyInput extends Partial<CreatePropertyInput> {
  status?: string;
  photo_url?: string | null;
}

export interface CreateRoomInput {
  property_id: string;
  name: string;
  monthly_rent: number;
  deposit_amount: number;
  description?: string;
  sqm?: number;
  capacity?: number;
}

export interface UpdateRoomInput extends Partial<Omit<CreateRoomInput, 'property_id'>> {
  status?: string;
  photo_url?: string | null;
}

export const propertiesApi = {
  list: () => apiClient.get<Property[]>('/properties'),
  get: (id: string) => apiClient.get<Property>(`/properties/${id}`),
  create: (input: CreatePropertyInput) => apiClient.post<Property>('/properties', input),
  update: (id: string, input: UpdatePropertyInput) => apiClient.patch<Property>(`/properties/${id}`, input),

  listRooms: (propertyId?: string, status?: string) => {
    const params = new URLSearchParams();
    if (propertyId) params.set('property_id', propertyId);
    if (status) params.set('status', status);
    const qs = params.toString();
    return apiClient.get<Room[]>(`/rooms${qs ? `?${qs}` : ''}`);
  },
  getRoom: (id: string) => apiClient.get<Room>(`/rooms/${id}`),
  createRoom: (input: CreateRoomInput) => apiClient.post<Room>('/rooms', input),
  updateRoom: (id: string, input: UpdateRoomInput) => apiClient.patch<Room>(`/rooms/${id}`, input),

  listSharedResources: (propertyId?: string) => {
    const qs = propertyId ? `?property_id=${propertyId}` : '';
    return apiClient.get<SharedResource[]>(`/shared-resources${qs}`);
  },
  listExclusiveResources: (roomId: string) => apiClient.get<ExclusiveResource[]>(`/rooms/${roomId}/exclusive-resources`),

  listPlaces: (propertyId?: string, placeType?: string) => {
    const params = new URLSearchParams();
    if (propertyId) params.set('property_id', propertyId);
    if (placeType) params.set('place_type', placeType);
    const qs = params.toString();
    return apiClient.get<Place[]>(`/places${qs ? `?${qs}` : ''}`);
  },

  // ─── Room profile ────────────────────────────────────────────────────────────
  getRoomHistory: (roomId: string) => apiClient.get<RoomHistory>(`/rooms/${roomId}/history`),

  listInventory: (roomId: string) => apiClient.get<RoomInventoryItem[]>(`/rooms/${roomId}/inventory`),
  addInventoryItem: (roomId: string, dto: Omit<RoomInventoryItem, 'id' | 'room_id' | 'created_at' | 'updated_at'>) =>
    apiClient.post<RoomInventoryItem>(`/rooms/${roomId}/inventory`, dto),
  updateInventoryItem: (roomId: string, itemId: string, dto: Partial<RoomInventoryItem>) =>
    apiClient.patch<RoomInventoryItem>(`/rooms/${roomId}/inventory/${itemId}`, dto),
  deleteInventoryItem: (roomId: string, itemId: string) =>
    apiClient.delete<{ ok: boolean }>(`/rooms/${roomId}/inventory/${itemId}`),

  listRoomEvents: (roomId: string) => apiClient.get<RoomEvent[]>(`/rooms/${roomId}/events`),
  addRoomEvent: (roomId: string, dto: Omit<RoomEvent, 'id' | 'room_id' | 'created_at'>) =>
    apiClient.post<RoomEvent>(`/rooms/${roomId}/events`, dto),
  deleteRoomEvent: (roomId: string, eventId: string) =>
    apiClient.delete<{ ok: boolean }>(`/rooms/${roomId}/events/${eventId}`),

  createHistoricalContract: (
    roomId: string,
    dto: { first_name: string; last_name: string; start_date: string; end_date: string; monthly_rent: number },
  ) => apiClient.post(`/rooms/${roomId}/historical-contract`, dto),

  deleteRoomContract: (roomId: string, contractId: string) =>
    apiClient.delete<{ ok: boolean }>(`/rooms/${roomId}/contracts/${contractId}`),

  getPropertyAnalytics: (propertyId: string) =>
    apiClient.get<PropertyAnalytics>(`/properties/${propertyId}/analytics`),

  getMonthDetail: (propertyId: string, yr: number, mo: number) =>
    apiClient.get<PropertyMonthDetail>(`/properties/${propertyId}/months/${yr}/${mo}/detail`),
};
