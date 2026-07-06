'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useSettings, useUpsertSetting } from '@/features/settings/hooks';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { Setting } from '@/types/system';
import { IntakeLinkSection } from './intake-link-section';

const COMPANY_SCOPE = 'COMPANY';

function isValidJson(value: string) {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

const settingSchema = z.object({
  key: z.string().min(1, 'Key is required'),
  value: z.string().refine(isValidJson, 'Must be valid JSON'),
});

type SettingForm = z.infer<typeof settingSchema>;

function SettingDialog({ setting, trigger }: { setting?: Setting; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const upsertSetting = useUpsertSetting();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingForm>({
    resolver: zodResolver(settingSchema),
    defaultValues: {
      key: setting?.key ?? '',
      value: JSON.stringify(setting?.value ?? {}, null, 2),
    },
  });

  const onSubmit = (values: SettingForm) => {
    upsertSetting.mutate(
      {
        scope_type: COMPANY_SCOPE,
        key: values.key,
        value: JSON.parse(values.value),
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
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{setting ? 'Edit Setting' : 'New Setting'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="key">Key</Label>
            <Input id="key" className="font-mono" disabled={!!setting} {...register('key')} />
            {errors.key && <p className="text-sm text-destructive">{errors.key.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="value">Value (JSON)</Label>
            <Textarea id="value" rows={8} className="font-mono text-sm" {...register('value')} />
            {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
          </div>
          {upsertSetting.isError && (
            <p className="text-sm text-destructive">
              {upsertSetting.error instanceof ApiError ? upsertSetting.error.message : 'Failed to save setting'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={upsertSetting.isPending}>
              {upsertSetting.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SettingsPage() {
  const { data, isLoading, isError, error, refetch } = useSettings(COMPANY_SCOPE);

  return (
    <div>
      <PageHeader
        title="Configuración"
        description="Valores de configuración de la empresa"
        actions={
          <SettingDialog
            trigger={
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" />
                New Setting
              </Button>
            }
          />
        }
      />

      <IntakeLinkSection />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title="Sin configuración" description="Los valores de configuración de la empresa aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {data.map((setting) => (
            <div key={setting.id} style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginBottom:8 }}>
                <p style={{ fontFamily:'monospace', fontSize:13, fontWeight:600, color:'#1D1D1F', margin:0 }}>{setting.key}</p>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span style={{ fontSize:11, color:'#8FA0B0' }}>Actualizado {formatDate(setting.updated_at)}</span>
                  <SettingDialog
                    setting={setting}
                    trigger={
                      <Button size="sm" variant="outline">
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        Edit
                      </Button>
                    }
                  />
                </div>
              </div>
              <pre className="max-h-40 overflow-auto rounded-md bg-muted p-2 text-xs">{JSON.stringify(setting.value, null, 2)}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
