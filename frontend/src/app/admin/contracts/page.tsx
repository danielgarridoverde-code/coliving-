'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, FileText, Home, Search, Plus, X } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import { useContractsPaged, useCreateContract } from '@/features/contracts/hooks';
import { useResidents } from '@/features/residents/hooks';
import { useProperties, useRooms } from '@/features/properties/hooks';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'SENT', label: 'Enviado' },
  { value: 'SIGNED', label: 'Firmado' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'FINISHED', label: 'Finalizado' },
  { value: 'EVICTION_NOTICE', label: 'Aviso de desalojo' },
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

function NewContractDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const residents = useResidents();
  const properties = useProperties();
  const rooms = useRooms(form.property_id || undefined, 'AVAILABLE');
  const createContract = useCreateContract();

  const set = (key: keyof typeof form, val: string) => setForm(f => ({ ...f, [key]: val }));

  const canSubmit = form.resident_id && form.property_id && form.room_id && form.start_date && form.end_date && form.monthly_rent && form.deposit_amount;

  async function handleSubmit() {
    setError('');
    try {
      const contract = await createContract.mutateAsync({
        resident_id: form.resident_id,
        property_id: form.property_id,
        room_id: form.room_id,
        start_date: form.start_date,
        end_date: form.end_date,
        monthly_rent: Number(form.monthly_rent),
        deposit_amount: Number(form.deposit_amount),
      });
      router.push(`/admin/contracts/${contract.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al crear el contrato');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-semibold">Nuevo Contrato</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Residente *</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              value={form.resident_id}
              onChange={e => set('resident_id', e.target.value)}
            >
              <option value="">Seleccionar residente...</option>
              {(residents.data ?? []).map(r => (
                <option key={r.id} value={r.id}>
                  {[r.first_name, r.last_name].filter(Boolean).join(' ')} {r.email ? `— ${r.email}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Propiedad *</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              value={form.property_id}
              onChange={e => { set('property_id', e.target.value); set('room_id', ''); }}
            >
              <option value="">Seleccionar propiedad...</option>
              {(properties.data ?? []).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {form.property_id && (
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Habitación disponible *
              </label>
              {rooms.isLoading ? (
                <p className="text-xs text-muted-foreground">Cargando habitaciones...</p>
              ) : (rooms.data ?? []).length === 0 ? (
                <p className="text-xs text-red-500">No hay habitaciones disponibles en esta propiedad.</p>
              ) : (
                <select
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                  value={form.room_id}
                  onChange={e => set('room_id', e.target.value)}
                >
                  <option value="">Seleccionar habitación...</option>
                  {(rooms.data ?? []).map(r => (
                    <option key={r.id} value={r.id}>{r.name} — {String(r.monthly_rent)} USD/mes</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Inicio *</label>
              <input
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.start_date}
                onChange={e => set('start_date', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Fin *</label>
              <input
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.end_date}
                onChange={e => set('end_date', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Renta mensual (USD) *</label>
              <input
                type="number"
                min="0"
                placeholder="850"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.monthly_rent}
                onChange={e => set('monthly_rent', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Depósito (USD) *</label>
              <input
                type="number"
                min="0"
                placeholder="850"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                value={form.deposit_amount}
                onChange={e => set('deposit_amount', e.target.value)}
              />
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600">{error}</p>}
        </div>
        <div className="flex gap-2 border-t p-4">
          <button onClick={onClose} className="flex-1 rounded-lg border py-2.5 text-sm font-medium">
            Cancelar
          </button>
          <button
            disabled={!canSubmit || createContract.isPending}
            onClick={handleSubmit}
            className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {createContract.isPending ? 'Creando...' : 'Crear contrato'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ContractsPage() {
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);

  const filters = status === 'all' ? {} : { status };

  useEffect(() => { setOffset(0); }, [status, query]);

  const { data, isLoading, isError, error, refetch } = useContractsPaged(filters, limit, offset);

  const rows = data?.data ?? [];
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
      <PageHeader
        title="Contratos"
        description="Licencias de uso de habitación entre residentes y propiedades."
        actions={
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Nuevo contrato
          </button>
        }
      />

      {showCreate && <NewContractDialog onClose={() => setShowCreate(false)} />}

      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por #, residente o propiedad..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && filteredRows.length === 0 && (
        <EmptyState
          title={query ? 'Sin resultados' : 'Sin contratos'}
          description={query ? 'Prueba otra búsqueda.' : 'Crea el primer contrato con el botón de arriba.'}
          action={!query ? (
            <button
              onClick={() => setShowCreate(true)}
              className="mt-2 flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Nuevo contrato
            </button>
          ) : undefined}
        />
      )}
      {!isLoading && !isError && filteredRows.length > 0 && (
        <>
          <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
            {filteredRows.map((contract) => {
              const name = [contract.first_name, contract.last_name].filter(Boolean).join(' ') || 'Residente desconocido';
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
                        <span style={{ fontSize:12, fontWeight:700, color:'#1D1D1F' }}>{initials}</span>
                      </div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{contract.contract_number}</p>
                          <StatusBadge status={contract.status} />
                        </div>
                        <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>{name}</p>
                        <div style={{ marginTop:2, display:'flex', flexWrap:'wrap', alignItems:'center', gap:12, fontSize:11, color:'#8FA0B0' }}>
                          {contract.property_name && (
                            <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                              <Home className="h-3.5 w-3.5" />
                              {contract.property_name}
                              {contract.room_name ? ` · ${contract.room_name}` : ''}
                            </span>
                          )}
                          <span>
                            {formatDate(contract.start_date)} – {formatDate(contract.end_date)}
                          </span>
                          <span>{formatMoney(contract.monthly_rent)}/mes</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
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
