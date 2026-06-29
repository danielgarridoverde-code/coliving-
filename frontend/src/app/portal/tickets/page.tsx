'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ticket, Plus, X, ChevronDown } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useCreateTicket, useTickets } from '@/features/operations/hooks';
import { TICKET_CATEGORIES } from '@/features/operations/api';
import { ApiError } from '@/lib/api-client';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import type { Ticket as TicketType } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

const CATEGORY_LABELS: Record<string, string> = {
  TRASH:           'Basura / Limpieza',
  BATHROOM:        'Baño',
  KITCHEN_DIRTY:   'Cocina sucia',
  KITCHEN_OCCUPIED:'Cocina ocupada',
  HOT:             'Calor / Ventilación',
  COLD:            'Frío / Calefacción',
  DAMAGE_ROOM:     'Daño en habitación',
  DAMAGE_COMMON:   'Daño área común',
  OTHER:           'Otro',
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  NEW:         { label: 'Nuevo',       bg: '#EBF3FF', text: '#007AFF' },
  IN_REVIEW:   { label: 'En revisión', bg: '#FFF5E6', text: '#FF9500' },
  ASSIGNED:    { label: 'Asignado',    bg: '#F2F0FF', text: '#5856D6' },
  IN_PROGRESS: { label: 'En proceso',  bg: '#FFF5E6', text: '#FF9500' },
  RESOLVED:    { label: 'Resuelto',    bg: '#E8F8EC', text: '#1A7A35' },
  CLOSED:      { label: 'Cerrado',     bg: '#F2F2F7', text: '#636366' },
};

const PRIORITY_CONFIG: Record<string, { label: string; dot: string }> = {
  LOW:      { label: 'Baja',    dot: '#34C759' },
  MEDIUM:   { label: 'Media',   dot: '#FF9500' },
  HIGH:     { label: 'Alta',    dot: '#FF3B30' },
  CRITICAL: { label: 'Crítica', dot: '#FF3B30' },
};

const FILTER_TABS = ['Todos', 'Abiertos', 'Resueltos'] as const;
type FilterTab = typeof FILTER_TABS[number];

function TicketRow({ ticket, idx }: { ticket: TicketType; idx: number }) {
  const status = STATUS_CONFIG[ticket.status] ?? STATUS_CONFIG.NEW;
  const priority = PRIORITY_CONFIG[ticket.priority ?? 'MEDIUM'];
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="flex items-start gap-3 px-5 py-3.5 ios-row-sep"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: status.bg }}>
        <Ticket className="h-5 w-5" style={{ color: status.text }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full shrink-0" style={{ background: priority.dot }} />
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1C1C1E' }}>
            {CATEGORY_LABELS[ticket.category] ?? ticket.category.replace(/_/g, ' ')}
          </p>
        </div>
        <p style={{ fontSize: '13px', color: '#636366', marginTop: '1px' }}>
          {formatDate(ticket.created_at)}
          {ticket.place_name ? ` · ${ticket.place_name}` : ''}
        </p>
        {ticket.description && (
          <p className="mt-1 line-clamp-2" style={{ fontSize: '13px', color: '#8E8E93' }}>{ticket.description}</p>
        )}
      </div>
      <span
        className="rounded-full px-2.5 py-0.5 shrink-0 mt-1"
        style={{ fontSize: '12px', fontWeight: 700, background: status.bg, color: status.text }}
      >
        {status.label}
      </span>
    </motion.div>
  );
}

