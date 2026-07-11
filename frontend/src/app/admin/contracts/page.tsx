'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Home, Search, Plus, X } from 'lucide-react';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Pagination } from '@/components/ui/pagination';
import { formatMoney, formatDate } from '@/lib/utils';
import { useContractsPaged, useCreateContract } from '@/features/contracts/hooks';
import { useResidents } from '@/features/residents/hooks';
import { useProperties, useRooms } from '@/features/properties/hooks';

const N      = '#1D1D1F';
const T      = '#0071E3';
const G3     = '#8FA0B0';
const BORDER = 'rgba(0,0,0,.07)';
const FILL   = '#F5F5F7';

const STATUS_OPTIONS = [
  { value: 'all',             label: 'Todos' },
  { value: 'DRAFT',           label: 'Borrador' },
  { value: 'SENT',            label: 'Enviado' },
  { value: 'SIGNED',          label: 'Firmado' },
  { value: 'ACTIVE',          label: 'Activo' },
  { value: 'FINISHED',        label: 'Finalizado' },
  { value: 'EVICTION_NOTICE', label: 'Aviso desalojo' },
];

const EMPTY_FORM = {
  resident_id: '',
  property_id: '',
  room_id: '',
  start_date: '',
  end_date: '',
  monthly_rent: '',
  deposit_amount: '',
};

const fieldStyle: React.CSSProperties = {
  width: '100%',
  height: 40,
  borderRadius: 10,
  border: `1.5px solid ${BORDER}`,
  padding: '0 12px',
  fontSize: 13,
  color: N,
  background: FILL,
  outline: 'none',
  boxSizing: 'border-box',
  appearance: 'none',
  WebkitAppearance: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: G3,
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: '.05em',
};

function NewContractDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const residents      = useResidents();
  const properties     = useProperties();
  const rooms          = useRooms(form.property_id || undefined, 'AVAILABLE');
  const createContract = useCreateContract();

  const set = (key: keyof typeof form, val: string) => setForm(f => ({ ...f, [key]: val }));

  const canSubmit =
    form.resident_id && form.property_id && form.room_id &&
    form.start_date && form.end_date && form.monthly_rent && form.deposit_amount;

  async function handleSubmit() {
    setError('');
    try {
      const contract = await createContract.mutateAsync({
        resident_id:    form.resident_id,
        property_id:    form.property_id,
        room_id:        form.room_id,
        start_date:     form.start_date,
        end_date:       form.end_date,
        monthly_rent:   Number(form.monthly_rent),
        deposit_amount: Number(form.deposit_amount),
      });
      router.push(`/admin/contracts/${contract.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al crear el contrato');
    }
  }

  return (
    <div style={{ position:'fixed', inset:0, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,.45)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:460, borderRadius:20, background:'#fff', boxShadow:'0 24px 80px rgba(0,0,0,.22)', overflow:'hidden' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:`1px solid ${BORDER}` }}>
          <p style={{ fontSize:16, fontWeight:700, color:N, margin:0 }}>Nuevo Contrato</p>
          <button onClick={onClose} style={{ width:28, height:28, borderRadius:999, border:'none', background:'rgba(0,0,0,.07)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
            <X size={14} strokeWidth={2.5} color={N} />
          </button>
        </div>

        {/* Form */}
        <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:13, maxHeight:'62vh', overflowY:'auto' }}>

          <div>
            <label style={labelStyle}>Residente *</label>
            <select style={fieldStyle} value={form.resident_id} onChange={e => set('resident_id', e.target.value)}>
              <option value="">Seleccionar residente…</option>
              {(residents.data ?? []).map(r => (
                <option key={r.id} value={r.id}>
                  {[r.first_name, r.last_name].filter(Boolean).join(' ')}{r.email ? ` — ${r.email}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Propiedad *</label>
            <select style={fieldStyle} value={form.property_id} onChange={e => { set('property_id', e.target.value); set('room_id', ''); }}>
              <option value="">Seleccionar propiedad…</option>
              {(properties.data ?? []).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {form.property_id && (
            <div>
              <label style={labelStyle}>Habitación disponible *</label>
              {rooms.isLoading ? (
                <p style={{ fontSize:12, color:G3, margin:0 }}>Cargando habitaciones…</p>
              ) : (rooms.data ?? []).length === 0 ? (
                <p style={{ fontSize:12, color:'#FF3B30', margin:0 }}>No hay habitaciones disponibles en esta propiedad.</p>
              ) : (
                <select style={fieldStyle} value={form.room_id} onChange={e => set('room_id', e.target.value)}>
                  <option value="">Seleccionar habitación…</option>
                  {(rooms.data ?? []).map(r => (
                    <option key={r.id} value={r.id}>{r.name} — {String(r.monthly_rent)} USD/mes</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            <div>
              <label style={labelStyle}>Inicio *</label>
              <input type="date" style={fieldStyle} value={form.start_date} onChange={e => set('start_date', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Fin *</label>
              <input type="date" style={fieldStyle} value={form.end_date} onChange={e => set('end_date', e.target.value)} />
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            <div>
              <label style={labelStyle}>Renta mensual (USD) *</label>
              <input type="number" min="0" placeholder="850" style={fieldStyle} value={form.monthly_rent} onChange={e => set('monthly_rent', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Depósito (USD) *</label>
              <input type="number" min="0" placeholder="850" style={fieldStyle} value={form.deposit_amount} onChange={e => set('deposit_amount', e.target.value)} />
            </div>
          </div>

          {error && (
            <div style={{ borderRadius:10, background:'rgba(255,59,48,.08)', border:'1px solid rgba(255,59,48,.2)', padding:'10px 14px' }}>
              <p style={{ fontSize:12, color:'#FF3B30', margin:0 }}>{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display:'flex', gap:10, padding:'14px 20px', borderTop:`1px solid ${BORDER}` }}>
          <button onClick={onClose} style={{ flex:1, height:42, borderRadius:12, border:`1px solid ${BORDER}`, background:'#fff', fontSize:14, fontWeight:600, color:N, cursor:'pointer' }}>
            Cancelar
          </button>
          <button
            disabled={!canSubmit || createContract.isPending}
            onClick={handleSubmit}
            style={{ flex:1, height:42, borderRadius:12, border:'none', background: canSubmit && !createContract.isPending ? T : 'rgba(0,0,0,.15)', fontSize:14, fontWeight:700, color:'#fff', cursor: canSubmit && !createContract.isPending ? 'pointer' : 'not-allowed', transition:'background .15s' }}
          >
            {createContract.isPending ? 'Creando…' : 'Crear contrato'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ContractsPage() {
  const [status,     setStatus]     = useState('all');
  const [query,      setQuery]      = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [limit,      setLimit]      = useState(50);
  const [offset,     setOffset]     = useState(0);

  const filters = status === 'all' ? {} : { status };

  useEffect(() => { setOffset(0); }, [status, query]);

  const { data, isLoading, isError, error, refetch } = useContractsPaged(filters, limit, offset);

  const rows  = data?.data ?? [];
  const total = data?.total ?? 0;

  const filteredRows = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((c) => {
      const name = [c.first_name, c.last_name].filter(Boolean).join(' ').toLowerCase();
      return (
        c.contract_number?.toLowerCase().includes(q) ||
        name.includes(q) ||
        c.property_name?.toLowerCase().includes(q)
      );
    });
  }, [rows, query]);

  return (
    <div>
      {/* Page header */}
      <div className="lolo-ph" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <p style={{ fontSize:24, fontWeight:700, color:N, letterSpacing:'-.5px', margin:0, lineHeight:1.15 }}>Contratos</p>
          <p style={{ fontSize:12, color:G3, marginTop:2 }}>Licencias de uso de habitación entre residentes y propiedades.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          style={{ display:'flex', alignItems:'center', gap:6, height:36, padding:'0 16px', borderRadius:10, background:T, border:'none', color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer' }}
        >
          <Plus size={15} strokeWidth={2.5} /> Nuevo contrato
        </button>
      </div>

      {showCreate && <NewContractDialog onClose={() => setShowCreate(false)} />}

      {/* Toolbar */}
      <div style={{ display:'flex', gap:10, marginBottom:16 }}>
        <div style={{ position:'relative', flex:1 }}>
          <Search size={15} strokeWidth={2} color={G3} style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }} />
          <input
            placeholder="Buscar por #, residente o propiedad…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ width:'100%', height:38, borderRadius:10, border:`1.5px solid ${BORDER}`, paddingLeft:34, paddingRight:12, fontSize:13, color:N, background:FILL, outline:'none', boxSizing:'border-box' }}
          />
        </div>
        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          style={{ height:38, borderRadius:10, border:`1.5px solid ${BORDER}`, padding:'0 12px', fontSize:13, color:N, background:FILL, outline:'none', cursor:'pointer', minWidth:150, appearance:'none', WebkitAppearance:'none' }}
        >
          {STATUS_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {isLoading && <ListSkeleton />}
      {isError   && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filteredRows.length === 0 && (
        <EmptyState
          title={query ? 'Sin resultados' : 'Sin contratos'}
          description={query ? 'Prueba otra búsqueda.' : 'Crea el primer contrato con el botón de arriba.'}
          action={!query ? (
            <button
              onClick={() => setShowCreate(true)}
              style={{ marginTop:8, display:'flex', alignItems:'center', gap:6, height:36, padding:'0 16px', borderRadius:10, background:T, border:'none', color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer' }}
            >
              <Plus size={15} strokeWidth={2.5} /> Nuevo contrato
            </button>
          ) : undefined}
        />
      )}

      {!isLoading && !isError && filteredRows.length > 0 && (
        <>
          <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
            {filteredRows.map((contract) => {
              const name     = [contract.first_name, contract.last_name].filter(Boolean).join(' ') || 'Residente desconocido';
              const initials = [contract.first_name?.[0], contract.last_name?.[0]].filter(Boolean).join('').toUpperCase() || '?';
              return (
                <Link key={contract.id} href={`/admin/contracts/${contract.id}`}>
                  <div
                    style={{ padding:'14px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, cursor:'pointer', transition:'background .15s' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
                  >
                    <div style={{ display:'flex', alignItems:'center', gap:12, minWidth:0 }}>
                      <div style={{ width:36, height:36, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <span style={{ fontSize:12, fontWeight:700, color:N }}>{initials}</span>
                      </div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <p style={{ fontWeight:600, fontSize:13, color:N, margin:0 }}>{contract.contract_number}</p>
                          <StatusBadge status={contract.status} />
                        </div>
                        <p style={{ fontSize:12, color:G3, margin:'2px 0 0' }}>{name}</p>
                        <div style={{ marginTop:2, display:'flex', flexWrap:'wrap', alignItems:'center', gap:12, fontSize:11, color:G3 }}>
                          {contract.property_name && (
                            <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                              <Home size={12} strokeWidth={1.75} />
                              {contract.property_name}{contract.room_name ? ` · ${contract.room_name}` : ''}
                            </span>
                          )}
                          <span>{formatDate(contract.start_date)} – {formatDate(contract.end_date)}</span>
                          <span>{formatMoney(contract.monthly_rent)}/mes</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} strokeWidth={2} color={G3} style={{ flexShrink:0 }} />
                  </div>
                </Link>
              );
            })}
          </div>
          <Pagination
            total={query.trim() ? filteredRows.length + offset : total}
            limit={limit}
            offset={offset}
            onOffsetChange={setOffset}
            onLimitChange={setLimit}
          />
        </>
      )}
    </div>
  );
}
