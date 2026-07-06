import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { visitsApi } from './api';

export function useProspectSlots(propertyId: string) {
  return useQuery({
    queryKey: ['prospect-slots', propertyId],
    queryFn: () => visitsApi.listProspectSlots({ property_id: propertyId }),
    enabled: !!propertyId,
  });
}

export function useVisits(params?: { date?: string; status?: string; property_id?: string }) {
  return useQuery({
    queryKey: ['visits', params],
    queryFn: () => visitsApi.listAll(params),
    enabled: params?.property_id !== '',
  });
}

export function useApproveVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ visitId, dto }: { visitId: string; dto: { scheduled_end_at: string } }) =>
      visitsApi.approve(visitId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visits'] }),
  });
}

export function useRejectVisit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ visitId, dto }: { visitId: string; dto: { reason?: string } }) =>
      visitsApi.reject(visitId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visits'] }),
  });
}
