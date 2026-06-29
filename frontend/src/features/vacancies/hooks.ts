import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vacanciesApi } from './api';

export const vacancyKeys = {
  list: (status?: string, type?: string) => ['vacancies', { status, type }] as const,
};

export function useVacancies(status?: string, type?: string) {
  return useQuery({
    queryKey: vacancyKeys.list(status, type),
    queryFn: () => vacanciesApi.list(status, type),
  });
}

export function useInviteCandidates(vacancyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (topN?: number) => vacanciesApi.inviteCandidates(vacancyId, topN),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vacancies'] }),
  });
}

export function useReserveRoom(vacancyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (prospectId: string) => vacanciesApi.reserveRoom(vacancyId, prospectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vacancies'] });
      qc.invalidateQueries({ queryKey: ['prospects'] });
    },
  });
}
