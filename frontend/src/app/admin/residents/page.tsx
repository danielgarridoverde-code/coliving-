'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Pagination } from '@/components/ui/pagination';
import { useResidentsPaged, useCreateResident } from '@/features/residents/hooks';
import { ApiError } from '@/lib/api-client';
import { formatMoney, formatDate } from '@/lib/utils';

const N = '#1D1D1F'; const T = '#0071E3'; const G = '#3DAA6E';
const R = '#C05040'; const TE = '#E07A5F'; const G3 = '#5F7488';
const BORDER = 'rgba(0,0,0,.07)';
const PAGE_LIMIT = 50;

const AVATAR_PALETTE = [
  { from: '#0071E3', to: '#40AFFF' },
  { from: '#3DAA6E', to: '#5CDDA0' },
  { from: '#E07A5F', to: '#F5A893' },
  { from: '#9B6DCA', to: '#C49DFF' },
  { from: '#5BAA9D', to: '#80D4CC' },
  { from: '#C05040', to: '#E07870' },
  { from: '#E08030', to: '#FFB860' },
];
function avatarColors(id: string) {
  const h = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}
const SPRING = { type: 'spring' as const, stiffness: 500, damping: 25 };

function CreateResidentDialog({ onCreated }: { onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const create = useCreateResident();
  const [form, setForm] = useState({ first_name:'', last_name:'', pin:'', email:'', phone:'' });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    create.mutate(
      { first_name: form.first_name, last_name: form.last_name, pin: form.pin, email: form.email || undefined, phone: form.phone || undefined },
      { onSuccess: (res) => { setOpen(false); setForm({ first_name:'', last_name:'', pin:'', email:'', phone:'' }); onCreated(res.resident.id); } }
    );
  };

  return (
    <>
      <motion.button
        onClick={() => setOpen(true)}
        whileTap={{ scale: 0.93 }}
        transition={SPRING}
        style={{ height:34, padding:'0 14px', borderRadius:9, background:T, color:'#fff', fontSize:12.5, fontWeight:600, border:'none', cursor:'pointer', boxShadow:'0 2px 10px rgba(0,113,227,.3)' }}
      >
        + Nuevo residente
      </motion.button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nuevo residente</DialogTitle></DialogHeader>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {[
              {k:'first_name',l:'Nombre*'}, {k:'last_name',l:'Apellido'}, {k:'email',l:'Email'},
              {k:'phone',l:'Teléfono'}, {k:'pin',l:'PIN / Contraseña*'},
            ].map(f => (
              <div key={f.k}>
                <label style={{ fontSize:11, fontWeight:700, color:G3, textTransform:'uppercase', letterSpacing:'.07em', display:'block', marginBottom:4 }}>{f.l}</label>
                <input value={(form as any)[f.k]} onChange={e => set(f.k, e.target.value)}
                  type={f.k === 'pin' ? 'password' : 'text'}
                  style={{ width:'100%', height:38, border:`1.5px solid ${BORDER}`, borderRadius:9, padding:'0 12px', fontSize:13, color:N, outline:'none', boxSizing:'border-box' }} />
              </div>
            ))}
            {create.isError && <p style={{ color:R, fontSize:12 }}>{create.error instanceof ApiError ? create.error.message : 'Error'}</p>}
          </div>
          <DialogFooter>
            <button onClick={handleSubmit} disabled={create.isPending}
              style={{ height:40, padding:'0 20px', borderRadius:10, background:T, color:'#fff', fontSize:13, fontWeight:600, border:'none', cursor:'pointer', }}>
              {create.isPending ? 'Creando…' : 'Crear residente'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function ResidentsPage() {
  const router = useRouter();
  const [status, setStatus] = useState('ACTIVE');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_LIMIT);
  const [offset, setOffset] = useState(0);

  useEffect(() => { setOffset(0); }, [status, query]);

  const { data, isLoading, isError, error, refetch } = useResidentsPaged(
    status === 'all' ? undefined : status, limit, offset
  );

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter(r => {
      const name = [r.first_name, r.last_name].filter(Boolean).join(' ').toLowerCase();
      return name.includes(q) || r.email?.toLowerCase().includes(q) || r.room_name?.toLowerCase().includes(q);
    });
  }, [rows, query]);

  const payColor = (s?: string) => s === 'OVERDUE' ? { bg:'rgba(192,80,64,.1)', color:R } : { bg:'rgba(61,170,110,.1)', color:G };
  const payLabel = (s?: string) => s === 'OVERDUE' ? 'Vencido' : 'Al día';

  return (
    <div style={{ }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:22 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, color:N, letterSpacing:'-.5px', margin:0, lineHeight:1.15 }}>Residentes</h1>
          <p style={{ fontSize:13, color:G3, marginTop:4, margin:'4px 0 0' }}>{total} residente{total !== 1 ? 's' : ''} activo{total !== 1 ? 's' : ''}</p>
        </div>
        <CreateResidentDialog onCreated={id => router.push(`/admin/residents/${id}`)} />
      </div>

      {/* Filters */}
      <div style={{ marginBottom:16, display:'flex', flexDirection:'column', gap:10 }}>
        <div style={{ position:'relative' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={G3} strokeWidth="2" strokeLinecap="round"
            style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar residente…"
            style={{ width:'100%', height:40, border:`1.5px solid ${BORDER}`, borderRadius:12, paddingLeft:36, paddingRight:14, fontSize:13, color:N, outline:'none', boxSizing:'border-box', background:'#fff', boxShadow:'0 1px 4px rgba(0,0,0,.04)' }} />
        </div>
        <div style={{ display:'flex', gap:7, overflowX:'auto', scrollbarWidth:'none', WebkitOverflowScrolling:'touch' as any }}>
          {(['ACTIVE','PENDING','PAST','all'] as const).map(s => (
            <motion.button key={s} onClick={() => setStatus(s as string)}
              whileTap={{ scale: 0.92 }}
              transition={SPRING}
              style={{ height:34, padding:'0 16px', borderRadius:999, border:`1.5px solid ${status===s ? N : BORDER}`, background: status===s ? N : '#fff', color: status===s ? '#fff' : G3, fontSize:12, fontWeight: status===s ? 700 : 500, cursor:'pointer', flexShrink:0, whiteSpace:'nowrap' as any }}>
              {s==='ACTIVE'?'Activos':s==='PENDING'?'Pendientes':s==='PAST'?'Anteriores':'Todos'}
            </motion.button>
          ))}
        </div>
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filtered.length === 0 && <EmptyState title="Sin residentes" description="No hay residentes en esta categoría." />}

      {!isLoading && !isError && filtered.length > 0 && (
        <>
          {/* ── Desktop table ── */}
          <div className="lolo-table-only" style={{ overflowX:'auto', WebkitOverflowScrolling:'touch', borderRadius:16, border:`1px solid ${BORDER}`, boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:640, background:'#fff' }}>
              <thead>
                <tr style={{ background:'rgba(0,0,0,.02)', borderBottom:`1px solid ${BORDER}` }}>
                  {['Residente','Hab.','Contrato','Renta','Estado pago','Vence','Acciones'].map(h => (
                    <th key={h} style={{ padding:'11px 16px', textAlign:'left', fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'.09em', color:G3, whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => {
                  const name = [r.first_name, r.last_name].filter(Boolean).join(' ') || 'Sin nombre';
                  const pc = payColor((r as any).pay_status);
                  const expiring = (r as any).contract_end_date && (r as any).contract_end_date <= '2026-06-30';
                  return (
                    <tr key={r.id} style={{ borderBottom: i < filtered.length - 1 ? `1px solid rgba(0,0,0,.04)` : 'none', cursor:'pointer', transition:'background .12s' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                      onClick={() => router.push(`/admin/residents/${r.id}`)}>
                      <td style={{ padding:'13px 16px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                          <div style={{ width:34, height:34, borderRadius:10, background:`rgba(0,0,0,.06)`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <span style={{ fontSize:12, fontWeight:700, color:N }}>
                              {((r.first_name?.[0] ?? '') + (r.last_name?.[0] ?? '')).toUpperCase() || '?'}
                            </span>
                          </div>
                          <div>
                            <p style={{ fontWeight:600, fontSize:13, color:N, margin:0, lineHeight:1.3 }}>{name}</p>
                            <p style={{ fontSize:11, color:G3, margin:0 }}>{r.email}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding:'13px 16px' }}>
                        {r.room_name && <span style={{ fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:999, background:'rgba(0,0,0,.05)', color:N }}>Hab. {r.room_name}</span>}
                      </td>
                      <td style={{ padding:'13px 16px', fontSize:12, color:G3 }}>{(r as any).contract_number ?? '—'}</td>
                      <td style={{ padding:'13px 16px', fontWeight:700, fontSize:13, color:N }}>{(r as any).monthly_rent ? formatMoney((r as any).monthly_rent) : '—'}</td>
                      <td style={{ padding:'13px 16px' }}>
                        <span style={{ fontSize:10.5, fontWeight:700, padding:'4px 10px', borderRadius:999, background:pc.bg, color:pc.color }}>
                          {payLabel((r as any).pay_status)}
                        </span>
                      </td>
                      <td style={{ padding:'13px 16px', fontSize:12, color: expiring ? TE : G3, fontWeight: expiring ? 700 : 400 }}>
                        {(r as any).contract_end_date ? formatDate((r as any).contract_end_date) : '—'}
                      </td>
                      <td style={{ padding:'13px 16px' }}>
                        <div style={{ display:'flex', gap:5 }} onClick={e => e.stopPropagation()}>
                          {(r as any).room_id && (
                            <Link href={`/admin/properties/${(r as any).property_id}/rooms/${(r as any).room_id}`}
                              style={{ height:28, padding:'0 10px', borderRadius:8, border:`1px solid ${BORDER}`, background:'#fff', color:N, fontSize:11, fontWeight:600, display:'flex', alignItems:'center', textDecoration:'none', whiteSpace:'nowrap' }}>
                              Ver hab.
                            </Link>
                          )}
                          <Link href={`/admin/residents/${r.id}`}
                            style={{ height:28, padding:'0 10px', borderRadius:8, border:`1px solid ${BORDER}`, background:'#fff', color:N, fontSize:11, fontWeight:600, display:'flex', alignItems:'center', textDecoration:'none' }}>
                            Editar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile cards ── */}
          <motion.div className="lolo-cards-only"
            initial="hidden" animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055 } } }}
            style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {filtered.map(r => {
              const name = [r.first_name, r.last_name].filter(Boolean).join(' ') || 'Sin nombre';
              const pc = payColor((r as any).pay_status);
              const av = avatarColors(r.id);
              const ini = ((r.first_name?.[0] ?? '') + (r.last_name?.[0] ?? '')).toUpperCase() || '?';
              return (
                <motion.div key={r.id}
                  variants={{ hidden: { opacity: 0, y: 16, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 28 } } }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING}
                  onClick={() => router.push(`/admin/residents/${r.id}`)}
                  style={{ background:'#fff', borderRadius:18, border:`1px solid ${BORDER}`, padding:'14px 16px', display:'flex', alignItems:'center', gap:14, boxShadow:'0 2px 14px rgba(0,0,0,.07)', cursor:'pointer' }}>
                  {/* Gradient avatar */}
                  <div style={{ width:50, height:50, borderRadius:16, flexShrink:0, background:`linear-gradient(135deg, ${av.from}, ${av.to})`, display:'flex', alignItems:'center', justifyContent:'center', boxShadow:`0 4px 14px ${av.from}55` }}>
                    <span style={{ fontSize:17, fontWeight:800, color:'#fff', letterSpacing:'-.5px' }}>{ini}</span>
                  </div>
                  {/* Info */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontWeight:700, fontSize:14.5, color:N, margin:0, lineHeight:1.25, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{name}</p>
                    <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:5, overflow:'hidden' }}>
                      {r.room_name && (
                        <span style={{ fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:999, background:'rgba(0,0,0,.06)', color:G3, flexShrink:0 }}>{r.room_name}</span>
                      )}
                      <span style={{ fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:999, background:pc.bg, color:pc.color, flexShrink:0 }}>
                        {payLabel((r as any).pay_status)}
                      </span>
                      {r.email && <span style={{ fontSize:11, color:G3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.email}</span>}
                    </div>
                  </div>
                  {/* Rent + arrow */}
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <p style={{ fontWeight:800, fontSize:15, color:N, margin:0, letterSpacing:'-.3px' }}>
                      {(r as any).monthly_rent ? formatMoney((r as any).monthly_rent) : <span style={{ color:G3, fontWeight:500 }}>—</span>}
                    </p>
                    <div style={{ display:'flex', justifyContent:'flex-end', marginTop:5 }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={G3} strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>

          <Pagination
            total={query.trim() ? filtered.length + offset : total}
            limit={limit} offset={offset}
            onOffsetChange={setOffset} onLimitChange={setLimit}
          />
        </>
      )}
    </div>
  );
}
