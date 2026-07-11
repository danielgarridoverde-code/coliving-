'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useProperties, useCreateProperty } from '@/features/properties/hooks';
import { useObligations } from '@/features/finance-ops/hooks';
import { useTickets } from '@/features/operations/hooks';
import { ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';

const N = '#1D1D1F'; const T = '#0071E3'; const G = '#3DAA6E';
const R = '#C05040'; const G3 = '#5F7488'; const TE = '#E07A5F';
const BORDER = 'rgba(0,0,0,.07)';

const schema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip_code: z.string().optional(),
  country: z.string().optional(),
});
type PForm = z.infer<typeof schema>;

function CreatePropertyDialog() {
  const [open, setOpen] = useState(false);
  const create = useCreateProperty();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<PForm>({ resolver: zodResolver(schema) });
  const onSubmit = (v: PForm) => create.mutate(v, { onSuccess: () => { reset(); setOpen(false); } });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button style={{ height:34, padding:'0 14px', borderRadius:9, background:T, color:'#fff', fontSize:12.5, fontWeight:600, border:'none', cursor:'pointer', }}>
          + Propiedad
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nueva propiedad</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[{id:'name',label:'Nombre*'},{id:'address',label:'Dirección'},{id:'city',label:'Ciudad'},{id:'state',label:'Estado'},{id:'zip_code',label:'ZIP'},{id:'country',label:'País'}].map(f => (
            <div key={f.id}>
              <label style={{ fontSize:11, fontWeight:700, color:G3, textTransform:'uppercase', letterSpacing:'.07em', display:'block', marginBottom:4 }}>{f.label}</label>
              <input {...register(f.id as keyof PForm)} style={{ width:'100%', height:38, border:`1.5px solid ${BORDER}`, borderRadius:9, padding:'0 12px', fontSize:13, color:N, outline:'none', boxSizing:'border-box' }} />
            </div>
          ))}
          {create.isError && <p style={{ color:R, fontSize:12 }}>{create.error instanceof ApiError ? create.error.message : 'Error'}</p>}
          <DialogFooter>
            <button type="submit" disabled={create.isPending} style={{ height:40, padding:'0 20px', borderRadius:10, background:T, color:'#fff', fontSize:13, fontWeight:600, border:'none', cursor:'pointer', }}>
              {create.isPending ? 'Creando…' : 'Crear propiedad'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PropertyCard({ property }: { property: any }) {
  const total    = property.room_count ?? 0;
  const occupied = property.occupied_count ?? 0;
  const pct      = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const mrr      = property.mrr ?? 0;
  const photo    = property.photo_url;

  return (
    <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, overflow:'hidden', boxShadow:'0 2px 8px rgba(0,0,0,.06)', display:'flex', alignItems:'stretch' }}>
      {/* Thumbnail */}
      <Link href={`/admin/properties/${property.id}`} style={{ textDecoration:'none', position:'relative', width:108, minWidth:108, flexShrink:0, background:'linear-gradient(135deg,#2d4a6a 0%,#3d7a6d 50%,#c4846a 100%)', display:'block' }}>
        {photo
          ? <img src={photo} alt={property.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
          : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            </div>
        }
        <div style={{ position:'absolute', inset:0, background:'linear-gradient(to right,transparent 60%,rgba(0,0,0,.12))' }} />
      </Link>
      {/* Content */}
      <div style={{ flex:1, minWidth:0, padding:'11px 13px', display:'flex', flexDirection:'column', justifyContent:'space-between', gap:5 }}>
        {/* Line 1: name + occupancy badge */}
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <Link href={`/admin/properties/${property.id}`} style={{ textDecoration:'none', flex:1, minWidth:0 }}>
            <p style={{ fontSize:14, fontWeight:700, color:N, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{property.name}</p>
          </Link>
          <span style={{ fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:999, background: pct >= 90 ? 'rgba(61,170,110,.12)' : 'rgba(224,122,95,.12)', color: pct >= 90 ? G : TE, flexShrink:0 }}>
            {pct}%
          </span>
        </div>
        {/* Line 2: location */}
        <p style={{ fontSize:11, color:G3, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          {[property.address, property.city].filter(Boolean).join(', ') || 'Sin dirección'}
        </p>
        {/* Line 3: stats inline */}
        <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'nowrap', overflow:'hidden' }}>
          <span style={{ fontSize:11, color:G3, whiteSpace:'nowrap' }}>{occupied}/{total} hab.</span>
          {mrr > 0 && <><span style={{ fontSize:10, color:'rgba(0,0,0,.15)' }}>·</span><span style={{ fontSize:11, fontWeight:700, color:G, whiteSpace:'nowrap' }}>{formatMoney(mrr)}/mes</span></>}
          {(property.open_tickets ?? 0) > 0 && <><span style={{ fontSize:10, color:'rgba(0,0,0,.15)' }}>·</span><span style={{ fontSize:11, color:TE, whiteSpace:'nowrap' }}>{property.open_tickets} tickets</span></>}
          {(property.overdue_count ?? 0) > 0 && <><span style={{ fontSize:10, color:'rgba(0,0,0,.15)' }}>·</span><span style={{ fontSize:11, color:R, fontWeight:700, whiteSpace:'nowrap' }}>{property.overdue_count} vencidos</span></>}
        </div>
        {/* Line 4: actions */}
        <div style={{ display:'flex', gap:6 }}>
          <Link href={`/admin/properties/${property.id}/finance`}
            style={{ height:26, padding:'0 10px', borderRadius:7, background:T, color:'#fff', fontSize:11, fontWeight:700, textDecoration:'none', display:'flex', alignItems:'center' }}>
            Finanzas
          </Link>
          <Link href={`/admin/properties/${property.id}`}
            style={{ height:26, padding:'0 10px', borderRadius:7, border:`1px solid ${BORDER}`, background:'#fff', color:N, fontSize:11, fontWeight:600, textDecoration:'none', display:'flex', alignItems:'center' }}>
            Ver →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  const { data, isLoading, isError, error, refetch } = useProperties();
  const active = (data ?? []).filter((p: any) => p.status === 'ACTIVE');
  const inactive = (data ?? []).filter((p: any) => p.status !== 'ACTIVE');
  const [showInactive, setShowInactive] = useState(false);

  return (
    <div style={{ maxWidth:1500 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:22 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, color:N, letterSpacing:'-.5px', margin:0, lineHeight:1.15 }}>Propiedades</h1>
          <p style={{ fontSize:13, color:G3, margin:'4px 0 0' }}>Gestiona tu portafolio de coliving</p>
        </div>
        <CreatePropertyDialog />
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !isError && (
        <>
          {/* Section label */}
          {active.length > 0 && (
            <p style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'.08em', color:G3, marginBottom:12 }}>Mi Portafolio</p>
          )}

          {/* Property grid + Add card */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:10, marginBottom:20 }}>
            {active.map((p: any) => <PropertyCard key={p.id} property={p} />)}

            {/* Add property card */}
            <div style={{ height:76, display:'flex', alignItems:'center', justifyContent:'center', gap:10, cursor:'pointer', border:`1.5px dashed rgba(0,0,0,.18)`, borderRadius:14, background:'transparent', transition:'border-color .15s, background .15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.03)'; (e.currentTarget as HTMLElement).style.borderColor='rgba(0,0,0,.35)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background='transparent'; (e.currentTarget as HTMLElement).style.borderColor='rgba(0,0,0,.18)'; }}>
              <div style={{ width:32, height:32, background:'rgba(0,113,227,.1)', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T} strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </div>
              <p style={{ fontSize:13, fontWeight:600, color:T, margin:0 }}>Agregar propiedad</p>
            </div>
          </div>

          {/* Inactive */}
          {inactive.length > 0 && (
            <div>
              <button onClick={() => setShowInactive(v => !v)}
                style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:G3, background:'none', border:'none', cursor:'pointer', marginBottom:10, }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 8H3M21 12H3M21 16H3"/></svg>
                {inactive.length} propiedad{inactive.length > 1 ? 'es' : ''} inactiva{inactive.length > 1 ? 's' : ''}
              </button>
              {showInactive && (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))', gap:14 }}>
                  {inactive.map((p: any) => <PropertyCard key={p.id} property={p} />)}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
