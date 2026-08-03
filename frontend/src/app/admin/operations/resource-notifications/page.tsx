'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { useNotificationSettings, useUpdateNotificationSettings, useCleaningDone } from '@/features/shared-resources/hooks';
import type { NotificationSetting } from '@/features/shared-resources/api';

const N = '#1D1D1F', G3 = '#5F7488', T = '#0071E3', G = '#3DAA6E', BORDER = 'rgba(0,0,0,.08)';

const AREA_LABEL: Record<string, string> = { KITCHEN: 'Cocina', LAUNDRY: 'Lavandería' };

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      style={{ width:44, height:26, borderRadius:999, border:'none', cursor:'pointer', background:on?G:'#C7C7CC', position:'relative', transition:'background .15s', flexShrink:0 }}>
      <span style={{ position:'absolute', top:3, left:on?21:3, width:20, height:20, borderRadius:'50%', background:'#fff', transition:'left .15s', boxShadow:'0 1px 3px rgba(0,0,0,.3)' }} />
    </button>
  );
}

function AreaCard({ s }: { s: NotificationSetting }) {
  const update = useUpdateNotificationSettings();
  const cleaning = useCleaningDone();
  const [local, setLocal] = useState(s);
  const [cleanMsg, setCleanMsg] = useState('');
  useEffect(() => setLocal(s), [s]);

  const save = (patch: Partial<NotificationSetting>) => {
    const next = { ...local, ...patch };
    setLocal(next);
    update.mutate({ type: s.resource_type, body: patch as Record<string, unknown> });
  };

  const numRow = (label: string, key: 'minutes_before_start' | 'minutes_before_end') => (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderTop:`1px solid ${BORDER}` }}>
      <span style={{ fontSize:13.5, color:N }}>{label}</span>
      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
        <input type="number" min={0} max={120} value={local[key]} disabled={!local.notify_enabled}
          onChange={e => save({ [key]: Math.max(0, Number(e.target.value)) } as Partial<NotificationSetting>)}
          style={{ width:64, height:34, border:`1.5px solid ${BORDER}`, borderRadius:9, padding:'0 10px', fontSize:14, color:N, textAlign:'center', outline:'none', opacity: local.notify_enabled?1:.5 }} />
        <span style={{ fontSize:12.5, color:G3 }}>min</span>
      </div>
    </div>
  );

  const boolRow = (label: string, key: 'notify_on_book' | 'notify_on_release') => (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderTop:`1px solid ${BORDER}` }}>
      <span style={{ fontSize:13.5, color:N }}>{label}</span>
      <Toggle on={local[key]} onChange={v => save({ [key]: v } as Partial<NotificationSetting>)} />
    </div>
  );

  return (
    <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, padding:'16px 18px', boxShadow:'0 1px 8px rgba(0,0,0,.05)' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6 }}>
        <h2 style={{ fontSize:18, fontWeight:700, color:N, margin:0 }}>{AREA_LABEL[s.resource_type] ?? s.resource_type}</h2>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:12, color:local.notify_enabled?G:G3, fontWeight:600 }}>{local.notify_enabled ? 'Notifica' : 'Silenciada'}</span>
          <Toggle on={local.notify_enabled} onChange={v => save({ notify_enabled: v })} />
        </div>
      </div>
      {numRow('Avisar antes de INICIAR el turno', 'minutes_before_start')}
      {numRow('Avisar antes de TERMINAR el turno', 'minutes_before_end')}
      {boolRow('Avisar a todos cuando alguien TOMA turno', 'notify_on_book')}
      {boolRow('Avisar a todos cuando alguien LIBERA turno', 'notify_on_release')}

      {/* Botón limpieza hecha */}
      <div style={{ marginTop:14, paddingTop:14, borderTop:`1px solid ${BORDER}` }}>
        <p style={{ fontSize:12, color:G3, margin:'0 0 8px' }}>Al marcar limpieza, se notifica a TODOS los residentes que el área está lista.</p>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          <input value={cleanMsg} onChange={e => setCleanMsg(e.target.value)} placeholder="Nota opcional (ej. sanitizada)"
            style={{ flex:'1 1 160px', height:38, border:`1.5px solid ${BORDER}`, borderRadius:9, padding:'0 12px', fontSize:13, color:N, outline:'none', boxSizing:'border-box' }} />
          <button onClick={() => cleaning.mutate({ type: s.resource_type, notes: cleanMsg || undefined }, { onSuccess: () => setCleanMsg('') })}
            disabled={cleaning.isPending}
            style={{ height:38, padding:'0 16px', borderRadius:10, background:G, color:'#fff', fontSize:13, fontWeight:600, border:'none', cursor:'pointer', whiteSpace:'nowrap' }}>
            {cleaning.isPending ? 'Enviando…' : '✓ Limpieza hecha'}
          </button>
        </div>
        {cleaning.isSuccess && <p style={{ fontSize:12, color:G, margin:'8px 0 0', fontWeight:600 }}>✓ Residentes notificados.</p>}
      </div>
    </div>
  );
}

export default function ResourceNotificationsPage() {
  const { data, isLoading, isError, error, refetch } = useNotificationSettings();

  return (
    <div style={{ maxWidth: 720 }}>
      <PageHeader title="Notificaciones de turnos" description="Cocina y lavandería — qué áreas avisan, cuánto antes, y notificar limpieza. Solo admin." />
      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && (
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {data.map(s => <AreaCard key={s.resource_type} s={s} />)}
        </div>
      )}
    </div>
  );
}
