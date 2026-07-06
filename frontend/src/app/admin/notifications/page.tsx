'use client';

import { useState } from 'react';
import { Bell, Megaphone, CheckCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { useNotifications, useMarkNotificationRead, useBroadcastNotification } from '@/features/notifications/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatDate } from '@/lib/utils';

const STATUSES = ['ALL', 'PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED'] as const;

export default function NotificationsPage() {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUSES)[number]>('ALL');
  const { data, isLoading, isError, error, refetch } = useNotifications(statusFilter === 'ALL' ? undefined : statusFilter);
  const markRead = useMarkNotificationRead();
  const broadcast = useBroadcastNotification();
  const propertiesQuery = useProperties();

  const [bTitle, setBTitle] = useState('');
  const [bMessage, setBMessage] = useState('');
  const [bPriority, setBPriority] = useState('MEDIUM');
  const [bPropertyId, setBPropertyId] = useState('');
  const [broadcastResult, setBroadcastResult] = useState<number | null>(null);

  const handleBroadcast = () => {
    broadcast.mutate(
      {
        title: bTitle,
        message: bMessage || undefined,
        priority: bPriority,
        property_id: bPropertyId || undefined,
      },
      {
        onSuccess: (res) => {
          setBroadcastResult(res.sent);
          setBTitle('');
          setBMessage('');
          setBPropertyId('');
          setBPriority('MEDIUM');
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Notificaciones" description="Envía avisos masivos y revisa tus notificaciones" />

      {/* ── Broadcast panel ────────────────────────────────── */}
      <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', boxShadow:'0 2px 16px rgba(0,0,0,.06)', overflow:'hidden' }}>
        <div style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <Megaphone className="h-4 w-4" style={{ color:'#1D1D1F' }} />
            <p style={{ fontSize:14, fontWeight:600, color:'#1D1D1F', margin:0 }}>Enviar aviso masivo</p>
          </div>
        </div>
        <div style={{ padding:'14px 16px' }} className="space-y-3">
          {broadcastResult !== null && (
            <div className="flex items-center gap-2 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
              <CheckCheck className="h-4 w-4 shrink-0" />
              Aviso enviado a {broadcastResult} residente{broadcastResult !== 1 ? 's' : ''}.
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input
                value={bTitle}
                onChange={e => setBTitle(e.target.value)}
                placeholder="ej. Mantenimiento de agua el martes"
              />
            </div>
            <div className="space-y-1">
              <Label>Propiedad (opcional)</Label>
              <Select value={bPropertyId} onValueChange={setBPropertyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas las propiedades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas las propiedades</SelectItem>
                  {propertiesQuery.data?.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Mensaje (opcional)</Label>
            <Textarea
              value={bMessage}
              onChange={e => setBMessage(e.target.value)}
              placeholder="Detalle adicional del aviso..."
              rows={2}
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="space-y-1">
              <Label>Prioridad</Label>
              <Select value={bPriority} onValueChange={setBPriority}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Baja</SelectItem>
                  <SelectItem value="MEDIUM">Media</SelectItem>
                  <SelectItem value="HIGH">Alta</SelectItem>
                  <SelectItem value="CRITICAL">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="mt-5"
              disabled={!bTitle.trim() || broadcast.isPending}
              onClick={handleBroadcast}
            >
              <Megaphone className="mr-1.5 h-4 w-4" />
              {broadcast.isPending ? 'Enviando…' : 'Enviar aviso'}
            </Button>
          </div>
        </div>
      </div>

      {/* ── My notifications ──────────────────────────────── */}
      <div>
        <p style={{ fontSize:13, fontWeight:600, color:'#8FA0B0', marginBottom:12 }}>Mis notificaciones</p>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as (typeof STATUSES)[number])} className="mb-4">
          <TabsList>
            {STATUSES.map((s) => (
              <TabsTrigger key={s} value={s}>
                {s}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {isLoading && <ListSkeleton />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isLoading && !isError && data?.length === 0 && (
          <EmptyState title="Sin notificaciones" description="Las notificaciones de tu cuenta aparecerán aquí." />
        )}

        {!isLoading && !isError && data && data.length > 0 && (
          <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
            {data.map((n) => (
              <div key={n.id}
                style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16, transition:'background .15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
              >
                <div style={{ display:'flex', alignItems:'flex-start', gap:12, minWidth:0 }}>
                  <div style={{ width:34, height:34, borderRadius:10, background:'rgba(91,170,157,.12)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <Bell className="h-4 w-4" style={{ color:'#0071E3' }} />
                  </div>
                  <div style={{ minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{n.title ?? 'Notification'}</p>
                      {n.priority && <StatusBadge status={n.priority} />}
                    </div>
                    {n.message && <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>{n.message}</p>}
                    <div style={{ marginTop:4, display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontSize:11, color:'#8FA0B0' }}>{formatDate(n.created_at)}</span>
                      <Badge variant="outline">{n.channel}</Badge>
                    </div>
                  </div>
                </div>
                <div style={{ display:'flex', flexShrink:0, alignItems:'center', gap:8 }}>
                  <StatusBadge status={n.status} />
                  {n.status !== 'READ' && (
                    <Button size="sm" variant="outline" disabled={markRead.isPending} onClick={() => markRead.mutate(n.id)}>
                      Marcar leída
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
