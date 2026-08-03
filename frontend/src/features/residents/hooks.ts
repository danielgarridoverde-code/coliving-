import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import {
  residentsApi,
  type CreateResidentInput,
  type CreateVisitInput,
  type EmergencyContactInput,
  type UploadDocumentInput,
  type VehicleInput,
} from './api';
export type { ResidentVisit } from './api';

export const residentKeys = {
  all: (status?: string, propertyId?: string) => ['residents', { status, propertyId }] as const,
  detail: (id: string) => ['residents', id] as const,
  own: () => ['residents', 'me'] as const,
  emergencyContacts: (id: string) => ['residents', id, 'emergency-contacts'] as const,
  vehicles: (id: string) => ['residents', id, 'vehicles'] as const,
  documents: (id: string) => ['residents', id, 'documents'] as const,
  timeline: (id: string) => ['residents', id, 'timeline'] as const,
  visits: (id: string) => ['residents', id, 'visits'] as const,
};

export function useCreateResident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateResidentInput) => residentsApi.create(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.all() }),
  });
}

export function useQuickOnboard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: import('./api').QuickOnboardInput) => residentsApi.quickOnboard(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects'] }),
  });
}

export function useResidents(status?: string, propertyId?: string) {
  return useQuery({
    queryKey: residentKeys.all(status, propertyId),
    queryFn: () => residentsApi.list(status, 200, 0, propertyId),
    select: (d) => d.data,
  });
}

export function useResidentsPaged(status: string | undefined, limit: number, offset: number) {
  return useQuery({
    queryKey: ['residents', 'paged', status, limit, offset] as const,
    queryFn: () => residentsApi.list(status, limit, offset),
  });
}

export function useArchivedResidents(enabled = true) {
  return useQuery({
    queryKey: ['residents', 'archived'] as const,
    queryFn: () => residentsApi.listArchived(),
    enabled,
  });
}

export function useDeleteResident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (residentId: string) => residentsApi.remove(residentId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['residents'] }); },
  });
}

export function useRestoreResident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (residentId: string) => residentsApi.restore(residentId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['residents'] }); },
  });
}

export function useResidentProfile(id: string) {
  return useQuery({ queryKey: residentKeys.detail(id), queryFn: () => residentsApi.getProfile(id), enabled: !!id });
}

/** Resident-portal self-service "Expediente" — resolves the caller's own resident record. */
export function useOwnProfile() {
  return useQuery({ queryKey: residentKeys.own(), queryFn: () => residentsApi.getOwnProfile() });
}

export function useEmergencyContacts(residentId: string) {
  return useQuery({
    queryKey: residentKeys.emergencyContacts(residentId),
    queryFn: () => residentsApi.listEmergencyContacts(residentId),
    enabled: !!residentId,
  });
}

export function useCreateEmergencyContact(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: EmergencyContactInput) => residentsApi.createEmergencyContact(residentId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.emergencyContacts(residentId) }),
  });
}

export function useUpdateEmergencyContact(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, dto }: { contactId: string; dto: Partial<EmergencyContactInput> }) =>
      residentsApi.updateEmergencyContact(residentId, contactId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.emergencyContacts(residentId) }),
  });
}

export function useDeleteEmergencyContact(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contactId: string) => residentsApi.deleteEmergencyContact(residentId, contactId),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.emergencyContacts(residentId) }),
  });
}

export function useVehicles(residentId: string) {
  return useQuery({
    queryKey: residentKeys.vehicles(residentId),
    queryFn: () => residentsApi.listVehicles(residentId),
    enabled: !!residentId,
  });
}

export function useCreateVehicle(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: VehicleInput) => residentsApi.createVehicle(residentId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.vehicles(residentId) }),
  });
}

export function useUpdateVehicle(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ vehicleId, dto }: { vehicleId: string; dto: Partial<VehicleInput> }) =>
      residentsApi.updateVehicle(residentId, vehicleId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.vehicles(residentId) }),
  });
}

export function useDeleteVehicle(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vehicleId: string) => residentsApi.deleteVehicle(residentId, vehicleId),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.vehicles(residentId) }),
  });
}

export function useDocuments(residentId: string) {
  return useQuery({
    queryKey: residentKeys.documents(residentId),
    queryFn: () => residentsApi.listDocuments(residentId),
    enabled: !!residentId,
  });
}

export function useUploadDocument(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UploadDocumentInput) => residentsApi.uploadDocument(residentId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.documents(residentId) }),
  });
}

export function useResidentTimeline(residentId: string) {
  return useQuery({
    queryKey: residentKeys.timeline(residentId),
    queryFn: () => residentsApi.getTimeline(residentId),
    enabled: !!residentId,
  });
}

export function useResidentVisits(residentId: string) {
  return useQuery({
    queryKey: residentKeys.visits(residentId),
    queryFn: () => residentsApi.listVisits(residentId),
    enabled: !!residentId,
  });
}

export function useCreateResidentVisit(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateVisitInput) => residentsApi.createVisit(residentId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.visits(residentId) }),
  });
}

export function useCheckInVisit(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visitId: string) => residentsApi.checkInVisit(visitId),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.visits(residentId) }),
  });
}

export function useCheckOutVisit(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visitId: string) => residentsApi.checkOutVisit(visitId),
    onSuccess: () => qc.invalidateQueries({ queryKey: residentKeys.visits(residentId) }),
  });
}

export const allVisitsKeys = {
  list: (date?: string, status?: string) => ['visits', 'all', { date, status }] as const,
};

export function useAllVisits(date?: string, status?: string) {
  return useQuery({
    queryKey: allVisitsKeys.list(date, status),
    queryFn: () => residentsApi.listAllVisits(date, status),
  });
}

export function useAdminCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visitId: string) => residentsApi.checkInVisit(visitId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visits', 'all'] }),
  });
}

export function useAdminCheckOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visitId: string) => residentsApi.checkOutVisit(visitId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visits', 'all'] }),
  });
}

export function useDeactivateResident(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => residentsApi.deactivate(residentId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: residentKeys.detail(residentId) });
      qc.invalidateQueries({ queryKey: residentKeys.all() });
    },
  });
}

export function useReactivateResident(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => residentsApi.reactivate(residentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: residentKeys.detail(residentId) });
      qc.invalidateQueries({ queryKey: residentKeys.all() });
    },
  });
}

export function useChangeRoom(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roomId: string) => residentsApi.changeRoom(residentId, roomId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: residentKeys.detail(residentId) });
    },
  });
}

export function useUpdateResident(residentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof residentsApi.update>[1]) => residentsApi.update(residentId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: residentKeys.detail(residentId) });
    },
  });
}

export function useResidentSearch(q: string) {
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  return useQuery({
    queryKey: ['residents', 'search', debounced],
    queryFn: () => residentsApi.search(debounced),
    enabled: debounced.trim().length >= 1,
    staleTime: 30_000,
  });
}
