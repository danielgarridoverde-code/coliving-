'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { useFinancialOverview, usePropertyRoomsBreakdown } from '@/features/finance/hooks';
import { useProperties } from '@/features/properties/hooks';
import { useExpenses } from '@/features/finance-ops/hooks';
import type { MonthlyPropertyRow, MonthlyRoomRow } from '@/types/finance';

// ── design tokens ─────────────────────────────────────────────────────────────
const NAVY  = '#1D1D1F';
const TEAL  = '#0071E3';
const TERRA = '#E07A5F';
const GREEN = '#3DAA6E';
const RED   = '#FF3B30';
const G2    = '#8FA0B0';
const G3    = '#B8C5D0';
const BEIGE = '#F8F6F2';
const BORDER = 'rgba(0,0,0,0.09)';

const MONTH_SHORT: Record<string, string> = {
  '01':'Ene','02':'Feb','03':'Mar','04':'Abr','05':'May','06':'Jun',
  '07':'Jul','08':'Ago','09':'Sep','10':'Oct','11':'Nov','12':'Dic',
};

const CAT_LABEL: Record<string, string> = {
  OTHER:'Hipoteca / Otro', WATER:'Agua', ELECTRICITY:'Electricidad',
  CLEANING:'Basura / Limpieza', INTERNET:'Internet', REPAIRS:'Reparaciones',
  MAINTENANCE:'Mantenimiento', SUPPLIES:'Suministros',
};

// ── helpers ───────────────────────────────────────────────────────────────────
function fmt(n: number) {
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
}

function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}

type Period = '1m'|'3m'|'6m'|'1y'|'all';

// Normalize month: "2026-01-01" → "2026-01"
function normMonth(m: string): string {
  return m.slice(0, 7);
}

function lastDataMonth(rows: {month: string; gross_income?: unknown; operating_expenses?: unknown; income_collected?: unknown}[]): string {
  // Find the latest month that has actual data (non-zero)
  const withData = rows.filter(r =>
    Number(r.gross_income ?? r.income_collected ?? 0) > 0 ||
    Number(r.operating_expenses ?? 0) > 0
  );
  if (withData.length) {
    return withData.reduce((best, r) => normMonth(r.month) > best ? normMonth(r.month) : best, '0000-00');
  }
  // fallback: latest month in set
  return rows.reduce((best, r) => normMonth(r.month) > best ? normMonth(r.month) : best, '0000-00');
}

function filterRows(rows: MonthlyPropertyRow[], period: Period): MonthlyPropertyRow[] {
  if (!rows.length || period === 'all') return rows;
  const last = lastDataMonth(rows);
  const from: Record<Period, string> = {
    '1m': last, '3m': addMonths(last,-2), '6m': addMonths(last,-5),
    '1y': addMonths(last,-11), 'all': '0000-00',
  };
  return rows.filter(r => normMonth(r.month) >= from[period] && normMonth(r.month) <= last);
}

function filterRoomRows(rows: MonthlyRoomRow[], period: Period): MonthlyRoomRow[] {
  if (!rows.length || period === 'all') return rows;
  const last = lastDataMonth(rows);
  const from: Record<Period, string> = {
    '1m': last, '3m': addMonths(last,-2), '6m': addMonths(last,-5),
    '1y': addMonths(last,-11), 'all': '0000-00',
  };
  return rows.filter(r => normMonth(r.month) >= from[period] && normMonth(r.month) <= last);
}

function downloadCSV(monthly: MonthlyPropertyRow[], roomRows: MonthlyRoomRow[]) {
  const lines = ['Mes,Ingresos,Gastos,NOI'];
  const agg: Record<string,{ing:number;gas:number}> = {};
  monthly.forEach(r => {
    if (!agg[r.month]) agg[r.month] = {ing:0,gas:0};
    agg[r.month].ing += Number(r.gross_income);
    agg[r.month].gas += Number(r.operating_expenses);
  });
  Object.entries(agg).sort(([a],[b])=>a>b?1:-1).forEach(([m,v])=>{
    lines.push(`${m},${v.ing},${v.gas},${v.ing-v.gas}`);
  });
  if (roomRows.length) {
    lines.push('','Habitación,Ingresos cobrados');
    const byRoom: Record<string,number> = {};
    roomRows.forEach(r => { byRoom[r.room_name] = (byRoom[r.room_name]||0)+Number(r.income_collected); });
    Object.entries(byRoom).sort().forEach(([r,v])=>lines.push(`${r},${v}`));
  }
  const blob = new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'reporte-financiero.csv'; a.click();
  URL.revokeObjectURL(url);
}

