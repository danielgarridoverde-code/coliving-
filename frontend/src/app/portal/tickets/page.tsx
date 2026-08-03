'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ticket, Plus, X, ChevronDown } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useCreateTicket, useTickets } from '@/features/operations/hooks';
import { TICKET_CATEGORIES } from '@/features/operations/api';
import { ApiError } from '@/lib/api-client';
import { ErrorState } from '@/components/data/query-states';
import type { Ticket as TicketType } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

// Colores por estado (la etiqueta se traduce con t(); ver portal.tickets.status.*)
const STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  NEW:         { bg: '#EBF3FF', text: '#0071E3' },
  IN_REVIEW:   { bg: '#FFF5E6', text: '#FF9500' },
  ASSIGNED:    { bg: '#F2F0FF', text: '#5856D6' },
  IN_PROGRESS: { bg: '#FFF5E6', text: '#FF9500' },
  RESOLVED:    { bg: '#E8F8EC', text: '#1A7A35' },
  CLOSED:      { bg: '#F2F2F7', text: '#5F7488' },
};

// Punto de prioridad (solo color; la etiqueta no se muestra en la fila).
const PRIORITY_DOT: Record<string, string> = {
  LOW: '#34C759', MEDIUM: '#FF9500', HIGH: '#FF3B30', CRITICAL: '#FF3B30',
};

const FILTER_KEYS = ['all', 'open', 'resolved'] as const;
type FilterTab = typeof FILTER_KEYS[number];

type TFn = (key: string, params?: Record<string, string | number>) => string;

function catLabel(cat: string, t: TFn): string {
  return (TICKET_CATEGORIES as readonly string[]).includes(cat) ? t(`portal.tickets.cat.${cat}`) : cat.replace(/_/g, ' ');
}

function TicketRow({ ticket, idx }: { ticket: TicketType; idx: number }) {
  const { t } = useI18n();
  const stKey = STATUS_STYLE[ticket.status] ? ticket.status : 'NEW';
  const style = STATUS_STYLE[stKey];
  const dot = PRIORITY_DOT[ticket.priority ?? 'MEDIUM'] ?? PRIORITY_DOT.MEDIUM;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.04 }}
      className="flex items-start gap-3 px-5 py-3.5 ios-row-sep"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: style.bg }}>
        <Ticket className="h-5 w-5" style={{ color: style.text }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full shrink-0" style={{ background: dot }} />
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
            {catLabel(ticket.category, t)}
          </p>
        </div>
        <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '1px' }}>
          {formatDate(ticket.created_at)}
          {ticket.place_name ? ` · ${ticket.place_name}` : ''}
        </p>
        {ticket.description && (
          <p className="mt-1 line-clamp-2" style={{ fontSize: '13px', color: '#8FA0B0' }}>{ticket.description}</p>
        )}
      </div>
      <span
        className="rounded-full px-2.5 py-0.5 shrink-0 mt-1"
        style={{ fontSize: '12px', fontWeight: 700, background: style.bg, color: style.text }}
      >
        {t(`portal.tickets.status.${stKey}`)}
      </span>
    </motion.div>
  );
}

export default function PortalTicketsPage() {
  const { t } = useI18n();
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [showCatPicker, setShowCatPicker] = useState(false);

  const statusFilter =
    filterTab === 'open' ? 'NEW' :
    filterTab === 'resolved' ? 'RESOLVED' : undefined;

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
  const filterLabel: Record<FilterTab, string> = {
    all: t('portal.tickets.filterAll'),
    open: t('portal.tickets.filterOpen'),
    resolved: t('portal.tickets.filterResolved'),
  };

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
          <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
            {t('portal.tickets.title')}
          </h1>
          <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
            {t('portal.tickets.subtitle')}
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 rounded-full px-4 py-2"
          style={{ background: '#0071E3', fontSize: '15px', fontWeight: 600, color: '#fff' }}
        >
          <Plus className="h-4 w-4" />
          {t('portal.tickets.new')}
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
                <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>{t('portal.tickets.newTicket')}</p>
                <button onClick={() => setShowForm(false)} aria-label={t('portal.tickets.close')}
                  style={{ width: 44, height: 44, margin: '-10px -12px -10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X className="h-5 w-5" style={{ color: '#8FA0B0' }} />
                </button>
              </div>

              {/* Category picker */}
              <div className="mb-3">
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>{t('portal.tickets.problemType')}</p>
                <button
                  onClick={() => setShowCatPicker(v => !v)}
                  className="w-full flex items-center justify-between rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: category ? '#1D1D1F' : '#8FA0B0', borderColor: 'rgba(0,0,0,0.12)' }}
                >
                  <span>{category ? catLabel(category, t) : t('portal.tickets.selectPlaceholder')}</span>
                  <ChevronDown className="h-4 w-4" style={{ color: '#8FA0B0' }} />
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
                            color: category === cat ? '#0071E3' : '#1D1D1F',
                          }}
                        >
                          {catLabel(cat, t)}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mb-4">
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#5F7488', marginBottom: '4px' }}>{t('portal.tickets.descriptionLabel')}</p>
                <textarea
                  rows={3}
                  placeholder={t('portal.tickets.descriptionPlaceholder')}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full resize-none rounded-[10px] border px-3 py-2.5"
                  style={{ fontSize: '15px', color: '#1D1D1F', borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }}
                />
              </div>

              {createTicket.isError && (
                <p className="mb-3" style={{ fontSize: '13px', color: '#FF3B30' }}>
                  {createTicket.error instanceof ApiError ? createTicket.error.message : t('portal.tickets.submitError')}
                </p>
              )}

              <button
                disabled={!category || createTicket.isPending}
                onClick={handleCreate}
                className="w-full rounded-[12px] py-3 text-white"
                style={{ fontSize: '15px', fontWeight: 600, background: !category ? '#8FA0B0' : '#0071E3' }}
              >
                {createTicket.isPending ? t('portal.tickets.submitting') : t('portal.tickets.submit')}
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
        style={{ background: '#F8F6F2' }}
      >
        {FILTER_KEYS.map(key => (
          <button
            key={key}
            onClick={() => setFilterTab(key)}
            className="flex-1 rounded-[10px] py-2"
            style={{
              fontSize: '14px', fontWeight: 600,
              background: filterTab === key ? '#fff' : 'transparent',
              color: filterTab === key ? '#1D1D1F' : '#5F7488',
              boxShadow: filterTab === key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {filterLabel[key]}{key === 'open' && openCount > 0 ? ` (${openCount})` : ''}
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
              <Ticket className="h-8 w-8" style={{ color: '#0071E3' }} />
            </div>
            <p style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>{t('portal.tickets.emptyTitle')}</p>
            <p style={{ fontSize: '15px', color: '#5F7488' }}>
              {t('portal.tickets.emptyDesc')}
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
