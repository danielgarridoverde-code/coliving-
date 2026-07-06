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
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
          {data.map((f) => (
            <div key={f.id}
              style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, transition:'background .15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
            >
              <div style={{ display:'flex', alignItems:'center', gap:12, minWidth:0 }}>
                <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <FileText className="h-4 w-4" style={{ color:'#1D1D1F' }} />
                </div>
                <div style={{ minWidth:0 }}>
                  <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.file_name ?? f.file_url}</p>
                  <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>{formatDate(f.uploaded_at)}</p>
                </div>
              </div>
              <div style={{ display:'flex', flexShrink:0, alignItems:'center', gap:8 }}>
                {f.file_type && <Badge variant="outline">{f.file_type}</Badge>}
                <a href={f.file_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
