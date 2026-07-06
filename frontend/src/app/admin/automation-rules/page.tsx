'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useAutomationRules, useCreateAutomationRule, useSetRuleActive, useWorkflowInstances } from '@/features/automation/hooks';
import { TRIGGER_TYPES } from '@/features/automation/api';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { AutomationRule } from '@/types/system';

function isValidJson(value: string) {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

const ruleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  trigger_type: z.enum(TRIGGER_TYPES),
  trigger_definition: z.string().refine(isValidJson, 'Must be valid JSON'),
  action_sequence: z.string().refine(isValidJson, 'Must be valid JSON'),
});

type RuleForm = z.infer<typeof ruleSchema>;

function CreateRuleDialog() {
  const [open, setOpen] = useState(false);
  const createRule = useCreateAutomationRule();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RuleForm>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      trigger_type: 'EVENT',
      trigger_definition: '{\n  "event": "ExampleEvent"\n}',
      action_sequence: '[\n  {"then": "send_notification", "channel": ["APP"]}\n]',
    },
  });

  const onSubmit = (values: RuleForm) => {
    createRule.mutate(
      {
        name: values.name,
        trigger_type: values.trigger_type,
        trigger_definition: JSON.parse(values.trigger_definition),
        action_sequence: JSON.parse(values.action_sequence),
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
          New Rule
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New Automation Rule</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" {...register('name')} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Trigger Type</Label>
              <Select value={watch('trigger_type')} onValueChange={(v) => setValue('trigger_type', v as RuleForm['trigger_type'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGER_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="trigger_definition">Trigger Definition (JSON)</Label>
            <Textarea id="trigger_definition" rows={3} className="font-mono text-sm" {...register('trigger_definition')} />
            {errors.trigger_definition && <p className="text-sm text-destructive">{errors.trigger_definition.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="action_sequence">Action Sequence (JSON)</Label>
            <Textarea id="action_sequence" rows={5} className="font-mono text-sm" {...register('action_sequence')} />
            {errors.action_sequence && <p className="text-sm text-destructive">{errors.action_sequence.message}</p>}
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

function RuleCard({ rule }: { rule: AutomationRule }) {
  const setActive = useSetRuleActive();

  return (
    <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:10 }}>
        <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{rule.name}</p>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <StatusBadge status={rule.trigger_type} />
          <StatusBadge status={rule.active ? 'ACTIVE' : 'INACTIVE'} />
        </div>
      </div>
      <div style={{ display:'grid', gap:8, gridTemplateColumns:'1fr 1fr', fontSize:12 }}>
        <div>
          <p style={{ marginBottom:4, color:'#8FA0B0', fontSize:11 }}>Trigger</p>
          <pre className="max-h-24 overflow-auto rounded-md bg-muted p-2" style={{ fontSize:11 }}>{JSON.stringify(rule.trigger_definition, null, 2)}</pre>
        </div>
        <div>
          <p style={{ marginBottom:4, color:'#8FA0B0', fontSize:11 }}>Actions</p>
          <pre className="max-h-24 overflow-auto rounded-md bg-muted p-2" style={{ fontSize:11 }}>{JSON.stringify(rule.action_sequence, null, 2)}</pre>
        </div>
      </div>
      <div style={{ marginTop:10 }}>
        <Button
          size="sm"
          variant="outline"
          disabled={setActive.isPending}
          onClick={() => setActive.mutate({ id: rule.id, active: !rule.active })}
        >
          {rule.active ? 'Deactivate' : 'Activate'}
        </Button>
      </div>
    </div>
  );
}

function WorkflowInstancesList() {
  const { data, isLoading, isError, error, refetch } = useWorkflowInstances();

  if (isLoading) return <ListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return <EmptyState title="Sin ejecuciones" description="Las ejecuciones de reglas de automatización aparecerán aquí." />;
  }

  return (
    <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
      {data.map((instance) => (
        <div key={instance.id}
          style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, transition:'background .15s' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
        >
          <div style={{ minWidth:0 }}>
            <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {instance.related_entity_type ?? 'Workflow'}
              {instance.related_entity_id ? ` · ${instance.related_entity_id}` : ''}
            </p>
            <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>
              Iniciado {formatDate(instance.started_at)}
              {instance.current_step ? ` · Paso: ${instance.current_step}` : ''}
            </p>
          </div>
          <StatusBadge status={instance.status} />
        </div>
      ))}
    </div>
  );
}

export default function AutomationRulesPage() {
  const [tab, setTab] = useState('rules');
  const { data, isLoading, isError, error, refetch } = useAutomationRules();

  return (
    <div>
      <PageHeader title="Reglas de Automatización" description="Automatización de flujos de trabajo por eventos y horarios" actions={<CreateRuleDialog />} />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="rules">Rules</TabsTrigger>
          <TabsTrigger value="runs">Recent Runs</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === 'rules' && (
        <>
          {isLoading && <ListSkeleton />}
          {isError && <ErrorState error={error} onRetry={() => refetch()} />}
          {!isLoading && !isError && data?.length === 0 && (
            <EmptyState title="Sin reglas" description="Las reglas de automatización aparecerán aquí." />
          )}
          {!isLoading && !isError && data && data.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.map((rule) => (
                <RuleCard key={rule.id} rule={rule} />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'runs' && <WorkflowInstancesList />}
    </div>
  );
}