// ── SVG bar chart ─────────────────────────────────────────────────────────────
interface ChartData { m: string; ing: number; gas: number; noi: number }

function BarChart({ data }: { data: ChartData[] }) {
  if (!data.length) {
    return <p style={{textAlign:'center',color:G3,padding:'40px 0',fontSize:13}}>Sin datos para este período</p>;
  }
  const maxVal = Math.max(...data.map(d => Math.max(d.ing, d.gas)), 1);
  const H = 140, PL = 42, PR = 8, PB = 24, PT = 12;
  const cols = data.length;
  const colW = Math.max(32, Math.floor((560 - PL - PR) / cols));
  const bW   = Math.max(6, Math.min(22, colW / 2 - 3));
  const chartW = cols * colW + PL + PR;

  return (
    <div style={{overflowX:'auto'}}>
      <svg viewBox={`0 0 ${chartW} ${H+PT+PB}`} style={{width:'100%',minWidth:260,maxWidth:'100%',overflow:'visible'}}>
        {/* Grid lines */}
        {[0.25,0.5,0.75,1].map(f => {
          const y = PT + H - f * H;
          const lbl = maxVal * f;
          const txt = lbl >= 1000 ? `$${Math.round(lbl/1000)}k` : `$${Math.round(lbl)}`;
          return (
            <g key={f}>
              <line x1={PL} y1={y} x2={chartW-PR} y2={y} stroke={BORDER} strokeWidth={1}/>
              <text x={PL-4} y={y+4} fontSize={8} fill={G3} textAnchor="end">{txt}</text>
            </g>
          );
        })}
        {/* X axis */}
        <line x1={PL} y1={PT+H} x2={chartW-PR} y2={PT+H} stroke={BORDER} strokeWidth={1}/>
        {/* Bars */}
        {data.map((d, i) => {
          const cx  = PL + i * colW + colW / 2;
          const ingH = d.ing / maxVal * H;
          const gasH = d.gas / maxVal * H;
          const dotY = d.noi >= 0 ? PT + H - ingH - 6 : PT + H - gasH - 6;
          const dotColor = d.noi >= 0 ? GREEN : RED;
          return (
            <g key={d.m}>
              <rect x={cx-bW-1} y={PT+H-ingH} width={bW} height={ingH} rx={3} fill={TEAL} opacity={0.85}/>
              <rect x={cx+1}    y={PT+H-gasH}  width={bW} height={gasH} rx={3} fill={TERRA} opacity={0.8}/>
              <circle cx={cx} cy={dotY} r={3} fill={dotColor}/>
              <text x={cx} y={PT+H+15} fontSize={8.5} fill={G2} textAnchor="middle">
                {MONTH_SHORT[d.m.slice(5,7)] || d.m.slice(5,7)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────
export default function ResumenFinancieroPage() {
  const [period, setPeriod] = useState<Period>('6m');

  const { data: ov25 = [] } = useFinancialOverview(2025);
  const { data: ov26 = [] } = useFinancialOverview(2026);
  const allOverview = useMemo(() => [...ov25, ...ov26], [ov25, ov26]);

  const { data: props = [] } = useProperties();
  const propId = props[0]?.id ?? null;

  const { data: rooms25 = [] } = usePropertyRoomsBreakdown(propId, 2025);
  const { data: rooms26 = [] } = usePropertyRoomsBreakdown(propId, 2026);
  const allRooms = useMemo(() => [...rooms25, ...rooms26], [rooms25, rooms26]);

  const { data: allExpenses = [] } = useExpenses(propId ?? undefined);

  const filtered    = useMemo(() => filterRows(allOverview, period),      [allOverview, period]);
  const filtRooms   = useMemo(() => filterRoomRows(allRooms, period),     [allRooms, period]);

  // Monthly P&L aggregation — strip generate_series padding (zero months)
  const monthly = useMemo(() => {
    const agg: Record<string,ChartData> = {};
    filtered.forEach(r => {
      const key = normMonth(r.month);
      if (!agg[key]) agg[key] = {m:key, ing:0, gas:0, noi:0};
      agg[key].ing += Number(r.gross_income);
      agg[key].gas += Number(r.operating_expenses);
      agg[key].noi += Number(r.noi);
    });
    return Object.values(agg)
      .filter(d => d.ing > 0 || d.gas > 0)
      .sort((a,b) => a.m > b.m ? 1 : -1);
  }, [filtered]);

  // KPIs
  const kpis = useMemo(() => {
    const ing  = filtered.reduce((s,r) => s+Number(r.gross_income), 0);
    const gas  = filtered.reduce((s,r) => s+Number(r.operating_expenses), 0);
    const noi  = ing - gas;
    const roi  = gas > 0 ? ((noi/gas)*100).toFixed(1) : '—';
    const occ  = filtered.length
      ? filtered.filter(r => Number(r.vacancy_loss) === 0).length / filtered.length * 100
      : 0;
    return { ing, gas, noi, roi, occ: Math.round(occ) };
  }, [filtered]);

  // Income by room
  const byRoom = useMemo(() => {
    const map: Record<string,{name:string;total:number;count:number}> = {};
    filtRooms.forEach(r => {
      if (!map[r.room_id]) map[r.room_id] = {name:r.room_name,total:0,count:0};
      map[r.room_id].total += Number(r.income_collected);
      if (Number(r.income_collected) > 0) map[r.room_id].count++;
    });
    return Object.values(map).sort((a,b) => b.total-a.total);
  }, [filtRooms]);

  // Expenses by category (filter by period)
  const byCat = useMemo(() => {
    const last = monthly[monthly.length-1]?.m;
    const from = monthly[0]?.m;
    if (!last || !from) return [];
    // expense_date is "YYYY-MM-DD"; compare by YYYY-MM prefix
    const inRange = allExpenses.filter(e => {
      const em = e.expense_date.slice(0,7);
      return em >= from && em <= last;
    });
    const map: Record<string,number> = {};
    inRange.forEach(e => { map[e.category] = (map[e.category]||0)+Number(e.amount); });
    return Object.entries(map).map(([c,t])=>({c,t})).sort((a,b)=>b.t-a.t);
  }, [allExpenses, monthly]);

  const totalIng = kpis.ing;
  const totalGas = kpis.gas;
  const totalCat = byCat.reduce((s,x)=>s+x.t,0);

  const PERIODS: {key: Period; label: string}[] = [
    {key:'1m',label:'1m'},{key:'3m',label:'3m'},{key:'6m',label:'6m'},
    {key:'1y',label:'1 año'},{key:'all',label:'Todo'},
  ];

  return (
    <div style={{padding:'24px',maxWidth:1100,margin:'0 auto'}}>

      {/* Header */}
      <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20,gap:12,flexWrap:'wrap'}}>
        <div>
          <p style={{fontSize:24,fontWeight:700,color:NAVY,margin:0,letterSpacing:'-.5px',lineHeight:1.15}}>Resumen Financiero</p>
          <p style={{fontSize:13,color:G2,margin:'3px 0 0'}}>Ingresos, gastos y rentabilidad · Raspberry Lane</p>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          {/* Period tabs */}
          <div style={{display:'flex',border:`1px solid ${BORDER}`,borderRadius:10,overflow:'hidden',background:'#fff'}}>
            {PERIODS.map(p => (
              <button key={p.key} onClick={()=>setPeriod(p.key)}
                style={{
                  padding:'7px 14px',fontSize:12,fontWeight:600,border:'none',cursor:'pointer',
                  background: period===p.key ? NAVY : 'transparent',
                  color: period===p.key ? '#fff' : G2,
                  transition:'all .15s',
                }}>
                {p.label}
              </button>
            ))}
          </div>
          {/* CSV */}
          <button onClick={()=>downloadCSV(filtered,filtRooms)}
            style={{display:'flex',alignItems:'center',gap:6,height:34,padding:'0 14px',
              fontSize:12,fontWeight:600,border:`1px solid ${BORDER}`,borderRadius:10,
              background:'#fff',color:NAVY,cursor:'pointer'}}>
            <Download size={13}/>CSV
          </button>
        </div>
      </div>

      {/* KPI chips */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:10,marginBottom:18}}>
        {[
          {l:'Ingresos',  v:fmt(kpis.ing), c:GREEN,  s:'cobrado en el período'},
          {l:'Gastos',    v:fmt(kpis.gas), c:TERRA,  s:'egresos totales'},
          {l:'Neto',      v:fmt(kpis.noi), c:kpis.noi>=0?GREEN:RED,  s:kpis.noi>=0?'superávit':'déficit'},
          {l:'ROI',       v:typeof kpis.roi==='string'?kpis.roi:kpis.roi+'%', c:Number(kpis.roi)>=10?GREEN:TERRA, s:'neto / gastos'},
          {l:'Ocupación', v:kpis.occ+'%',  c:TEAL,   s:'meses con 0 vacante'},
        ].map(k => (
          <div key={k.l} style={{padding:'14px 16px',background:'#fff',border:`1px solid ${BORDER}`,borderRadius:14,textAlign:'center'}}>
            <p style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:G3,margin:0}}>{k.l}</p>
            <p style={{fontSize:20,fontWeight:700,color:k.c,margin:'7px 0 4px'}}>{k.v}</p>
            <p style={{fontSize:10,color:G3,margin:0}}>{k.s}</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div style={{background:'#fff',border:`1px solid ${BORDER}`,borderRadius:14,padding:'18px 20px',marginBottom:14}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <p style={{fontSize:13,fontWeight:700,color:NAVY,margin:0}}>Ingresos vs Gastos</p>
          <div style={{display:'flex',gap:14,alignItems:'center'}}>
            {[
              {color:TEAL,  label:'Ingresos', round:false},
              {color:TERRA, label:'Gastos',   round:false},
              {color:GREEN, label:'NOI +',    round:true },
            ].map(leg=>(
              <span key={leg.label} style={{display:'flex',alignItems:'center',gap:5,fontSize:11.5,color:G2}}>
                <span style={{
                  width:leg.round?8:10,height:leg.round?8:10,
                  borderRadius:leg.round?'50%':'2px',
                  background:leg.color,display:'inline-block',
                }}/>
                {leg.label}
              </span>
            ))}
          </div>
        </div>
        <BarChart data={monthly}/>
      </div>

      {/* P&L table */}
      <div style={{background:'#fff',border:`1px solid ${BORDER}`,borderRadius:14,overflow:'hidden',marginBottom:14}}>
        <div style={{padding:'14px 18px',borderBottom:`1px solid rgba(0,0,0,.06)`,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <p style={{fontSize:13,fontWeight:700,color:NAVY,margin:0}}>P&L Mensual</p>
          <p style={{fontSize:11,color:G3,margin:0}}>{monthly.length} meses</p>
        </div>
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead>
              <tr style={{background:'rgba(0,0,0,.02)'}}>
                {['Mes','Ingresos','Gastos','Neto','Balance'].map(h=>(
                  <th key={h} style={{padding:'8px 18px',fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',color:G3,textAlign:h==='Mes'?'left':'right'}}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthly.map(mo => {
                const n = mo.noi;
                const barPct = mo.ing > 0 ? Math.min(Math.abs(n)/mo.ing*100, 100) : 0;
                return (
                  <tr key={mo.m} style={{borderBottom:`0.5px solid rgba(0,0,0,.06)`}}>
                    <td style={{padding:'10px 18px',fontSize:13,fontWeight:600,color:NAVY}}>
                      {MONTH_SHORT[mo.m.slice(5,7)] || mo.m.slice(5,7)} {mo.m.slice(0,4)}
                    </td>
                    <td style={{padding:'10px 18px',fontSize:13,fontWeight:600,textAlign:'right',color:GREEN}}>{fmt(mo.ing)}</td>
                    <td style={{padding:'10px 18px',fontSize:13,textAlign:'right',color:TERRA}}>{mo.gas?fmt(mo.gas):'—'}</td>
                    <td style={{padding:'10px 18px',fontSize:13,fontWeight:700,textAlign:'right',color:n>=0?GREEN:RED}}>{fmt(n)}</td>
                    <td style={{padding:'10px 18px',width:120}}>
                      <div style={{height:6,background:'rgba(0,0,0,.05)',borderRadius:3,overflow:'hidden'}}>
                        <div style={{height:'100%',width:`${barPct}%`,background:n>=0?GREEN:RED,borderRadius:3,transition:'width .3s'}}/>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{background:'rgba(0,0,0,.04)'}}>
                <td style={{padding:'10px 18px',fontSize:12.5,fontWeight:700,color:NAVY}}>TOTAL</td>
                <td style={{padding:'10px 18px',fontSize:12.5,fontWeight:700,textAlign:'right',color:GREEN}}>{fmt(totalIng)}</td>
                <td style={{padding:'10px 18px',fontSize:12.5,fontWeight:700,textAlign:'right',color:TERRA}}>{fmt(totalGas)}</td>
                <td style={{padding:'10px 18px',fontSize:12.5,fontWeight:700,textAlign:'right',color:kpis.noi>=0?GREEN:RED}}>{fmt(kpis.noi)}</td>
                <td/>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Two columns */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>

        {/* Ingresos por habitación */}
        <div style={{background:'#fff',border:`1px solid ${BORDER}`,borderRadius:14,overflow:'hidden'}}>
          <div style={{padding:'14px 18px',borderBottom:`1px solid rgba(0,0,0,.06)`}}>
            <p style={{fontSize:13,fontWeight:700,color:NAVY,margin:0}}>Ingresos por habitación</p>
          </div>
          {byRoom.length === 0 ? (
            <p style={{padding:'24px',textAlign:'center',color:G3,fontSize:13}}>Sin datos</p>
          ) : byRoom.map(r => {
            const pct = totalIng > 0 ? Math.round(r.total/totalIng*100) : 0;
            return (
              <div key={r.name} style={{padding:'10px 18px',borderBottom:`0.5px solid rgba(0,0,0,.04)`}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
                  <span style={{fontSize:11,fontWeight:700,padding:'2px 9px',background:'rgba(0,0,0,.05)',color:NAVY,borderRadius:999}}>
                    Hab. {r.name}
                  </span>
                  <span style={{flex:1,fontSize:12,color:G3}}>{r.count} pago{r.count!==1?'s':''}</span>
                  <span style={{fontSize:13,fontWeight:700,color:GREEN}}>{fmt(r.total)}</span>
                  <span style={{fontSize:10.5,fontWeight:600,color:G3}}>{pct}%</span>
                </div>
                <div style={{height:5,background:'rgba(0,0,0,.05)',borderRadius:3,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${pct}%`,background:TEAL,borderRadius:3}}/>
                </div>
              </div>
            );
          })}
          <div style={{padding:'10px 18px',background:'rgba(0,0,0,.02)'}}>
            <span style={{fontSize:12,fontWeight:700,color:NAVY}}>Total: {fmt(totalIng)}</span>
          </div>
        </div>

        {/* Gastos por categoría */}
        <div style={{background:'#fff',border:`1px solid ${BORDER}`,borderRadius:14,overflow:'hidden'}}>
          <div style={{padding:'14px 18px',borderBottom:`1px solid rgba(0,0,0,.06)`}}>
            <p style={{fontSize:13,fontWeight:700,color:NAVY,margin:0}}>Gastos por categoría</p>
          </div>
          {byCat.length === 0 ? (
            <p style={{padding:'24px',textAlign:'center',color:G3,fontSize:13}}>Sin gastos registrados</p>
          ) : byCat.map(x => {
            const pct = totalCat > 0 ? Math.round(x.t/totalCat*100) : 0;
            return (
              <div key={x.c} style={{padding:'10px 18px',borderBottom:`0.5px solid rgba(0,0,0,.04)`}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
                  <span style={{flex:1,fontSize:12,fontWeight:500,color:NAVY}}>{CAT_LABEL[x.c]||x.c}</span>
                  <span style={{fontSize:13,fontWeight:700,color:TERRA}}>{fmt(x.t)}</span>
                  <span style={{fontSize:10.5,fontWeight:600,color:G3}}>{pct}%</span>
                </div>
                <div style={{height:5,background:'rgba(0,0,0,.05)',borderRadius:3,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${pct}%`,background:TERRA,borderRadius:3,opacity:.8}}/>
                </div>
              </div>
            );
          })}
          <div style={{padding:'10px 18px',background:'rgba(0,0,0,.02)'}}>
            <span style={{fontSize:12,fontWeight:700,color:NAVY}}>Total: {fmt(totalCat)}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
