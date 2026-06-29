import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { filesApi, type UploadFileInput } from './api';

export const filesKeys = {
  list: (entityType: string, entityId: string) => ['files', { entityType, entityId }] as const,
};

export function useFiles(entityType: string, entityId: string) {
  return useQuery({
    queryKey: filesKeys.list(entityType, entityId),
    queryFn: () => filesApi.list(entityType, entityId),
    enabled: !!entityType && !!entityId,
  });
}

export function useUploadFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UploadFileInput) => filesApi.upload(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['files'] }),
  });
}

export function useUploadMultipart(entityType: string, entityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => filesApi.uploadMultipart(entityType, entityId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: filesKeys.list(entityType, entityId) }),
  });
}
