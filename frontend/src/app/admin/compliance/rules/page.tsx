'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useRules, useCreateRule } from '@/features/compliance/hooks';
import { ApiError } from '@/lib/api-client';

const ruleSchema = z.object({
  type: z.string().min(1, 'Type is required'),
  description: z.string().min(1, 'Description is required'),
});

type RuleForm = z.infer<typeof ruleSchema>;

function CreateRuleDialog() {
  const [open, setOpen] = useState(false);
  const createRule = useCreateRule();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RuleForm>({ resolver: zodResolver(ruleSchema) });

  const onSubmit = (values: RuleForm) => {
    createRule.mutate(values, {
      onSuccess: () => {
        reset();
        setOpen(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          New Rule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Compliance Rule</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Input id="type" placeholder="e.g. QUIET_HOURS" {...register('type')} />
            {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} {...register('description')} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>
          {createRule.isError && (
            <p className="text-sm text-destructive">
              {createRule.error instanceof ApiError ? createRule.error.message : 'Failed to create rule'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createRule.isPending}>
              {createRule.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function RulesPage() {
  const { data, isLoading, isError, error, refetch } = useRules();

  return (
    <div>
      <PageHeader title="Reglas" description="Reglas de la casa referenciadas por avisos y penalizaciones" actions={<CreateRuleDialog />} />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title="Sin reglas definidas" description="Las reglas de la casa aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((rule) => (
            <div key={rule.id} style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)', display:'flex', alignItems:'flex-start', gap:12, transition:'background .15s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='#fff'}
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" style={{ color:'#1D1D1F' }} />
              <div style={{ minWidth:0 }}>
                <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{rule.type}</p>
                <p style={{ fontSize:12, color:'#8FA0B0', margin:'3px 0 0' }}>{rule.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
