'use client';

import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Utensils, WashingMachine, CalendarDays, X, Star, Users, CheckCircle } from 'lucide-react';
import { ListSkeleton, EmptyState } from '@/components/data/query-states';
import { useResourceBookings, useCancelBooking, useCancelReservation } from '@/features/shared-resources/hooks';
import { KITCHEN_BLOCKS, LAUNDRY_BLOCKS } from '@/features/shared-resources/api';

// ── Design tokens ─────────────────────────────────────────────────────────────
const N    = '#1D1D1F';
const T    = '#0071E3';
const TBGA = 'rgba(0,113,227,';
const OR   = '#FF9500';
const ORBA = 'rgba(255,149,0,';
const G3   = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.09)';

// ── Date helpers ──────────────────────────────────────────────────────────────
function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function getWeekDays(base: Date): Date[] {
  return Array.from({length:7},(_,i) => { const d=new Date(base); d.setDate(base.getDate()+i); return d; });
}
function getMondayOfWeek(d: Date): Date {
  const c = new Date(d); c.setHours(0,0,0,0);
  const day = c.getDay();
  c.setDate(c.getDate() + (day===0 ? -6 : 1-day));
  return c;
}
const DAY_NAMES  = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const MONTH_S    = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

type ResourceTab = 'KITCHEN' | 'LAUNDRY';

