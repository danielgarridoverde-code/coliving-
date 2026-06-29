'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, FileText, ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useFiles, useUploadFile } from '@/features/files/hooks';
import { FILE_ENTITY_TYPES } from '@/features/files/api';
import { useProperties } from '@/features/properties/hooks';
import { useResidents } from '@/features/residents/hooks';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';

const fileSchema = z.object({
  file_name: z.string().optional(),
  file_url: z.string().min(1, 'URL is required'),
  file_type: z.string().optional(),
});

type FileForm = z.infer<typeof fileSchema>;

function UploadFileDialog({ entityType, entityId }: { entityType: string; entityId: string }) {
  const [open, setOpen] = useState(false);
  const uploadFile = useUploadFile();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FileForm>({
    resolver: zodResolver(fileSchema),
  });

  const onSubmit = (values: FileForm) => {
    uploadFile.mutate(
      {
        entity_type: entityType,
        entity_id: entityId,
        file_name: values.file_name || undefined,
        file_url: values.file_url,
        file_type: values.file_type || undefined,
      },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add File
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add File</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="file_name">Name (optional)</Label>
            <Input id="file_name" {...register('file_name')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="file_url">URL</Label>
            <Input id="file_url" placeholder="https://…" {...register('file_url')} />
            {errors.file_url && <p className="text-sm text-destructive">{errors.file_url.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="file_type">Type (optional)</Label>
            <Input id="file_type" placeholder="application/pdf" {...register('file_type')} />
          </div>
          {uploadFile.isError && (
            <p className="text-sm text-destructive">
              {uploadFile.error instanceof ApiError ? uploadFile.error.message : 'Failed to add file'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={uploadFile.isPending}>
              {uploadFile.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function FilesPage() {
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const { data: properties } = useProperties();
  const { data: residents } = useResidents();
  const { data, isLoading, isError, error, refetch } = useFiles(entityType, entityId);

  const propertyOptions = properties?.map((p) => ({ id: p.id, label: p.name })) ?? [];
  const residentOptions = residents?.map((r) => ({ id: r.id, label: `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() || r.id })) ?? [];
  const entityOptions = entityType === 'PROPERTY' ? propertyOptions : entityType === 'RESIDENT' ? residentOptions : [];

  return (
    <div>
      <PageHeader
        title="Archivos"
        description="Documentos y archivos adjuntos a propiedades y residentes"
        actions={entityType && entityId ? <UploadFileDialog entityType={entityType} entityId={entityId} /> : undefined}
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="w-48">
          <Select
            value={entityType}
            onValueChange={(v) => {
              setEntityType(v);
              setEntityId('');
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Tipo de entidad" />
            </SelectTrigger>
            <SelectContent>
              {FILE_ENTITY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-64">
          <Select value={entityId} onValueChange={setEntityId} disabled={!entityType}>
            <SelectTrigger>
              <SelectValue placeholder={entityType ? `Seleccionar ${entityType.toLowerCase() === 'property' ? 'propiedad' : 'residente'}` : 'Seleccionar tipo primero'} />
            </SelectTrigger>
            <SelectContent>
              {entityOptions.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {(!entityType || !entityId) && (
        <EmptyState title="Selecciona una entidad" description="Elige un tipo de entidad arriba para ver sus archivos." />
      )}

      {entityType && entityId && isLoading && <ListSkeleton />}
      {entityType && entityId && isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {entityType && entityId && !isLoading && !isError && data?.length === 0 && (
        <EmptyState title="Sin archivos" description="Los archivos adjuntos a esta entidad aparecerán aquí." />
      )}

      {entityType && entityId && !isLoading && !isError && data && data.length > 0 && (
        <div className="space-y-2">
          {data.map((f) => (
            <Card key={f.id}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{f.file_name ?? f.file_url}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(f.uploaded_at)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {f.file_type && <Badge variant="outline">{f.file_type}</Badge>}
                  <a href={f.file_url} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
