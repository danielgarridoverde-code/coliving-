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

const N = '#1F3A5F'; const T = '#5BAA9D'; const G = '#3DAA6E';
const R = '#C05040'; const G3 = '#7D94A8'; const TE = '#E07A5F';
const BORDER = 'rgba(31,58,95,.08)';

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
        <button style={{ height:34, padding:'0 14px', borderRadius:9, background:T, color:'#fff', fontSize:12.5, fontWeight:600, border:'none', cursor:'pointer', fontFamily:"'Poppins',sans-serif" }}>
          + Propiedad
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nueva propiedad</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[{id:'name',label:'Nombre*'},{id:'address',label:'Dirección'},{id:'city',label:'Ciudad'},{id:'state',label:'Estado'},{id:'zip_code',label:'ZIP'},{id:'country',label:'País'}].map(f => (
            <div key={f.id}>
              <label style={{ fontSize:11, fontWeight:700, color:G3, textTransform:'uppercase', letterSpacing:'.07em', display:'block', marginBottom:4 }}>{f.label}</label>
              <input {...register(f.id as keyof PForm)} style={{ width:'100%', height:38, border:`1.5px solid ${BORDER}`, borderRadius:9, padding:'0 12px', fontSize:13, color:N, fontFamily:"'Poppins',sans-serif", outline:'none', boxSizing:'border-box' }} />
            </div>
          ))}
          {create.isError && <p style={{ color:R, fontSize:12 }}>{create.error instanceof ApiError ? create.error.message : 'Error'}</p>}
          <DialogFooter>
            <button type="submit" disabled={create.isPending} style={{ height:40, padding:'0 20px', borderRadius:10, background:T, color:'#fff', fontSize:13, fontWeight:600, border:'none', cursor:'pointer', fontFamily:"'Poppins',sans-serif" }}>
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
    <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, overflow:'hidden', boxShadow:'0 2px 8px rgba(31,58,95,.06)', cursor:'pointer', transition:'box-shadow .15s, transform .1s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow='0 6px 24px rgba(31,58,95,.14)'; e.currentTarget.style.transform='translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow='0 2px 8px rgba(31,58,95,.06)'; e.currentTarget.style.transform=''; }}>

      {/* Photo */}
      <Link href={`/admin/properties/${property.id}`} style={{ textDecoration:'none' }}>
        <div style={{ position:'relative', height:180, overflow:'hidden', background:'linear-gradient(135deg,#2d4a6a 0%,#3d7a6d 50%,#c4846a 100%)' }}>
          {photo
            ? <img src={photo} alt={property.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
            : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
              </div>
          }
          {/* Badges */}
          <div style={{ position:'absolute', top:10, left:10, display:'flex', gap:6 }}>
            <span style={{ background:'rgba(255,255,255,.92)', color:G, fontSize:10, fontWeight:700, padding:'3px 9px', borderRadius:999 }}>
              ● {pct}% ocupado
            </span>
          </div>
          {/* Gradient overlay */}
          <div style={{ position:'absolute', bottom:0, left:0, right:0, height:64, background:'linear-gradient(transparent,rgba(31,58,95,.75))', pointerEvents:'none' }} />
          <p style={{ position:'absolute', bottom:10, left:14, fontSize:14, fontWeight:700, color:'#fff', textShadow:'0 1px 4px rgba(0,0,0,.4)', margin:0 }}>{property.name}</p>
          <p style={{ position:'absolute', bottom:3, right:14, fontSize:11, color:'rgba(255,255,255,.8)', margin:0 }}>{[property.city, property.state].filter(Boolean).join(', ')}</p>
        </div>

        {/* Metrics grid */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', borderTop:`.5px solid ${BORDER}` }}>
          {[
            { val: occupied, sub: `${total} hab. →`, color: N },
            { val: mrr > 0 ? formatMoney(mrr) : `${total > 0 ? total : '—'}`, sub: mrr > 0 ? 'MRR / mes' : 'hab.', color: G },
            { val: property.open_tickets ?? 0, sub: 'tickets', color: (property.open_tickets ?? 0) > 0 ? TE : G },
            { val: property.overdue_count ?? 0, sub: (property.overdue_count ?? 0) > 0 ? 'vencidos →' : 'al día ✓', color: (property.overdue_count ?? 0) > 0 ? R : G },
          ].map((m, i) => (
            <div key={i} style={{ padding:'12px 8px', textAlign:'center', borderRight: i < 3 ? `.5px solid ${BORDER}` : 'none', transition:'background .12s' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#F7F3EF'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}>
              <p style={{ fontSize:16, fontWeight:700, color:m.color, margin:0 }}>{m.val}</p>
              <p style={{ fontSize:9.5, color:G3, marginTop:2, margin:0 }}>{m.sub}</p>
            </div>
          ))}
        </div>
      </Link>

      {/* Footer */}
      <div style={{ padding:'10px 14px', background:'rgba(31,58,95,.03)', borderTop:`.5px solid ${BORDER}`, display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
        <span style={{ fontSize:11, color:G3 }}>
          {[property.address, property.city, property.state].filter(Boolean).join(', ')}
        </span>
        <div style={{ display:'flex', gap:6 }}>
          <Link href={`/admin/properties/${property.id}/finance`}
            style={{ fontSize:11.5, fontWeight:600, color:'#fff', background:T, padding:'5px 12px', borderRadius:8, textDecoration:'none', display:'flex', alignItems:'center', gap:4 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            Reporte
          </Link>
          <Link href={`/admin/properties/${property.id}`}
            style={{ fontSize:11.5, fontWeight:600, color:T, border:`1px solid rgba(91,170,157,.3)`, background:'#fff', padding:'5px 12px', borderRadius:8, textDecoration:'none' }}>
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
    <div style={{ fontFamily:"'Poppins',sans-serif", maxWidth:1500 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <p style={{ fontSize:16, fontWeight:700, color:N, letterSpacing:'-.2px', margin:0 }}>Propiedades</p>
          <p style={{ fontSize:12, color:G3, marginTop:2, margin:0 }}>Gestiona tu portafolio de coliving</p>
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
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))', gap:14, marginBottom:20 }}>
            {active.map((p: any) => <PropertyCard key={p.id} property={p} />)}

            {/* Add property card */}
            <div style={{ minHeight:260, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:10, cursor:'pointer', border:`2px dashed rgba(91,170,157,.3)`, borderRadius:16, background:'transparent', transition:'border-color .15s, background .15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background='rgba(91,170,157,.04)'; (e.currentTarget as HTMLElement).style.borderColor='rgba(91,170,157,.5)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background='transparent'; (e.currentTarget as HTMLElement).style.borderColor='rgba(91,170,157,.3)'; }}>
              <div style={{ width:44, height:44, background:'rgba(91,170,157,.1)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T} strokeWidth="1.75" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </div>
              <p style={{ fontSize:13, fontWeight:600, color:T, margin:0 }}>Agregar propiedad</p>
              <p style={{ fontSize:11, color:G3, textAlign:'center', padding:'0 24px', margin:0 }}>Expande tu portafolio agregando más propiedades</p>
            </div>
          </div>

          {/* Inactive */}
          {inactive.length > 0 && (
            <div>
              <button onClick={() => setShowInactive(v => !v)}
                style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:G3, background:'none', border:'none', cursor:'pointer', marginBottom:10, fontFamily:"'Poppins',sans-serif" }}>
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