// ── Slot chip ─────────────────────────────────────────────────────────────────
function BookedChip({ booking, accent, accentBga, onCancel, onNoShow }: {
  booking: { id:string; name:string; prime:boolean; room:string|null };
  accent: string;
  accentBga: string;
  onCancel: () => void;
  onNoShow: () => void;
}) {
  const bg   = booking.prime ? `${accentBga}0.13)` : `${accent}18`;
  const bdr  = booking.prime ? `${accent}55` : `${accent}35`;
  return (
    <div style={{
      background: bg, border: `1.5px solid ${bdr}`,
      borderRadius: 10, padding: '5px 8px', position:'relative',
      display:'flex', flexDirection:'column', gap:1,
    }}>
      {booking.prime && (
        <div style={{display:'flex',alignItems:'center',gap:3,marginBottom:1}}>
          <Star size={9} color={accent} fill={accent} />
          <span style={{fontSize:8.5,fontWeight:800,color:accent,letterSpacing:'.05em',textTransform:'uppercase'}}>Prime</span>
        </div>
      )}
      <p style={{fontSize:11,fontWeight:700,color:N,margin:0,lineHeight:1.25,maxWidth:80,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
        {booking.name}
      </p>
      {booking.room && (
        <p style={{fontSize:9.5,color:G3,margin:0,lineHeight:1.2}}>{booking.room}</p>
      )}
      <div style={{position:'absolute',top:3,right:3,display:'flex',gap:3}}>
        <button
          onClick={onNoShow}
          style={{width:15,height:15,borderRadius:'50%',background:'rgba(224,122,95,.18)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',padding:0,fontSize:9,fontWeight:800,color:'#B8532F',lineHeight:1}}
          title="Reportar NO-SHOW (reservó y no usó / no liberó)"
        >⊘</button>
        <button
          onClick={onCancel}
          style={{width:15,height:15,borderRadius:'50%',background:'rgba(255,59,48,.12)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',padding:0}}
          title="Cancelar turno"
        >
          <X size={8} color="#FF3B30" />
        </button>
      </div>
    </div>
  );
}

function FreeSlot({ prime, accent }: { prime: boolean; accent: string }) {
  return (
    <div style={{
      border: `1.5px dashed ${prime ? `${accent}50` : 'rgba(0,0,0,.08)'}`,
      borderRadius: 10, padding: '6px 8px',
      display:'flex',alignItems:'center',justifyContent:'center',minHeight:36,
      background: prime ? `${accent}06` : 'transparent',
    }}>
      <span style={{fontSize:10,color: prime ? `${accent}99` : 'rgba(0,0,0,.2)',fontWeight:prime?600:400}}>
        {prime ? '✦ Libre' : 'Libre'}
      </span>
    </div>
  );
}

// ── Weekly calendar ───────────────────────────────────────────────────────────
function WeeklyCalendar({ resourceType }: { resourceType: ResourceTab }) {
  const [weekBase, setWeekBase] = useState(() => getMondayOfWeek(new Date()));
  const cancelMut = useCancelBooking();
  const noShowMut = useCancelReservation();

  const weekStartStr = toISO(weekBase);
  const days  = getWeekDays(weekBase);
  const bookingsQ = useResourceBookings(resourceType, weekStartStr);
  const blocks    = resourceType === 'KITCHEN' ? KITCHEN_BLOCKS : LAUNDRY_BLOCKS;
  const accent    = resourceType === 'KITCHEN' ? OR : T;
  const accentBga = resourceType === 'KITCHEN' ? ORBA : TBGA;

  const grid = useMemo(() => {
    const map: Record<string,Record<string,{id:string;name:string;prime:boolean;room:string|null}>> = {};
    for (const b of bookingsQ.data ?? []) {
      const date = b.start_time.slice(0,10);
      if (!map[date]) map[date] = {};
      if (!b.block_id) continue;
      map[date][b.block_id] = { id:b.id, name:b.resident_first_name, prime:b.is_premium, room:b.room_name };
    }
    return map;
  }, [bookingsQ.data]);

  const totalSlots  = blocks.length * 7;
  const bookedCount = (bookingsQ.data ?? []).length;
  const occupancy   = totalSlots > 0 ? Math.round((bookedCount / totalSlots) * 100) : 0;

  const weekLabel = `${weekBase.getDate()} ${MONTH_S[weekBase.getMonth()]} – ${days[6].getDate()} ${MONTH_S[days[6].getMonth()]} ${days[6].getFullYear()}`;
  const today     = toISO(new Date());

  return (
    <div style={{}}>

      {/* ── Header: nav + stats ── */}
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
        <button
          onClick={() => setWeekBase(d => { const n=new Date(d); n.setDate(n.getDate()-7); return n; })}
          style={{width:36,height:36,borderRadius:10,border:`1.5px solid ${BORDER}`,background:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}
        >
          <ChevronLeft size={18} color={N} />
        </button>

        <div style={{flex:1,textAlign:'center'}}>
          <p style={{fontSize:14,fontWeight:700,color:N,margin:0}}>{weekLabel}</p>
        </div>

        <button
          onClick={() => setWeekBase(d => { const n=new Date(d); n.setDate(n.getDate()+7); return n; })}
          style={{width:36,height:36,borderRadius:10,border:`1.5px solid ${BORDER}`,background:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}
        >
          <ChevronRight size={18} color={N} />
        </button>
      </div>

      {/* ── Occupancy strip ── */}
      {!bookingsQ.isLoading && (
        <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:16,padding:'10px 14px',background:bookedCount>0?`${accent}0D`:'rgba(0,0,0,.04)',borderRadius:12,border:`1px solid ${bookedCount>0?`${accent}30`:BORDER}`}}>
          <div style={{display:'flex',alignItems:'center',gap:6}}>
            {bookedCount>0
              ? <CheckCircle size={15} color={accent} />
              : <Users size={15} color={G3} />}
            <span style={{fontSize:12,fontWeight:700,color:bookedCount>0?accent:G3}}>
              {bookedCount === 0 ? 'Semana libre' : `${bookedCount} turno${bookedCount>1?'s':''} reservado${bookedCount>1?'s':''}`}
            </span>
          </div>
          <div style={{flex:1,height:6,borderRadius:3,background:'rgba(0,0,0,.06)',overflow:'hidden'}}>
            <div style={{height:'100%',width:`${occupancy}%`,background:accent,borderRadius:3,transition:'width .4s'}} />
          </div>
          <span style={{fontSize:11,fontWeight:600,color:G3,flexShrink:0}}>{occupancy}% ocupado</span>
        </div>
      )}

      {bookingsQ.isLoading && <ListSkeleton />}

      {!bookingsQ.isLoading && (
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'separate',borderSpacing:0,fontSize:12}}>
            <thead>
              <tr>
                {/* Turno header */}
                <th style={{
                  width:96,padding:'10px 8px',textAlign:'left',
                  color:G3,fontWeight:700,fontSize:10,textTransform:'uppercase',letterSpacing:'.07em',
                  borderBottom:`2px solid ${BORDER}`,whiteSpace:'nowrap',
                }}>
                  Turno
                </th>
                {days.map((d,i) => {
                  const iso     = toISO(d);
                  const isToday = iso === today;
                  const dayBookings = (bookingsQ.data??[]).filter(b=>b.start_time.startsWith(iso)).length;
                  return (
                    <th key={i} style={{
                      padding:'6px 4px',textAlign:'center',
                      borderBottom:`2px solid ${isToday ? accent : BORDER}`,
                      minWidth:82,
                    }}>
                      <div style={{
                        borderRadius:10,padding:'6px 4px',
                        background: isToday ? `${accent}12` : 'transparent',
                        border: isToday ? `1px solid ${accent}30` : '1px solid transparent',
                      }}>
                        <p style={{fontSize:10,fontWeight:600,color:isToday?accent:G3,margin:0,textTransform:'uppercase',letterSpacing:'.06em'}}>{DAY_NAMES[i]}</p>
                        <p style={{fontSize:18,fontWeight:800,color:isToday?accent:N,margin:0,lineHeight:1.15}}>{d.getDate()}</p>
                        {dayBookings > 0 && (
                          <span style={{
                            display:'inline-block',marginTop:2,
                            fontSize:9,fontWeight:700,color:'#fff',
                            background:accent,borderRadius:999,padding:'1px 6px',
                          }}>
                            {dayBookings}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {blocks.map((block, bi) => (
                <tr key={block.id}>
                  {/* Slot label */}
                  <td style={{
                    padding:'6px 8px 6px 4px',
                    borderBottom:`1px solid ${BORDER}`,
                    verticalAlign:'middle',
                  }}>
                    <div style={{display:'flex',alignItems:'center',gap:6}}>
                      {block.prime && <Star size={10} color={accent} fill={accent} style={{flexShrink:0}} />}
                      <div>
                        <p style={{fontSize:11,fontWeight:700,color:N,margin:0,lineHeight:1.3}}>{block.shortLabel}</p>
                        <p style={{fontSize:9.5,color:G3,margin:0,lineHeight:1.3}}>hasta {block.label.split('–')[1]?.trim()}</p>
                        {block.prime && (
                          <span style={{fontSize:8,fontWeight:800,color:accent,textTransform:'uppercase',letterSpacing:'.05em'}}>prime</span>
                        )}
                      </div>
                    </div>
                  </td>
                  {days.map((d,di) => {
                    const iso     = toISO(d);
                    const booking = grid[iso]?.[block.id];
                    const isToday = iso === today;
                    return (
                      <td key={di} style={{
                        padding:'4px 3px',
                        borderBottom:`1px solid ${BORDER}`,
                        background: isToday ? `${accent}06` : bi%2===0 ? 'rgba(0,0,0,.018)' : '#fff',
                        verticalAlign:'middle',
                      }}>
                        {booking
                          ? <BookedChip booking={booking} accent={accent} accentBga={accentBga}
                              onCancel={() => cancelMut.mutate(booking.id)}
                              onNoShow={() => { if (window.confirm(`¿Marcar NO-SHOW a ${booking.name}? (reservó y no usó/no liberó). Queda registrado y penaliza su reserva anticipada de buena hora.`)) noShowMut.mutate({ id: booking.id, reason: 'NO_SHOW' }); }} />
                          : <FreeSlot prime={block.prime ?? false} accent={accent} />
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!bookingsQ.isLoading && bookedCount === 0 && (
        <div style={{paddingTop:24,textAlign:'center'}}>
          <p style={{fontSize:13,color:G3,fontWeight:500}}>Ningún residente ha reservado turnos esta semana.</p>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminResourcesPage() {
  const [tab, setTab] = useState<ResourceTab | 'OTHER'>('KITCHEN');

  const tabs: { id: ResourceTab | 'OTHER'; label: string; icon: React.ReactNode; color: string }[] = [
    { id:'KITCHEN', label:'Cocina',       icon:<Utensils size={14} strokeWidth={2.2}/>,      color:OR },
    { id:'LAUNDRY', label:'Lavandería',   icon:<WashingMachine size={14} strokeWidth={2.2}/>, color:T  },
    { id:'OTHER',   label:'Otras áreas',  icon:<CalendarDays size={14} strokeWidth={2}/>,     color:N  },
  ];

  return (
    <div style={{maxWidth:1400}}>

      {/* ── Page header ── */}
      <div style={{marginBottom:20}}>
        <p style={{fontSize:24,fontWeight:700,color:N,letterSpacing:'-.5px',margin:0,lineHeight:1.15}}>Horarios de Áreas Comunes</p>
        <p style={{fontSize:12,color:G3,marginTop:2,margin:0}}>Vista semanal · turnos reservados por residentes</p>
      </div>

      {/* ── Tab bar ── */}
      <div style={{display:'flex',gap:8,marginBottom:20,padding:'4px',background:'rgba(0,0,0,.06)',borderRadius:14,width:'fit-content'}}>
        {tabs.map(t => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                height:38,paddingInline:18,borderRadius:10,
                background: active ? '#fff' : 'transparent',
                color: active ? t.color : G3,
                fontSize:13,fontWeight:active?700:500,
                border:'none',cursor:'pointer',
                display:'flex',alignItems:'center',gap:7,
                boxShadow: active ? '0 2px 8px rgba(0,0,0,.08)' : 'none',
                transition:'all .15s',
              }}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── Content ── */}
      <div style={{background:'#fff',border:`1px solid ${BORDER}`,borderRadius:16,padding:20,boxShadow:'0 2px 8px rgba(0,0,0,.06)'}}>
        {tab === 'KITCHEN' && <WeeklyCalendar resourceType="KITCHEN" />}
        {tab === 'LAUNDRY' && <WeeklyCalendar resourceType="LAUNDRY" />}
        {tab === 'OTHER'   && (
          <div style={{padding:'40px 0',textAlign:'center'}}>
            <div style={{width:48,height:48,borderRadius:14,background:'rgba(0,0,0,.06)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 12px'}}>
              <CalendarDays size={24} color={G3} />
            </div>
            <p style={{fontSize:14,fontWeight:600,color:N,margin:'0 0 4px'}}>Otras áreas</p>
            <p style={{fontSize:12,color:G3,margin:0}}>Gimnasio, parking y otras áreas comunes — próximamente.</p>
          </div>
        )}
      </div>

      {/* ── Legend ── */}
      <div style={{display:'flex',flexWrap:'wrap',gap:12,marginTop:14,padding:'10px 14px',background:'rgba(0,0,0,.02)',borderRadius:10,border:`1px solid ${BORDER}`}}>
        <span style={{fontSize:11,fontWeight:600,color:G3,marginRight:4}}>Leyenda:</span>
        {[
          { label:'Turno reservado',         bg:'rgba(0,0,0,.05)', bdr:'rgba(0,0,0,.35)', dot:T },
          { label:'Disponible',              bg:'transparent',           bdr:'rgba(0,0,0,.2)',    dot:'transparent', dashed:true },
        ].map((l,i) => (
          <div key={i} style={{display:'flex',alignItems:'center',gap:6}}>
            <div style={{
              width:20,height:14,borderRadius:4,
              background:l.bg,
              border:`1.5px ${l.dashed?'dashed':'solid'} ${l.bdr}`,
            }} />
            <span style={{fontSize:11,color:G3}}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
