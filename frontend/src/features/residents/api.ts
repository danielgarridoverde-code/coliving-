import { apiClient } from '@/lib/api-client';
import type { AuditLogEntry, EmergencyContact, Resident, ResidentDocument, ResidentProfile, Vehicle } from '@/types/domain';

export const RESIDENT_DOCUMENT_CATEGORIES = [
  'GOVERNMENT_ID',
  'PASSPORT',
  'VISA',
  'PROOF_OF_INCOME',
  'INSURANCE',
  'EMERGENCY_DOCUMENTATION',
  'UNCATEGORIZED',
] as const;

export interface EmergencyContactInput {
  name: string;
  phone: string;
  relationship?: string;
  is_primary?: boolean;
}

export interface VehicleInput {
  make?: string;
  model?: string;
  color?: string;
  license_plate?: string;
}

export interface UploadDocumentInput {
  file_name?: string;
  file_url: string;
  file_type?: string;
  category?: string;
}

export interface ResidentVisit {
  id: string;
  resident_id: string;
  visitor_name: string;
  phone?: string | null;
  vehicle?: string | null;
  plate?: string | null;
  scheduled_at: string;
  scheduled_end_at?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  rejected_reason?: string | null;
  checkin_at?: string | null;
  checkout_at?: string | null;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'REGISTERED' | 'ARRIVED' | 'DEPARTED' | 'CANCELLED' | string;
  first_name?: string | null;
  last_name?: string | null;
  room_name?: string | null;
  property_name?: string | null;
}

export interface CreateVisitInput {
  visitor_name: string;
  phone?: string;
  vehicle?: string;
  plate?: string;
  scheduled_at: string;
}

export interface CreateResidentInput {
  first_name: string;
  last_name: string;
  pin: string;
  email?: string;
  phone?: string;
  username?: string;
  birthday?: string;
  /** Si se envía, el residente queda ACTIVO y colocado en esta habitación. */
  room_id?: string;
  move_in_date?: string;
}

export interface QuickOnboardInput {
  first_name: string; last_name: string; email: string; phone?: string;
  legal_name?: string; legal_address?: string; id_type?: string; id_number?: string;
  room_id?: string; rent?: number; payment_day?: number; deposit?: number;
  duration_unit?: string; duration_qty?: number; start_date?: string; notes?: string;
}

export const residentsApi = {
  create: (dto: CreateResidentInput) =>
    apiClient.post<{ user: { id: string; email?: string }; resident: Resident }>('/residents', dto),
  /** Residente que ya vive aquí: admin llena info → contrato → email de activación. */
  quickOnboard: (dto: QuickOnboardInput) =>
    apiClient.post<{ id: string; onboarding_token: string; email: string }>('/residents/quick-onboard', dto),
  list: (status?: string, limit = 200, offset = 0, propertyId?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (propertyId) params.set('property_id', propertyId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Resident[]; total: number }>(`/residents?${params}`);
  },
  getProfile: (id: string) => apiClient.get<ResidentProfile>(`/residents/${id}`),
  getOwnProfile: () => apiClient.get<ResidentProfile>(`/residents/me`),

  listEmergencyContacts: (residentId: string) =>
    apiClient.get<EmergencyContact[]>(`/residents/${residentId}/emergency-contacts`),
  createEmergencyContact: (residentId: string, dto: EmergencyContactInput) =>
    apiClient.post<EmergencyContact>(`/residents/${residentId}/emergency-contacts`, dto),
  updateEmergencyContact: (residentId: string, contactId: string, dto: Partial<EmergencyContactInput>) =>
    apiClient.patch<EmergencyContact>(`/residents/${residentId}/emergency-contacts/${contactId}`, dto),
  deleteEmergencyContact: (residentId: string, contactId: string) =>
    apiClient.delete<{ id: string }>(`/residents/${residentId}/emergency-contacts/${contactId}`),

  listVehicles: (residentId: string) => apiClient.get<Vehicle[]>(`/residents/${residentId}/vehicles`),
  createVehicle: (residentId: string, dto: VehicleInput) =>
    apiClient.post<Vehicle>(`/residents/${residentId}/vehicles`, dto),
  updateVehicle: (residentId: string, vehicleId: string, dto: Partial<VehicleInput>) =>
    apiClient.patch<Vehicle>(`/residents/${residentId}/vehicles/${vehicleId}`, dto),
  deleteVehicle: (residentId: string, vehicleId: string) =>
    apiClient.delete<{ id: string }>(`/residents/${residentId}/vehicles/${vehicleId}`),

  listDocuments: (residentId: string) => apiClient.get<ResidentDocument[]>(`/residents/${residentId}/documents`),
  uploadDocument: (residentId: string, dto: UploadDocumentInput) =>
    apiClient.post<ResidentDocument>(`/residents/${residentId}/documents`, dto),

  getTimeline: (residentId: string) => apiClient.get<AuditLogEntry[]>(`/residents/${residentId}/timeline`),

  update: (residentId: string, dto: Partial<Pick<CreateResidentInput, 'first_name' | 'last_name' | 'phone' | 'email' | 'birthday'>> & { photo_url?: string | null }) =>
    apiClient.patch<Resident>(`/residents/${residentId}`, dto),
  deactivate: (residentId: string, reason?: string) =>
    apiClient.patch<Resident>(`/residents/${residentId}/deactivate`, { reason }),
  reactivate: (residentId: string) =>
    apiClient.patch<Resident>(`/residents/${residentId}/reactivate`, {}),
  remove: (residentId: string) =>
    apiClient.delete<Resident>(`/residents/${residentId}`),
  restore: (residentId: string) =>
    apiClient.patch<Resident>(`/residents/${residentId}/restore`, {}),
  listArchived: () => apiClient.get<Resident[]>(`/residents?archived=true`),
  changeRoom: (residentId: string, roomId: string) =>
    apiClient.patch<Resident>(`/residents/${residentId}/room`, { room_id: roomId }),

  listVisits: (residentId: string) => apiClient.get<ResidentVisit[]>(`/residents/${residentId}/visits`),
  listAllVisits: (date?: string, status?: string) => {
    const p = new URLSearchParams();
    if (date) p.set('date', date);
    if (status) p.set('status', status);
    const qs = p.toString();
    return apiClient.get<ResidentVisit[]>(`/visits${qs ? `?${qs}` : ''}`);
  },
  createVisit: (residentId: string, dto: CreateVisitInput) =>
    apiClient.post<ResidentVisit>(`/residents/${residentId}/visits`, dto),
  checkInVisit: (visitId: string) => apiClient.patch<ResidentVisit>(`/visits/${visitId}/checkin`, {}),
  checkOutVisit: (visitId: string) => apiClient.patch<ResidentVisit>(`/visits/${visitId}/checkout`, {}),
  search: (q: string) =>
    apiClient.get<{ id: string; first_name: string; last_name: string; status: string }[]>(
      `/residents/search?q=${encodeURIComponent(q)}`,
    ),
};