export default function PortalTicketsPage() {
  const { t } = useI18n();
  const [filterTab, setFilterTab] = useState<FilterTab>('Todos');
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [showCatPicker, setShowCatPicker] = useState(false);

  const statusFilter =
    filterTab === 'Abiertos' ? 'NEW' :
    filterTab === 'Resueltos' ? 'RESOLVED' : undefined;

  const { data, isLoading, isError, error, refetch } = useTickets(statusFilter);
  const createTicket = useCreateTicket();

  const handleCreate = () => {
    if (!category) return;
    createTicket.mutate(
      { category, description: description || undefined },
      {
        onSuccess: () => {
          setShowForm(false);
          setCategory(''); setDescription('');
        },
      },
    );
  };

  const openCount = (data ?? []).filter(t => ['NEW','IN_REVIEW','ASSIGNED','IN_PROGRESS'].includes(t.status)).length;

  return (
    <div className="ios-scroll pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2 flex items-end justify-between"
      >
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1C1C1E' }}>
            Mis tickets
          </h1>
          <p style={{ fontSize: '15px', color: '#636366', marginTop: '4px' }}>
            Reporta problemas en tus espacios
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 rounded-full px-4 py-2"
          style={{ background: '#007AFF', fontSize: '15px', fontWeight: 600, color: '#fff' }}
        >
          <Plus className="h-4 w-4" />
          Nuevo
        </motion.button>
      </motion.div>

      {/* New ticket form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="overflow-hidden"
          >
            <div
              className="mx-5 mt-4 rounded-[16px] p-4"
              style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>Nuevo ticket</p>
                <button onClick={() => setShowForm(false)}>
                  <X className="h-5 w-5" style={{ color: '#AEAEB2' }} />
                </button>
              </div>

              {/* Category picker */}
              <div className="mb-3">
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#636366', marginBottom: '4px' }}>Tipo de problema *</p>
                <button
                  onClick={() => setShowCatPicker(v => !v)}
                  className="w-full flex items-center justify-between rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: category ? '#1C1C1E' : '#AEAEB2', borderColor: 'rgba(0,0,0,0.12)' }}
                >
                  <span>{category ? CATEGORY_LABELS[category] : 'Selecciona…'}</span>
                  <ChevronDown className="h-4 w-4" style={{ color: '#AEAEB2' }} />
                </button>

                <AnimatePresence>
                  {showCatPicker && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-1 overflow-hidden rounded-[10px] border"
                      style={{ borderColor: 'rgba(0,0,0,0.1)' }}
                    >
                      {TICKET_CATEGORIES.map(cat => (
                        <button
                          key={cat}
                          onClick={() => { setCategory(cat); setShowCatPicker(false); }}
                          className="w-full px-4 py-3 text-left ios-row-sep"
                          style={{
                            fontSize: '15px',
                            fontWeight: category === cat ? 600 : 400,
                            color: category === cat ? '#007AFF' : '#1C1C1E',
                          }}
                        >
                          {CATEGORY_LABELS[cat]}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mb-4">
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#636366', marginBottom: '4px' }}>Descripción (opcional)</p>
                <textarea
                  rows={3}
                  placeholder="Agrega detalles que nos ayuden a resolverlo más rápido…"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full resize-none rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: '#1C1C1E', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                />
              </div>

              {createTicket.isError && (
                <p className="mb-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
                  {createTicket.error instanceof ApiError ? createTicket.error.message : 'No se pudo enviar el ticket'}
                </p>
              )}

              <button
                disabled={!category || createTicket.isPending}
                onClick={handleCreate}
                className="w-full rounded-[12px] py-3 text-white"
                style={{ fontSize: '15px', fontWeight: 600, background: !category ? '#AEAEB2' : '#007AFF' }}
              >
                {createTicket.isPending ? 'Enviando…' : 'Enviar ticket'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter tabs */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.08 }}
        className="mx-5 mt-4 flex rounded-[12px] p-1"
        style={{ background: '#EFEFF4' }}
      >
        {FILTER_TABS.map(t => (
          <button
            key={t}
            onClick={() => setFilterTab(t)}
            className="flex-1 rounded-[10px] py-2"
            style={{
              fontSize: '14px', fontWeight: 600,
              background: filterTab === t ? '#fff' : 'transparent',
              color: filterTab === t ? '#1C1C1E' : '#636366',
              boxShadow: filterTab === t ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {t}{t === 'Abiertos' && openCount > 0 ? ` (${openCount})` : ''}
          </button>
        ))}
      </motion.div>

      {/* List */}
      <div className="mt-4">
        {isLoading && (
          <div className="space-y-3 px-5">
            {[1,2,3].map(i => <div key={i} className="h-16 rounded-[12px] animate-shimmer" />)}
          </div>
        )}

        {isError && <ErrorState error={error} onRetry={() => refetch()} />}

        {!isLoading && !isError && (data?.length ?? 0) === 0 && (
          <div className="mt-12 flex flex-col items-center gap-3 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: '#EBF3FF' }}>
              <Ticket className="h-8 w-8" style={{ color: '#007AFF' }} />
            </div>
            <p style={{ fontSize: '17px', fontWeight: 600, color: '#1C1C1E' }}>Sin tickets</p>
            <p style={{ fontSize: '15px', color: '#636366' }}>
              Los tickets que envíes aparecerán aquí.
            </p>
          </div>
        )}

        {!isLoading && !isError && (data?.length ?? 0) > 0 && (
          <div className="mx-5 rounded-[16px] bg-white overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
            {(data ?? []).map((ticket, i) => <TicketRow key={ticket.id} ticket={ticket} idx={i} />)}
          </div>
        )}
      </div>
    </div>
  );
}
