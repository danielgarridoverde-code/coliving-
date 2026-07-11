'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  MapPin, ChevronRight, Users2, AlertTriangle, ShieldX, Bell, RefreshCw,
  XCircle, DollarSign, History, Wrench, CalendarRange, BarChart2, Home,
  FileText, CreditCard, Receipt, PiggyBank, Ticket, ClipboardList, MessageSquare,
  UserMinus, UserCheck, Loader2, Check, X, Paperclip, Download, Eye,
  Archive, ArchiveRestore, Trash2, Plus, Edit3, Clock, CheckCircle,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import { useProperty, useRooms, useSharedResources, useUpdateProperty, usePropertyAnalytics, useMonthDetail } from '@/features/properties/hooks';
import { useFiles, useUploadMultipart } from '@/features/files/hooks';
import { filesApi } from '@/features/files/api';
import { useResidents, useEmergencyContacts } from '@/features/residents/hooks';
import { useContracts, useCancelContract } from '@/features/contracts/hooks';
import type { Contract } from '@/types/domain';
import { useTickets } from '@/features/operations/hooks';
import { useExpenses, useObligations, usePayments, useDeposits, useCreateExpense, useDeletePayment, useDeleteExpense, useUpdatePayment, useUpdateExpense, useConfirmPayment } from '@/features/finance-ops/hooks';
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS, PAYMENT_METHODS, financeOpsApi } from '@/features/finance-ops/api';
import { useWarnings, useStrikes, useCreateWarning, useCreateStrike } from '@/features/compliance/hooks';
import { useVisits, useApproveVisit, useRejectVisit, useProspectSlots } from '@/features/visits/hooks';
import type { Visit, ProspectSlot } from '@/features/visits/api';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EditPropertyDialog } from './edit-property-dialog';
import { CreateRoomDialog } from './create-room-dialog';
import { AreasTab } from './areas-tab';
import { PhotoUploader } from '@/components/ui/photo-uploader';
import type { Property, Resident } from '@/types/domain';

// ─── Property Status Button ───────────────────────────────────────────────────

function PropertyStatusButton({ property }: { property: Property }) {
  const [open, setOpen] = useState(false);
  const update = useUpdateProperty(property.id);
  const isActive = property.status === 'ACTIVE';

  const handleConfirm = () => {
    update.mutate(
      { status: isActive ? 'INACTIVE' : 'ACTIVE' },
      { onSuccess: () => setOpen(false) },
    );
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className={isActive ? 'text-destructive border-destructive/30 hover:bg-destructive/10' : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'}
      >
        {isActive
          ? <><Archive className="h-4 w-4 sm:mr-2" /><span className="hidden sm:inline">Desactivar</span></>
          : <><ArchiveRestore className="h-4 w-4 sm:mr-2" /><span className="hidden sm:inline">Reactivar</span></>}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isActive ? 'Desactivar propiedad' : 'Reactivar propiedad'}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {isActive
              ? `"${property.name}" quedará inactiva. Todo el historial (contratos, pagos, residentes) se conserva. Puedes reactivarla cuando quieras.`
              : `"${property.name}" volverá al estado Activo y aparecerá normalmente en el listado.`}
          </p>
          {update.isError && (
            <p className="text-sm text-destructive">Error al actualizar. Intenta de nuevo.</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={update.isPending}>Cancelar</Button>
            <Button
              onClick={handleConfirm}
              disabled={update.isPending}
              variant={isActive ? 'destructive' : 'default'}
            >
              {update.isPending
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : isActive ? <Archive className="mr-2 h-4 w-4" /> : <ArchiveRestore className="mr-2 h-4 w-4" />}
              {update.isPending ? 'Guardando…' : isActive ? 'Sí, desactivar' : 'Sí, reactivar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Resident Profile Sheet ───────────────────────────────────────────────────

interface ProfileSheetProps {
  resident: Resident & { user_id: string };
  activeContract?: Contract;
  onClose: () => void;
  onActionDone: () => void;
}

const NOTICE_DAYS = 30;

function ResidentProfileSheet({ resident, activeContract, onClose, onActionDone }: ProfileSheetProps) {
  const [mode, setMode] = useState<'profile' | 'warning' | 'strike' | 'notify' | 'cancel'>('profile');
  const [warningText, setWarningText] = useState('');
  const [strikeText, setStrikeText] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const { data: warnings } = useWarnings(resident.id);
  const { data: strikes } = useStrikes(resident.id);
  const { data: emergencyContacts } = useEmergencyContacts(resident.id);
  const { data: obligations } = useObligations(activeContract?.id, undefined);

  const createWarning = useCreateWarning(resident.id);
  const createStrike = useCreateStrike(resident.id);
  const cancelContract = useCancelContract(activeContract?.id ?? '');

  const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Residente';
  const initials = ((resident.first_name?.[0] ?? '') + (resident.last_name?.[0] ?? '')).toUpperCase() || '?';

  // Contract date calculations
  const today = new Date();
  const endDate = activeContract ? new Date(activeContract.end_date) : null;
  const startDate = activeContract ? new Date(activeContract.start_date) : null;
  const daysLeft = endDate ? Math.ceil((endDate.getTime() - today.getTime()) / 86400000) : null;
  const noticeDeadline = endDate ? new Date(endDate.getTime() - NOTICE_DAYS * 86400000) : null;
  const totalDays = startDate && endDate ? Math.ceil((endDate.getTime() - startDate.getTime()) / 86400000) : 0;
  const daysElapsed = startDate ? Math.ceil((today.getTime() - startDate.getTime()) / 86400000) : 0;
  const contractProgress = totalDays > 0 ? Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100)) : 0;
  const isUrgent = daysLeft !== null && daysLeft <= NOTICE_DAYS && daysLeft > 0;
  const isExpired = daysLeft !== null && daysLeft <= 0;

  const primaryContact = emergencyContacts?.[0];
  const warningCount = warnings?.length ?? 0;
  const strikeCount = strikes?.length ?? 0;

  const recentObligations = [...(obligations ?? [])].sort(
    (a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime(),
  ).slice(0, 5);

  const handleWarning = () => {
    if (!warningText.trim()) return;
    createWarning.mutate({ resident_id: resident.id, description: warningText }, {
      onSuccess: () => { setMode('profile'); setWarningText(''); onActionDone(); },
    });
  };

  const handleStrike = () => {
    if (!strikeText.trim()) return;
    createStrike.mutate({ resident_id: resident.id, reason: strikeText }, {
      onSuccess: () => { setMode('profile'); setStrikeText(''); onActionDone(); },
    });
  };

  const handleCancel = () => {
    if (!activeContract) return;
    cancelContract.mutate(cancelReason || undefined, {
      onSuccess: () => { setMode('profile'); setCancelReason(''); onActionDone(); },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-lg rounded-t-[24px] bg-white flex flex-col"
        style={{ maxHeight: '92vh' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="h-1 w-10 rounded-full bg-gray-200" />
        </div>

        {/* Fixed header */}
        <div className="flex items-center gap-3 px-5 pb-4 pt-2 border-b shrink-0">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white text-sm font-bold"
            style={{ background: resident.status === 'SUSPENDED' ? '#FF9500' : '#1D1D1F' }}
          >
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-bold text-base truncate">{name}</p>
              <StatusBadge status={resident.status} />
            </div>
            <p className="text-sm text-muted-foreground truncate">
              {(resident as { room_name?: string }).room_name ?? 'Sin habitación'}
              {activeContract ? ` · ${formatMoney(activeContract.monthly_rent)}/mes` : ''}
            </p>
          </div>
          {mode !== 'profile' ? (
            <button onClick={() => setMode('profile')} className="p-2 rounded-lg hover:bg-gray-100 text-blue-500 font-medium text-sm">
              ← Volver
            </button>
          ) : (
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

          {/* ── Profile content ── */}
          {mode === 'profile' && (
            <>
              {/* Contract block */}
              {activeContract ? (
                <div className="rounded-[14px] border p-4 space-y-3"
                  style={{ borderColor: isUrgent ? 'rgba(255,149,0,0.3)' : isExpired ? 'rgba(255,59,48,0.3)' : 'rgba(0,122,255,0.15)',
                            background: isUrgent ? '#FFFDF5' : isExpired ? '#FFF8F8' : '#F5F9FF' }}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" /> Contrato activo
                    </p>
                    <StatusBadge status={activeContract.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Inicio</p>
                      <p className="font-medium">{formatDate(activeContract.start_date)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Vencimiento</p>
                      <p className="font-medium">{formatDate(activeContract.end_date)}</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${contractProgress}%`,
                          background: isUrgent ? '#FF9500' : isExpired ? '#FF3B30' : '#1D1D1F',
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{Math.round(contractProgress)}% transcurrido</span>
                      {daysLeft !== null && (
                        <span style={{ color: isExpired ? '#FF3B30' : isUrgent ? '#FF9500' : '#1D1D1F', fontWeight: 600 }}>
                          {isExpired ? 'Vencido' : `${daysLeft} días restantes`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Notice deadline */}
                  {noticeDeadline && !isExpired && (
                    <div className="flex items-start gap-2 rounded-[10px] px-3 py-2"
                      style={{ background: isUrgent ? 'rgba(255,149,0,0.1)' : 'rgba(0,0,0,0.04)' }}>
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0"
                        style={{ color: isUrgent ? '#FF9500' : '#8FA0B0' }} />
                      <p className="text-xs" style={{ color: isUrgent ? '#C96A00' : '#5F7488' }}>
                        Para terminar el contrato debes notificar <strong>antes del {formatDate(noticeDeadline.toISOString())}</strong>
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-[14px] border p-4 text-center"
                  style={{ borderColor: 'rgba(0,0,0,0.07)', background: '#F8F6F2' }}>
                  <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-40" />
                  <p className="text-sm font-medium text-muted-foreground">Sin contrato activo</p>
                </div>
              )}

              {/* Contact info */}
              {(resident.email || resident.phone) && (
                <div className="rounded-[14px] border p-4 space-y-2"
                  style={{ borderColor: 'rgba(0,0,0,0.07)' }}>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Contacto</p>
                  {resident.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground text-xs w-12 shrink-0">Email</span>
                      <a href={`mailto:${resident.email}`} className="text-blue-600 truncate">{resident.email}</a>
                    </div>
                  )}
                  {resident.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground text-xs w-12 shrink-0">Tel</span>
                      <a href={`tel:${resident.phone}`} className="text-blue-600">{resident.phone}</a>
                    </div>
                  )}
                </div>
              )}

              {/* Emergency contact */}
              {primaryContact && (
                <div className="rounded-[14px] border p-4 space-y-1"
                  style={{ borderColor: 'rgba(255,59,48,0.15)', background: '#FFF8F8' }}>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Contacto de emergencia
                  </p>
                  <p className="text-sm font-semibold">{primaryContact.name}</p>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{primaryContact.relationship}</span>
                    <span>·</span>
                    <a href={`tel:${primaryContact.phone}`} className="text-blue-600">{primaryContact.phone}</a>
                  </div>
                </div>
              )}

              {/* Compliance badges */}
              {(warningCount > 0 || strikeCount > 0) && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-[12px] border px-4 py-3 flex items-center gap-2.5"
                    style={{ borderColor: 'rgba(255,149,0,0.25)', background: '#FFF5E6' }}>
                    <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: '#FF9500' }} />
                    <div>
                      <p className="text-xs text-muted-foreground">Advertencias</p>
                      <p className="font-bold text-lg leading-none" style={{ color: '#C96A00' }}>{warningCount}</p>
                    </div>
                  </div>
                  <div className="rounded-[12px] border px-4 py-3 flex items-center gap-2.5"
                    style={{ borderColor: 'rgba(255,59,48,0.25)', background: '#FFF0EF' }}>
                    <ShieldX className="h-4 w-4 shrink-0" style={{ color: '#FF3B30' }} />
                    <div>
                      <p className="text-xs text-muted-foreground">Strikes</p>
                      <p className="font-bold text-lg leading-none" style={{ color: '#CC1C0F' }}>{strikeCount}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Warnings list */}
              {warningCount > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
                    Historial de advertencias
                  </p>
                  {(warnings ?? []).slice(0, 3).map(w => (
                    <div key={w.id} className="flex items-start gap-3 rounded-[10px] px-3 py-2.5"
                      style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.15)' }}>
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: '#FF9500' }} />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{formatDate((w as { created_at: string }).created_at)}</p>
                        <p className="text-sm">{(w as { description: string }).description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Strikes list */}
              {strikeCount > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
                    Historial de strikes
                  </p>
                  {(strikes ?? []).slice(0, 3).map(s => (
                    <div key={s.id} className="flex items-start gap-3 rounded-[10px] px-3 py-2.5"
                      style={{ background: '#FFF0EF', border: '1px solid rgba(255,59,48,0.15)' }}>
                      <ShieldX className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: '#FF3B30' }} />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{formatDate((s as { created_at: string }).created_at)}</p>
                        <p className="text-sm">{(s as { reason: string }).reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Recent payment obligations */}
              {recentObligations.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
                    Últimos cobros
                  </p>
                  {recentObligations.map(o => (
                    <div key={o.id} className="flex items-center gap-3 rounded-[10px] px-3 py-2.5"
                      style={{ border: '1px solid rgba(0,0,0,0.06)' }}>
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                        style={{ background: o.status === 'PAID' ? '#E8F8EC' : o.status === 'OVERDUE' ? '#FFF0EF' : '#F8F6F2' }}>
                        <CreditCard className="h-3.5 w-3.5"
                          style={{ color: o.status === 'PAID' ? '#3DAA6E' : o.status === 'OVERDUE' ? '#FF3B30' : '#8FA0B0' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">{formatDate(o.due_date)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <p className="text-sm font-semibold">{formatMoney(o.amount_due)}</p>
                        <StatusBadge status={o.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Spacer so content isn't hidden behind action bar */}
              <div className="h-2" />
            </>
          )}

          {/* ── Warning form ── */}
          {mode === 'warning' && (
            <div className="space-y-3">
              <div className="rounded-[12px] p-3" style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.25)' }}>
                <p className="text-sm font-semibold" style={{ color: '#C96A00' }}>Emitir advertencia a {name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Esta advertencia quedará registrada en el historial del residente.</p>
              </div>
              <textarea
                className="w-full rounded-[10px] border px-3 py-2 text-sm resize-none"
                rows={4}
                placeholder="Describe la razón de la advertencia..."
                value={warningText}
                onChange={(e) => setWarningText(e.target.value)}
              />
              <Button className="w-full" onClick={handleWarning}
                disabled={createWarning.isPending || !warningText.trim()}
                style={{ background: '#FF9500' }}>
                {createWarning.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <AlertTriangle className="h-4 w-4 mr-2" />}
                Emitir advertencia
              </Button>
            </div>
          )}

          {/* ── Strike form ── */}
          {mode === 'strike' && (
            <div className="space-y-3">
              <div className="rounded-[12px] p-3" style={{ background: '#FFF0EF', border: '1px solid rgba(255,59,48,0.25)' }}>
                <p className="text-sm font-semibold" style={{ color: '#CC1C0F' }}>Asignar strike a {name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Strike actual: <strong>{strikeCount}</strong>. Con 3 strikes el residente puede ser dado de baja.
                </p>
              </div>
              <textarea
                className="w-full rounded-[10px] border px-3 py-2 text-sm resize-none"
                rows={4}
                placeholder="Razón del strike..."
                value={strikeText}
                onChange={(e) => setStrikeText(e.target.value)}
              />
              <Button variant="destructive" className="w-full" onClick={handleStrike}
                disabled={createStrike.isPending || !strikeText.trim()}>
                {createStrike.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldX className="h-4 w-4 mr-2" />}
                Confirmar strike
              </Button>
            </div>
          )}

          {/* ── Notify form ── */}
          {mode === 'notify' && (
            <div className="space-y-3">
              <div className="rounded-[12px] p-3" style={{ background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,122,255,0.2)' }}>
                <p className="text-sm font-semibold" style={{ color: '#0958D9' }}>Enviar notificación a {name}</p>
              </div>
              <input
                className="w-full rounded-[10px] border px-3 py-2 text-sm"
                placeholder="Título"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
              />
              <textarea
                className="w-full rounded-[10px] border px-3 py-2 text-sm resize-none"
                rows={4}
                placeholder="Mensaje (opcional)"
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
              />
              <Button className="w-full" disabled={!notifTitle.trim()} style={{ background: '#0071E3' }}
                onClick={() => { setMode('profile'); setNotifTitle(''); setNotifMsg(''); onActionDone(); }}>
                <Bell className="h-4 w-4 mr-2" />
                Enviar notificación
              </Button>
            </div>
          )}

          {/* ── Cancel contract form ── */}
          {mode === 'cancel' && (
            <div className="space-y-3">
              <div className="rounded-[12px] p-3" style={{ background: '#FFF0EF', border: '1px solid rgba(255,59,48,0.2)' }}>
                <p className="font-semibold text-sm" style={{ color: '#CC1C0F' }}>Terminar contrato de {name}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  El contrato quedará en estado CANCELLED. Esta acción no se puede deshacer.
                </p>
                {noticeDeadline && (
                  <p className="text-xs mt-1" style={{ color: isUrgent ? '#CC1C0F' : '#5F7488' }}>
                    Fecha límite de notificación: <strong>{formatDate(noticeDeadline.toISOString())}</strong>
                  </p>
                )}
              </div>
              <textarea
                className="w-full rounded-[10px] border px-3 py-2 text-sm resize-none"
                rows={3}
                placeholder="Razón de la cancelación (opcional)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <Button variant="destructive" className="w-full" onClick={handleCancel}
                disabled={cancelContract.isPending || !activeContract}>
                {cancelContract.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                Confirmar cancelación
              </Button>
            </div>
          )}
        </div>

        {/* Fixed action bar — only on profile mode */}
        {mode === 'profile' && (
          <div className="shrink-0 border-t px-5 py-3" style={{ background: 'white' }}>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => setMode('warning')}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold transition-colors"
                style={{ background: '#FFF5E6', color: '#C96A00' }}>
                <AlertTriangle className="h-4 w-4" style={{ color: '#FF9500' }} />
                Advertencia
              </button>
              <button onClick={() => setMode('strike')}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold"
                style={{ background: '#FFF0EF', color: '#CC1C0F' }}>
                <ShieldX className="h-4 w-4" style={{ color: '#FF3B30' }} />
                Strike
              </button>
              <button onClick={() => setMode('notify')}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold"
                style={{ background: 'rgba(0,0,0,.04)', color: '#0958D9' }}>
                <Bell className="h-4 w-4" style={{ color: '#1D1D1F' }} />
                Notificar
              </button>
              <button
                onClick={() => { if (activeContract) window.location.href = `/admin/contracts/${activeContract.id}`; }}
                disabled={!activeContract}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold disabled:opacity-40"
                style={{ background: '#F6FFED', color: '#389E0D' }}>
                <RefreshCw className="h-4 w-4" style={{ color: '#52C41A' }} />
                Renovar
              </button>
              <button onClick={() => setMode('cancel')} disabled={!activeContract}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold disabled:opacity-40"
                style={{ background: '#FFF0EF', color: '#CC1C0F' }}>
                <XCircle className="h-4 w-4" style={{ color: '#FF3B30' }} />
                Terminar
              </button>
              <Link href={`/admin/residents/${resident.id}`} onClick={onClose}
                className="flex flex-col items-center gap-1 rounded-[12px] py-2.5 text-xs font-semibold"
                style={{ background: '#F8F6F2', color: '#5F7488' }}>
                <History className="h-4 w-4 text-muted-foreground" />
                Historial
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Residents Tab ────────────────────────────────────────────────────────────

function ResidentesTab({ propertyId }: { propertyId: string }) {
  const { data: residents, isLoading, isError, error, refetch } = useResidents(undefined, propertyId);
  const { data: contracts } = useContracts({ property_id: propertyId, status: 'ACTIVE' });
  const [selected, setSelected] = useState<(Resident & { user_id: string }) | null>(null);

  if (isLoading) return <ListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!residents?.length) return <EmptyState title="Sin residentes" description="Esta propiedad no tiene residentes asignados." />;

  const getActiveContract = (residentId: string) =>
    contracts?.find(c => c.resident_id === residentId);

  return (
    <>
      <div className="space-y-1">
        {residents.map(r => {
          const activeContract = getActiveContract(r.id);
          const name = [r.first_name, r.last_name].filter(Boolean).join(' ') || 'Sin nombre';
          return (
            <button
              key={r.id}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[12px] hover:bg-accent transition-colors text-left"
              style={{ border: '1px solid rgba(0,0,0,0.06)' }}
              onClick={() => setSelected(r as Resident & { user_id: string })}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white text-sm font-bold"
                style={{ background: r.status === 'SUSPENDED' ? '#FF9500' : '#1D1D1F' }}
              >
                {(r.first_name?.[0] ?? '?').toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{name}</p>
                <p className="text-sm text-muted-foreground truncate">
                  {(r as { room_name?: string }).room_name ?? 'Sin habitación'}
                  {activeContract ? ` · hasta ${formatDate(activeContract.end_date)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={r.status} />
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <ResidentProfileSheet
          resident={selected}
          activeContract={getActiveContract(selected.id)}
          onClose={() => setSelected(null)}
          onActionDone={() => { refetch(); setSelected(null); }}
        />
      )}
    </>
  );
}

// ─── Contract Documents ───────────────────────────────────────────────────────

function ContractDocs({ contractId }: { contractId: string }) {
  const { data: files, isLoading } = useFiles('CONTRACT', contractId);
  const upload = useUploadMultipart('CONTRACT', contractId);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    upload.mutate(file, {
      onError: (ex) => setErr(ex instanceof Error ? ex.message : 'Error subiendo archivo'),
    });
    e.target.value = '';
  };

  const ext = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';
  const isPdf = (name: string) => ext(name) === 'pdf';

  return (
    <div className="space-y-1.5">
      {/* File list */}
      {isLoading && <p className="text-xs text-muted-foreground">Cargando adjuntos…</p>}
      {(files ?? []).map(f => (
        <div key={f.id} className="flex items-center gap-2 rounded-[8px] border px-3 py-2"
          style={{ borderColor: 'rgba(0,0,0,0.07)', background: '#F8F6F2' }}>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
            style={{ background: isPdf(f.file_name ?? '') ? '#FFF0EF' : 'rgba(0,0,0,.04)' }}>
            <Paperclip className="h-3.5 w-3.5" style={{ color: isPdf(f.file_name ?? '') ? '#FF3B30' : '#1D1D1F' }} />
          </div>
          <p className="flex-1 text-xs font-medium truncate min-w-0">{f.file_name ?? 'Archivo'}</p>
          <div className="flex items-center gap-1.5 shrink-0">
            {isPdf(f.file_name ?? '') && (
              <a
                href={filesApi.fileUrl(f.file_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded hover:bg-gray-100 text-muted-foreground hover:text-foreground transition-colors"
                title="Ver PDF"
              >
                <Eye className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={filesApi.fileUrl(f.file_url)}
              download={f.file_name ?? true}
              className="p-1 rounded hover:bg-gray-100 text-muted-foreground hover:text-foreground transition-colors"
              title="Descargar"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ))}

      {err && <p className="text-xs text-destructive">{err}</p>}

      {/* Upload button */}
      <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" className="hidden" onChange={handleFileChange} />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={upload.isPending}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        {upload.isPending
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : <Paperclip className="h-3.5 w-3.5" />}
        {upload.isPending ? 'Subiendo…' : '+ Adjuntar documento (PDF, imagen, Word)'}
      </button>
    </div>
  );
}

// ─── Contratos Tab ────────────────────────────────────────────────────────────

function ContratosTab({ propertyId }: { propertyId: string }) {
  const { data: contracts, isLoading, isError, error, refetch } = useContracts({ property_id: propertyId });

  if (isLoading) return <ListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!contracts?.length) return <EmptyState title="Sin contratos" description="No hay contratos registrados para esta propiedad." />;

  const active = contracts.filter(c => c.status === 'ACTIVE');
  const other = contracts.filter(c => c.status !== 'ACTIVE');

  const ContractRow = ({ c }: { c: typeof contracts[0] }) => (
    <div className="rounded-[14px] border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
      {/* Contract header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: '#F8F6F2' }}>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate text-sm">
            {[(c as { first_name?: string; last_name?: string }).first_name,
              (c as { first_name?: string; last_name?: string }).last_name]
              .filter(Boolean).join(' ') || 'Sin nombre'}
          </p>
          <p className="text-xs text-muted-foreground">
            {(c as { room_name?: string }).room_name ?? 'Hab.'} · {formatMoney(c.monthly_rent)}/mes · {formatDate(c.start_date)} – {formatDate(c.end_date)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={c.status} />
          <Link href={`/admin/contracts/${c.id}`}>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Documents — always visible */}
      <div className="border-t px-4 py-3" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
            <Paperclip className="h-3 w-3" /> Documentos
          </p>
        </div>
        <ContractDocs contractId={c.id} />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {active.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Activos ({active.length})</p>
          <div className="space-y-3">{active.map(c => <ContractRow key={c.id} c={c} />)}</div>
        </div>
      )}
      {other.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Historial ({other.length})</p>
          <div className="space-y-3">{other.map(c => <ContractRow key={c.id} c={c} />)}</div>
        </div>
      )}
    </div>
  );
}

// ─── Add Expense Form ─────────────────────────────────────────────────────────

function AddExpenseForm({ propertyId, onDone }: { propertyId: string; onDone: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    category: 'MAINTENANCE' as (typeof EXPENSE_CATEGORIES)[number],
    amount: '',
    expense_date: today,
    vendor: '',
  });
  const createExpense = useCreateExpense();
  const [err, setErr] = useState('');

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.amount || isNaN(amount) || amount <= 0) { setErr('Enter a valid amount in USD.'); return; }
    setErr('');
    createExpense.mutate(
      { property_id: propertyId, category: form.category, amount, expense_date: form.expense_date, vendor: form.vendor || undefined },
      { onSuccess: onDone, onError: () => setErr('Error saving expense. Try again.') },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-[14px] border p-4 space-y-3" style={{ borderColor: 'rgba(0,0,0,0.08)', background: '#F8F6F2' }}>
      <p className="font-semibold text-sm">Registrar gasto</p>

      {/* Category */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Categoría</label>
        <select
          className="w-full rounded-[10px] border px-3 py-2 text-sm bg-white"
          value={form.category}
          onChange={e => set('category', e.target.value as typeof form.category)}
        >
          {EXPENSE_CATEGORIES.map(c => (
            <option key={c} value={c}>{EXPENSE_CATEGORY_LABELS[c] ?? c}</option>
          ))}
        </select>
      </div>

      {/* Amount + Date row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Monto (USD)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">$</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              className="w-full rounded-[10px] border pl-7 pr-3 py-2 text-sm"
              value={form.amount}
              onChange={e => set('amount', e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Fecha</label>
          <input
            type="date"
            className="w-full rounded-[10px] border px-3 py-2 text-sm"
            value={form.expense_date}
            onChange={e => set('expense_date', e.target.value)}
          />
        </div>
      </div>

      {/* Vendor */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Proveedor / Vendor (opcional)</label>
        <input
          type="text"
          placeholder="Ej: Home Depot, AT&T, City Water Dept."
          className="w-full rounded-[10px] border px-3 py-2 text-sm"
          value={form.vendor}
          onChange={e => set('vendor', e.target.value)}
        />
      </div>

      {err && <p className="text-xs text-destructive">{err}</p>}

      <div className="flex gap-2 pt-1">
        <Button type="submit" size="sm" disabled={createExpense.isPending} className="flex-1">
          {createExpense.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Receipt className="h-3.5 w-3.5 mr-1.5" />}
          Guardar gasto
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  );
}

// ─── Pagos Panel (dentro de FinanzasTab) ──────────────────────────────────────

const METHOD_LABEL: Record<string, string> = {
  ZELLE: 'Zelle', TRANSFER: 'Transferencia', CASH: 'Efectivo',
  CARD: 'Tarjeta', OTHER: 'Otro',
};

function PagosPanel({ payments, isLoading }: { payments: import('@/types/domain').Payment[]; isLoading: boolean }) {
  const confirm = useConfirmPayment();
  const [confirming, setConfirming] = useState<string | null>(null);

  const selfReported = payments.filter(p => p.notes?.includes('[SELF_REPORTED]') && p.status !== 'CONFIRMED');
  const confirmed    = payments.filter(p => p.status === 'CONFIRMED' || (!p.notes?.includes('[SELF_REPORTED]')));

  const residentName = (p: import('@/types/domain').Payment) =>
    [p.resident_first_name, p.resident_last_name].filter(Boolean).join(' ') || 'Residente';

  const handleConfirm = (id: string) => {
    setConfirming(id);
    confirm.mutate(id, { onSettled: () => setConfirming(null) });
  };

  if (isLoading) return <ListSkeleton />;

  return (
    <div className="space-y-4">
      {/* Pending confirmation — top priority */}
      {selfReported.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className="flex h-2 w-2 rounded-full animate-pulse" style={{ background: '#FF9500' }} />
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#FF9500' }}>
              Pendientes de confirmar ({selfReported.length})
            </p>
          </div>
          {selfReported.map(p => (
            <div key={p.id} className="rounded-[14px] border p-4 space-y-3"
              style={{ borderColor: 'rgba(255,149,0,.25)', background: '#FFFBF0' }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#1D1D1F' }}>{residentName(p)}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#5F7488' }}>
                    {METHOD_LABEL[p.method] ?? p.method} · {formatDate(p.payment_date)}
                  </p>
                  {p.notes && p.notes.replace('[SELF_REPORTED]', '').replace('Ref:', '').trim() && (
                    <p className="text-xs mt-1 italic" style={{ color: '#8A8A8E' }}>
                      Ref: {p.notes.replace('[SELF_REPORTED]', '').replace('Ref:', '').trim()}
                    </p>
                  )}
                </div>
                <p className="font-bold text-base shrink-0" style={{ color: '#C96A00' }}>
                  {formatMoney(p.amount)}
                </p>
              </div>
              <button
                onClick={() => handleConfirm(p.id)}
                disabled={confirming === p.id}
                className="w-full h-10 rounded-[10px] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity"
                style={{ background: '#0071E3', opacity: confirming === p.id ? .6 : 1 }}
              >
                {confirming === p.id
                  ? <><Loader2 className="h-4 w-4 animate-spin" /> Confirmando…</>
                  : <><Check className="h-4 w-4" /> Confirmar pago · enviar recibo</>
                }
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Confirmed / regular payments */}
      {confirmed.length > 0 && (
        <div className="space-y-1">
          {selfReported.length > 0 && (
            <p className="text-xs font-semibold uppercase tracking-wide px-1 pb-1" style={{ color: '#8A8A8E' }}>
              Confirmados
            </p>
          )}
          {confirmed.map(p => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border bg-white"
              style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                style={{ background: '#E8F8EC' }}>
                <Check className="h-4 w-4" style={{ color: '#3DAA6E' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{residentName(p)}</p>
                <p className="text-xs text-muted-foreground">
                  {METHOD_LABEL[p.method] ?? p.method} · {formatDate(p.payment_date)}
                </p>
              </div>
              <div className="shrink-0 text-right space-y-0.5">
                <p className="font-semibold text-sm" style={{ color: '#1A7A35' }}>{formatMoney(p.amount)}</p>
                <a
                  href={`/api/v1/payments/${p.id}/receipt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] underline block"
                  style={{ color: '#1D1D1F' }}
                >
                  Ver recibo
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {selfReported.length === 0 && confirmed.length === 0 && (
        <EmptyState title="Sin pagos registrados" description="Aquí aparecerán los pagos reportados por residentes y los confirmados." />
      )}
    </div>
  );
}

// ─── Finanzas Tab ─────────────────────────────────────────────────────────────

function FinanzasTab({ propertyId }: { propertyId: string }) {
  const [fin, setFin] = useState<'cobros' | 'gastos' | 'depositos' | 'pagos'>('cobros');
  const [addingExpense, setAddingExpense] = useState(false);

  const { data: obligations, isLoading: lO, refetch: refO } = useObligations(undefined, undefined);
  const { data: expenses, isLoading: lE, refetch: refE } = useExpenses(propertyId);
  const { data: payments, isLoading: lP } = usePayments(undefined);
  const { data: deposits, isLoading: lD } = useDeposits();

  // Totals
  const totalExpenses = (expenses ?? []).reduce((s, e) => s + Number(e.amount ?? 0), 0);
  const totalRevenue = (payments ?? []).reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const overdueCount = (obligations ?? []).filter(o => o.status === 'OVERDUE').length;

  const pendingConfirmCount = (payments ?? []).filter(p => p.notes?.includes('[SELF_REPORTED]') && p.status !== 'CONFIRMED').length;

  const finTabs: Array<{ key: typeof fin; label: string; icon: React.ElementType; badge?: number }> = [
    { key: 'cobros',    label: 'Cobros',    icon: CreditCard, badge: overdueCount > 0 ? overdueCount : undefined },
    { key: 'pagos',     label: 'Pagos',     icon: DollarSign, badge: pendingConfirmCount > 0 ? pendingConfirmCount : undefined },
    { key: 'gastos',    label: 'Gastos',    icon: Receipt },
    { key: 'depositos', label: 'Depósitos', icon: PiggyBank },
  ];

  return (
    <div className="space-y-4">
      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-[10px] border p-3 text-center" style={{ borderColor: 'rgba(52,199,89,0.2)', background: '#E8F8EC' }}>
          <p className="text-xs text-muted-foreground">Ingresos recibidos</p>
          <p className="font-bold text-sm mt-0.5" style={{ color: '#1A7A35' }}>{formatMoney(totalRevenue)}</p>
        </div>
        <div className="rounded-[10px] border p-3 text-center" style={{ borderColor: 'rgba(255,149,0,0.2)', background: '#FFF5E6' }}>
          <p className="text-xs text-muted-foreground">Gastos registrados</p>
          <p className="font-bold text-sm mt-0.5" style={{ color: '#C96A00' }}>{formatMoney(totalExpenses)}</p>
        </div>
        <div className="rounded-[10px] border p-3 text-center"
          style={{ borderColor: overdueCount > 0 ? 'rgba(255,59,48,0.2)' : 'rgba(0,0,0,0.06)', background: overdueCount > 0 ? '#FFF0EF' : '#F8F6F2' }}>
          <p className="text-xs text-muted-foreground">Cobros vencidos</p>
          <p className="font-bold text-sm mt-0.5" style={{ color: overdueCount > 0 ? '#FF3B30' : '#5F7488' }}>{overdueCount}</p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {finTabs.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            onClick={() => { setFin(key); setAddingExpense(false); }}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors shrink-0"
            style={{ background: fin === key ? '#0071E3' : '#F8F6F2', color: fin === key ? 'white' : '#5F7488' }}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {badge !== undefined && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ background: '#FF3B30' }}>{badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* COBROS */}
      {fin === 'cobros' && (
        <div className="space-y-1">
          {lO ? <ListSkeleton /> : (obligations ?? []).slice(0, 30).map(o => (
            <div key={o.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border"
              style={{ borderColor: o.status === 'OVERDUE' ? 'rgba(255,59,48,0.2)' : 'rgba(0,0,0,0.06)',
                       background: o.status === 'OVERDUE' ? '#FFF8F8' : 'white' }}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                style={{ background: o.status === 'OVERDUE' ? '#FFF0EF' : o.status === 'PAID' ? '#E8F8EC' : '#F8F6F2' }}>
                <CreditCard className="h-4 w-4" style={{ color: o.status === 'OVERDUE' ? '#FF3B30' : o.status === 'PAID' ? '#3DAA6E' : '#5F7488' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{(o as { resident_name?: string }).resident_name ?? 'Residente'}</p>
                <p className="text-xs text-muted-foreground">Due {formatDate(o.due_date)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold text-sm">{formatMoney(o.amount_due)}</p>
                <StatusBadge status={o.status} />
              </div>
            </div>
          ))}
          {!lO && (obligations ?? []).length === 0 && <EmptyState title="Sin cobros" description="No hay obligaciones de pago registradas." />}
        </div>
      )}

      {/* GASTOS */}
      {fin === 'gastos' && (
        <div className="space-y-3">
          {/* Add button or form */}
          {addingExpense
            ? <AddExpenseForm propertyId={propertyId} onDone={() => { setAddingExpense(false); refE(); }} />
            : (
              <Button
                size="sm"
                variant="outline"
                className="w-full border-dashed gap-1.5"
                onClick={() => setAddingExpense(true)}
              >
                <Receipt className="h-3.5 w-3.5" />
                + Registrar nuevo gasto
              </Button>
            )
          }

          {/* Expense list */}
          {lE ? <ListSkeleton /> : (
            <div className="space-y-1">
              {(expenses ?? []).length === 0 && !addingExpense && (
                <EmptyState title="Sin gastos" description="Registra el primer gasto de esta propiedad usando el botón de arriba." />
              )}
              {(expenses ?? []).map(e => (
                <div key={e.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border bg-white" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: '#FFF5E6' }}>
                    <Receipt className="h-4 w-4" style={{ color: '#FF9500' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{EXPENSE_CATEGORY_LABELS[e.category] ?? e.category}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(e.expense_date)}
                      {(e as { vendor?: string }).vendor ? ` · ${(e as { vendor?: string }).vendor}` : ''}
                    </p>
                  </div>
                  <p className="font-semibold text-sm shrink-0">{formatMoney(e.amount)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PAGOS */}
      {fin === 'pagos' && <PagosPanel payments={payments ?? []} isLoading={lP} />}

      {/* DEPÓSITOS */}
      {fin === 'depositos' && (
        <div className="space-y-1">
          {lD ? <ListSkeleton /> : (deposits ?? []).slice(0, 30).map(d => (
            <div key={d.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border bg-white" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]" style={{ background: '#EDE7F6' }}>
                <PiggyBank className="h-4 w-4" style={{ color: '#AF52DE' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{(d as { resident_name?: string }).resident_name ?? 'Residente'}</p>
                <p className="text-xs text-muted-foreground">{formatDate(d.created_at)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold text-sm">{formatMoney(d.amount)}</p>
                <StatusBadge status={d.status} />
              </div>
            </div>
          ))}
          {!lD && (deposits ?? []).length === 0 && <EmptyState title="Sin depósitos" description="No hay security deposits registrados." />}
        </div>
      )}
    </div>
  );
}

// ─── Visitas Panel ────────────────────────────────────────────────────────────

function VisitasPanel({ propertyId }: { propertyId: string }) {
  const { data: visits, isLoading: loadingVisits, refetch } = useVisits({ property_id: propertyId });
  const { data: prospectSlots, isLoading: loadingSlots } = useProspectSlots(propertyId);
  const approve = useApproveVisit();
  const reject = useRejectVisit();

  const [approvingId, setApprovingId] = React.useState<string | null>(null);
  const [endAt, setEndAt] = React.useState('');
  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState('');

  const pending = (visits ?? []).filter(v => v.status === 'PENDING_APPROVAL');
  const approved = (visits ?? []).filter(v => v.status === 'APPROVED');
  const others = (visits ?? []).filter(v => !['PENDING_APPROVAL','APPROVED'].includes(v.status));

  const handleApprove = (visitId: string) => {
    if (!endAt) return;
    approve.mutate({ visitId, dto: { scheduled_end_at: endAt } }, {
      onSuccess: () => { setApprovingId(null); setEndAt(''); refetch(); },
    });
  };

  const handleReject = (visitId: string) => {
    reject.mutate({ visitId, dto: { reason: rejectReason || undefined } }, {
      onSuccess: () => { setRejectingId(null); setRejectReason(''); refetch(); },
    });
  };

  if (loadingVisits || loadingSlots) return <ListSkeleton />;

  const GuestVisitRow = ({ v }: { v: Visit }) => {
    const isPending = v.status === 'PENDING_APPROVAL';
    const isApproved = v.status === 'APPROVED';
    const isExpanding = approvingId === v.id;
    const isRejecting = rejectingId === v.id;

    return (
      <div className="rounded-[12px] border overflow-hidden mb-2" style={{ borderColor: isPending ? 'rgba(224,122,95,.25)' : 'rgba(0,0,0,0.06)', background: isPending ? '#FFFBF9' : '#fff' }}>
        <div className="flex items-start gap-3 px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
            style={{ background: isPending ? '#FDF0EC' : isApproved ? '#E8F8EC' : '#F8F6F2' }}>
            <Users2 className="h-4 w-4" style={{ color: isPending ? '#E07A5F' : isApproved ? '#3DAA6E' : '#5F7488' }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-sm" style={{ color: '#1D1D1F' }}>{v.visitor_name}</p>
              <span className="rounded-full px-2 py-0.5 text-[11px] font-[700]" style={{
                background: isPending ? '#FDF0EC' : isApproved ? '#E8F8EC' : '#F8F6F2',
                color: isPending ? '#E07A5F' : isApproved ? '#3DAA6E' : '#5F7488',
              }}>
                {isPending ? 'Pendiente' : isApproved ? 'Aprobada' : v.status === 'REJECTED' ? 'Rechazada' : v.status === 'ARRIVED' ? 'En edificio' : v.status === 'DEPARTED' ? 'Salió' : v.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Residente: {v.first_name} {v.last_name} · {v.room_name ?? 'N/A'}
            </p>
            <p className="text-xs text-muted-foreground">
              Llegada: {formatDate(v.scheduled_at)}
              {v.scheduled_end_at && ` · Salida: ${formatDate(v.scheduled_end_at)}`}
            </p>
            {v.rejected_reason && <p className="text-xs mt-0.5" style={{ color: '#E07A5F' }}>Motivo: {v.rejected_reason}</p>}
          </div>
          {isPending && !isExpanding && !isRejecting && (
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => { setApprovingId(v.id); setRejectingId(null); }}
                className="flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-[600] text-white"
                style={{ background: '#3DAA6E' }}>
                <Check className="h-3 w-3" /> Aprobar
              </button>
              <button onClick={() => { setRejectingId(v.id); setApprovingId(null); }}
                className="flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-[600]"
                style={{ background: '#FDF0EC', color: '#E07A5F' }}>
                <X className="h-3 w-3" /> Rechazar
              </button>
            </div>
          )}
        </div>

        {isExpanding && (
          <div className="px-4 pb-3 pt-0 border-t" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#F8FFF9' }}>
            <p className="text-xs font-[600] text-muted-foreground mb-2 mt-2">Hora máxima de salida *</p>
            <div className="flex gap-2 items-center">
              <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input type="datetime-local" value={endAt} onChange={e => setEndAt(e.target.value)}
                className="flex-1 rounded-[8px] border px-2.5 py-1.5 text-sm"
                style={{ borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
              <button disabled={!endAt || approve.isPending} onClick={() => handleApprove(v.id)}
                className="flex items-center gap-1 rounded-[8px] px-3 py-1.5 text-[12px] font-[600] text-white disabled:opacity-50"
                style={{ background: '#3DAA6E' }}>
                <CheckCircle className="h-3 w-3" /> {approve.isPending ? '…' : 'Confirmar'}
              </button>
              <button onClick={() => setApprovingId(null)} className="rounded-[8px] px-2 py-1.5" style={{ background: '#E5E5EA' }}>
                <X className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
              </button>
            </div>
          </div>
        )}

        {isRejecting && (
          <div className="px-4 pb-3 pt-0 border-t" style={{ borderColor: 'rgba(0,0,0,0.06)', background: '#FFF9F8' }}>
            <p className="text-xs font-[600] text-muted-foreground mb-2 mt-2">Motivo (opcional)</p>
            <div className="flex gap-2">
              <input value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                placeholder="Ej. No hay cupo disponible ese día"
                className="flex-1 rounded-[8px] border px-2.5 py-1.5 text-sm"
                style={{ borderColor: 'rgba(0,0,0,0.12)', outline: 'none' }} />
              <button disabled={reject.isPending} onClick={() => handleReject(v.id)}
                className="flex items-center gap-1 rounded-[8px] px-3 py-1.5 text-[12px] font-[600] text-white disabled:opacity-50"
                style={{ background: '#E07A5F' }}>
                {reject.isPending ? '…' : 'Rechazar'}
              </button>
              <button onClick={() => setRejectingId(null)} className="rounded-[8px] px-2 py-1.5" style={{ background: '#E5E5EA' }}>
                <X className="h-3.5 w-3.5" style={{ color: '#5F7488' }} />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const ProspectSlotRow = ({ s }: { s: ProspectSlot }) => {
    const hasProspect = !!s.prospect_id;
    const isBooked = s.slot_status === 'BOOKED' || hasProspect;
    return (
      <div className="rounded-[12px] border mb-2 px-4 py-3 flex items-start gap-3"
        style={{ borderColor: isBooked ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,0.06)', background: isBooked ? '#F0FAF9' : '#fff' }}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: isBooked ? '#D1F0EB' : '#F8F6F2' }}>
          <CalendarRange className="h-4 w-4" style={{ color: isBooked ? '#3DAA6E' : '#5F7488' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm" style={{ color: '#1D1D1F' }}>
              {formatDate(s.slot_datetime)}
            </p>
            <span className="rounded-full px-2 py-0.5 text-[11px] font-[700]"
              style={{ background: isBooked ? '#D1F0EB' : '#F8F6F2', color: isBooked ? '#1A7A35' : '#5F7488' }}>
              {isBooked ? 'Reservado' : 'Disponible'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {s.room_name ?? 'Sin habitación asignada'} · {s.duration_min} min
          </p>
          {hasProspect && (
            <p className="text-xs mt-0.5" style={{ color: '#1D1D1F' }}>
              Prospecto: {s.prospect_first_name} {s.prospect_last_name}
              {s.prospect_phone && ` · ${s.prospect_phone}`}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Section 1: Tours de prospectos ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-[8px]" style={{ background: 'rgba(0,0,0,.04)' }}>
            <CalendarRange className="h-4 w-4" style={{ color: '#1D1D1F' }} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Tours de prospectos ({(prospectSlots ?? []).length})
          </p>
        </div>
        {(prospectSlots ?? []).length === 0
          ? <p className="text-sm text-muted-foreground pl-1">Sin slots de visita activos.</p>
          : (prospectSlots ?? []).map(s => <ProspectSlotRow key={s.id} s={s} />)
        }
      </div>

      <div className="border-t" style={{ borderColor: 'rgba(0,0,0,0.06)' }} />

      {/* ── Section 2: Invitados de residentes ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-[8px]" style={{ background: '#FDF0EC' }}>
            <Users2 className="h-4 w-4" style={{ color: '#E07A5F' }} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Invitados de residentes ({(visits ?? []).length})
          </p>
          {pending.length > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-[800] text-white"
              style={{ background: '#E07A5F' }}>
              {pending.length}
            </span>
          )}
        </div>

        {pending.length > 0 && (
          <div className="mb-3">
            <p className="text-[11px] font-[600] uppercase tracking-wide mb-1.5" style={{ color: '#E07A5F' }}>
              Pendientes de aprobación ({pending.length})
            </p>
            {pending.map(v => <GuestVisitRow key={v.id} v={v} />)}
          </div>
        )}

        {approved.length > 0 && (
          <div className="mb-3">
            <p className="text-[11px] font-[600] uppercase tracking-wide mb-1.5" style={{ color: '#3DAA6E' }}>
              Aprobadas ({approved.length})
            </p>
            {approved.map(v => <GuestVisitRow key={v.id} v={v} />)}
          </div>
        )}

        {others.length > 0 && (
          <div>
            <p className="text-[11px] font-[600] uppercase tracking-wide mb-1.5 text-muted-foreground">
              Historial ({others.length})
            </p>
            {others.slice(0, 5).map(v => <GuestVisitRow key={v.id} v={v} />)}
          </div>
        )}

        {(visits ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground pl-1">Sin invitados registrados.</p>
        )}
      </div>
    </div>
  );
}

// ─── Operaciones Tab ──────────────────────────────────────────────────────────

function OperacionesTab({ propertyId }: { propertyId: string }) {
  const { data: tickets } = useTickets(undefined, propertyId);

  const OPEN = new Set(['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS']);
  const open = (tickets ?? []).filter(t => OPEN.has(t.status));
  const closed = (tickets ?? []).filter(t => !OPEN.has(t.status));

  const TicketRow = ({ t }: { t: NonNullable<typeof tickets>[0] }) => (
    <Link href={`/admin/operations/tickets`}>
      <div className="flex items-center gap-3 px-4 py-3 rounded-[12px] hover:bg-accent transition-colors border" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: OPEN.has(t.status) ? '#FFF0EF' : '#E8F8EC' }}>
          <Ticket className="h-4 w-4" style={{ color: OPEN.has(t.status) ? '#FF3B30' : '#3DAA6E' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{t.category} {t.place_name ? `· ${t.place_name}` : ''}</p>
          <p className="text-xs text-muted-foreground truncate">{t.description ?? '—'}</p>
        </div>
        <StatusBadge status={t.status} />
      </div>
    </Link>
  );

  return (
    <div className="space-y-6">
      <VisitasPanel propertyId={propertyId} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Tickets</p>
        {!tickets?.length
          ? <p className="text-sm text-muted-foreground">No hay tickets registrados.</p>
          : (
            <div className="space-y-3">
              {open.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Abiertos ({open.length})</p>
                  <div className="space-y-1">{open.map(t => <TicketRow key={t.id} t={t} />)}</div>
                </div>
              )}
              {closed.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Cerrados ({closed.length})</p>
                  <div className="space-y-1">{closed.slice(0, 5).map(t => <TicketRow key={t.id} t={t} />)}</div>
                </div>
              )}
            </div>
          )
        }
      </div>
    </div>
  );
}

// ─── Compliance Tab ───────────────────────────────────────────────────────────

function ComplianceTab({ propertyId }: { propertyId: string }) {
  const { data: residents } = useResidents(undefined, propertyId);
  const residentIds = (residents ?? []).map(r => r.id);

  const { data: allWarnings, isLoading: lW } = useWarnings();
  const { data: allStrikes, isLoading: lS } = useStrikes();

  const warnings = (allWarnings ?? []).filter(w => residentIds.includes(w.resident_id ?? ''));
  const strikes = (allStrikes ?? []).filter(s => residentIds.includes(s.resident_id ?? ''));

  if (lW || lS) return <ListSkeleton />;

  return (
    <div className="space-y-5">
      {/* Strikes */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Strikes ({strikes.length})
        </p>
        {strikes.length === 0
          ? <p className="text-sm text-muted-foreground">Sin strikes registrados ✓</p>
          : <div className="space-y-1">
              {strikes.map(s => (
                <div key={s.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border"
                  style={{ borderColor: 'rgba(255,59,48,0.15)', background: '#FFF8F8' }}>
                  <ShieldX className="h-4 w-4 shrink-0" style={{ color: '#FF3B30' }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{(s as { resident_name?: string }).resident_name ?? 'Residente'}</p>
                    <p className="text-xs text-muted-foreground truncate">{s.reason}</p>
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0">{formatDate(s.created_at as string)}</p>
                </div>
              ))}
            </div>
        }
      </div>

      {/* Warnings */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Advertencias ({warnings.length})
        </p>
        {warnings.length === 0
          ? <p className="text-sm text-muted-foreground">Sin advertencias registradas ✓</p>
          : <div className="space-y-1">
              {warnings.map(w => (
                <div key={w.id} className="flex items-center gap-3 px-4 py-3 rounded-[12px] border"
                  style={{ borderColor: 'rgba(255,149,0,0.15)', background: '#FFFAF5' }}>
                  <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: '#FF9500' }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{(w as { resident_name?: string }).resident_name ?? 'Residente'}</p>
                    <p className="text-xs text-muted-foreground truncate">{w.description}</p>
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0">{formatDate(w.created_at as string)}</p>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  );
}

// ─── Rooms Tab ────────────────────────────────────────────────────────────────

function HabitacionesTab({ propertyId }: { propertyId: string }) {
  const { data: rooms, isLoading, isError, error, refetch } = useRooms(propertyId);
  const { data: residents } = useResidents(undefined, propertyId);
  const { data: contracts } = useContracts({ property_id: propertyId });
  const { data: tickets } = useTickets(undefined, propertyId);
  const { data: obligations } = useObligations(undefined, 'OVERDUE');

  if (isLoading) return <ListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!rooms?.length) return (
    <div className="space-y-3">
      <div className="flex justify-end"><CreateRoomDialog propertyId={propertyId} /></div>
      <EmptyState title="Sin habitaciones" description="Agrega la primera habitación a esta propiedad." />
    </div>
  );

  const residentByRoom = new Map((residents ?? []).filter(r => r.room_id).map(r => [r.room_id!, r]));
  const contractByRoom = new Map((contracts ?? []).filter(c => c.room_id).map(c => [c.room_id!, c]));
  const overdueRooms = new Set((obligations ?? []).map((o: any) => o.room_id));
  const OPEN = new Set(['NEW','IN_REVIEW','ASSIGNED','IN_PROGRESS']);
  const ticketsByRoom = new Map<string, number>();
  (tickets ?? []).filter(t => OPEN.has(t.status) && (t as any).room_id).forEach(t => {
    const rid = (t as any).room_id;
    ticketsByRoom.set(rid, (ticketsByRoom.get(rid) ?? 0) + 1);
  });

  const N = '#1D1D1F'; const T = '#0071E3'; const G = '#3DAA6E';
  const R = '#C05040'; const G3 = '#5F7488'; const BORDER = 'rgba(0,0,0,.07)';

  return (
    <div style={{  }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <p style={{ fontSize:12, color:G3 }}>Haz click en una habitación para ver todo su detalle</p>
        <CreateRoomDialog propertyId={propertyId} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {rooms.map(room => {
          const res = residentByRoom.get(room.id);
          const con = contractByRoom.get(room.id) as any;
          const name = res ? [res.first_name, res.last_name].filter(Boolean).join(' ') : null;
          const isOccupied = room.status === 'OCCUPIED';
          const isOverdue = overdueRooms.has(room.id);
          const tktCount = ticketsByRoom.get(room.id) ?? 0;
          const photo = (room as any).photo_url;
          const floor = (room as any).floor ?? 1;
          const sqm = room.sqm ?? (room as any).area_sqm ?? '—';

          return (
            <Link key={room.id} href={`/admin/properties/${propertyId}/rooms/${room.id}`} style={{ textDecoration:'none' }}>
              <div style={{ background:'#fff', borderRadius:16, border:`1px solid ${BORDER}`, overflow:'hidden', cursor:'pointer', transition:'box-shadow .15s, transform .1s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow='0 6px 24px rgba(0,0,0,.10)'; (e.currentTarget as HTMLElement).style.transform='translateY(-2px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow=''; (e.currentTarget as HTMLElement).style.transform=''; }}>

                {/* Photo */}
                <div className="relative overflow-hidden" style={{ height:'clamp(120px,30vw,180px)', background:'linear-gradient(135deg,#2d4a6a,#3d7a6d)', width:'100%', boxSizing:'border-box' }}>
                  {photo
                    ? <img src={photo} alt={room.name} style={{ width:'100%', height:'100%', maxWidth:'100%', objectFit:'cover', display:'block' }} />
                    : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                      </div>
                  }
                  {/* Hab label */}
                  <span style={{ position:'absolute', top:10, left:12, fontSize:12, fontWeight:700, color:'#fff', textShadow:'0 1px 4px rgba(0,0,0,.4)' }}>Hab. {room.name}</span>
                  {/* Status badge */}
                  <span style={{ position:'absolute', top:10, right:12, fontSize:10, fontWeight:700, padding:'3px 9px', borderRadius:999, background: isOccupied ? 'rgba(61,170,110,.9)' : 'rgba(192,80,64,.9)', color:'#fff' }}>
                    {isOccupied ? 'Ocupado' : 'Vacante'}
                  </span>
                  {/* Gradient overlay */}
                  <div style={{ position:'absolute', bottom:0, left:0, right:0, height:64, background:'linear-gradient(transparent,rgba(0,0,0,.75))', pointerEvents:'none' }} />
                  {/* Resident name */}
                  {name && <p style={{ position:'absolute', bottom:8, left:12, fontSize:13, fontWeight:700, color:'#fff', textShadow:'0 1px 4px rgba(0,0,0,.4)', margin:0 }}>{name}</p>}
                  {/* Photo button */}
                  <button onClick={e => e.preventDefault()} style={{ position:'absolute', bottom:8, right:12, background:'rgba(255,255,255,.15)', backdropFilter:'blur(8px)', border:'1px solid rgba(255,255,255,.3)', borderRadius:8, padding:'4px 10px', color:'#fff', fontSize:11, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    {photo ? 'Cambiar' : '+ Foto'}
                  </button>
                </div>

                {/* Info */}
                <div style={{ padding:'10px 12px' }}>
                  <p style={{ fontSize:16, fontWeight:700, color: isOverdue ? R : N, margin:'0 0 1px' }}>
                    {formatMoney(room.monthly_rent)}<span style={{ fontSize:11, fontWeight:400, color:G3 }}>/mes</span>
                  </p>
                  <p style={{ fontSize:10.5, color:G3, margin:'0 0 4px' }}>Piso {floor} · {sqm}m²</p>
                  {con && <p style={{ fontSize:10.5, color:G3, margin:'0 0 8px' }}>Hasta {formatDate(con.end_date)}</p>}

                  {/* Badges row */}
                  <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
                    <span style={{ fontSize:10.5, fontWeight:700, padding:'3px 9px', borderRadius:999, background: isOverdue ? 'rgba(192,80,64,.1)' : 'rgba(61,170,110,.1)', color: isOverdue ? R : G }}>
                      {isOverdue ? 'Vencido' : 'Pago al día'}
                    </span>
                    {tktCount > 0 && (
                      <span style={{ fontSize:10.5, fontWeight:700, padding:'3px 9px', borderRadius:999, background:'rgba(224,122,95,.1)', color:'#E07A5F' }}>
                        {tktCount} ticket{tktCount > 1 ? 's' : ''}
                      </span>
                    )}
                    <span style={{ fontSize:10.5, fontWeight:600, color:T, marginLeft:'auto' }}>Ver todo →</span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ─── Property Resumen ─────────────────────────────────────────────────────────

const MONTH_NAMES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

const PRIORITY_COLOR_MAP: Record<string, string> = { LOW: '#3DAA6E', MEDIUM: '#1D1D1F', HIGH: '#FF9500', URGENT: '#FF3B30' };
const TICKET_STATUS_LABEL: Record<string, string> = { NEW: 'Nuevo', IN_REVIEW: 'En revisión', ASSIGNED: 'Asignado', IN_PROGRESS: 'En progreso', RESOLVED: 'Resuelto', CLOSED: 'Cerrado' };

const BLANK_EXPENSE = { vendor: '', amount: '', category: 'OTHER' as string, expense_date: '' };
const BLANK_PAYMENT = { contract_id: '', resident_id: '', amount: '', payment_date: '', method: 'TRANSFER' as string };

function MonthDetailPanel({ propertyId, yr, mo, onClose }: { propertyId: string; yr: number; mo: number; onClose: () => void }) {
  const { data, isLoading } = useMonthDetail(propertyId, yr, mo);
  const updatePayment  = useUpdatePayment();
  const updateExpense  = useUpdateExpense();
  const deletePayment  = useDeletePayment();
  const deleteExpense  = useDeleteExpense();
  const createExpense  = useCreateExpense();

  // recordPayment needs contract_id + resident_id — comes from occupancy
  const qc = useQueryClient();

  // Edit state: id → form values
  const [editingPayment, setEditingPayment] = React.useState<{ id: string; amount: string; payment_date: string; method: string } | null>(null);
  const [editingExpense, setEditingExpense] = React.useState<{ id: string; vendor: string; amount: string; category: string; expense_date: string } | null>(null);
  // Add state
  const [addingExpense, setAddingExpense] = React.useState(false);
  const [newExpense, setNewExpense] = React.useState({ ...BLANK_EXPENSE });
  const [addingPayment, setAddingPayment] = React.useState(false);
  const [newPayment, setNewPayment] = React.useState({ ...BLANK_PAYMENT });
  // Delete confirm
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  const moDefaultDate = `${yr}-${String(mo).padStart(2, '0')}-30`;
  const label = `${MONTH_NAMES[mo - 1]} ${yr}`;

  const savePaymentEdit = () => {
    if (!editingPayment) return;
    updatePayment.mutate(
      { id: editingPayment.id, dto: { amount: Number(editingPayment.amount), payment_date: editingPayment.payment_date, method: editingPayment.method } },
      { onSuccess: () => setEditingPayment(null) },
    );
  };

  const saveExpenseEdit = () => {
    if (!editingExpense) return;
    updateExpense.mutate(
      { id: editingExpense.id, dto: { vendor: editingExpense.vendor, amount: Number(editingExpense.amount), category: editingExpense.category, expense_date: editingExpense.expense_date } },
      { onSuccess: () => setEditingExpense(null) },
    );
  };

  const saveNewExpense = () => {
    createExpense.mutate(
      { property_id: propertyId, category: newExpense.category as never, amount: Number(newExpense.amount), expense_date: newExpense.expense_date || moDefaultDate, vendor: newExpense.vendor || undefined },
      { onSuccess: () => { setAddingExpense(false); setNewExpense({ ...BLANK_EXPENSE }); } },
    );
  };

  const saveNewPayment = () => {
    if (!newPayment.contract_id) return;
    const dto = {
      contract_id: newPayment.contract_id,
      resident_id: newPayment.resident_id,
      amount: Number(newPayment.amount),
      payment_date: newPayment.payment_date || moDefaultDate,
      method: newPayment.method as never,
    };
    financeOpsApi.recordPayment(dto).then(() => {
      qc.invalidateQueries({ queryKey: ['month-detail'] });
      qc.invalidateQueries({ queryKey: ['property-analytics'] });
      setAddingPayment(false);
      setNewPayment({ ...BLANK_PAYMENT });
    }).catch(() => {});
  };

  const handleDelete = (id: string, type: 'payment' | 'expense') => {
    if (confirmId === id) {
      if (type === 'payment') deletePayment.mutate(id, { onSuccess: () => setConfirmId(null) });
      else deleteExpense.mutate(id, { onSuccess: () => setConfirmId(null) });
    } else {
      setConfirmId(id);
    }
  };

  const rowBase = 'flex items-center gap-2 px-3 py-2 rounded-[10px] bg-white border';
  const rowStyle = { borderColor: 'rgba(0,0,0,0.06)' };
  const inlineForm = 'rounded-[10px] border p-3 space-y-2 bg-white';
  const inlineStyle = { borderColor: 'rgba(0,122,255,0.15)', background: '#F0F7FF' };
  const inp = 'w-full rounded-[8px] border px-2 py-1.5 text-xs bg-white';
  const btnSave = 'text-xs font-semibold px-3 py-1.5 rounded-lg text-white';
  const btnCancel = 'text-xs font-medium px-3 py-1.5 rounded-lg border';

  return (
    <div className="rounded-[14px] border mt-3" style={{ borderColor: 'rgba(0,122,255,0.2)', background: '#F5F9FF' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'rgba(0,122,255,0.12)' }}>
        <p className="text-sm font-semibold" style={{ color: '#1D1D1F' }}>Detalle — {label}</p>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-blue-100 transition-colors">
          <X className="h-4 w-4" style={{ color: '#1D1D1F' }} />
        </button>
      </div>

      {isLoading ? (
        <div className="p-6 text-center text-xs text-muted-foreground">Cargando...</div>
      ) : !data ? null : (
        <div className="divide-y" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>

          {/* ── INGRESOS ── */}
          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#1A7A35' }}>
                Ingresos · {formatMoney(data.payments.reduce((s, p) => s + p.amount, 0))}
              </p>
              <button onClick={() => { setAddingPayment(v => !v); setEditingPayment(null); }}
                className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full border hover:bg-green-50 transition-colors"
                style={{ color: '#1A7A35', borderColor: 'rgba(52,199,89,0.3)' }}>
                <Plus className="h-3 w-3" /> Agregar
              </button>
            </div>

            {addingPayment && data.occupancy.length > 0 && (
              <div className={inlineForm} style={inlineStyle}>
                <p className="text-xs font-semibold text-blue-700">Nuevo ingreso</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1 col-span-2">
                    <label className="text-xs text-muted-foreground">Habitación / Contrato</label>
                    <select className={inp} value={newPayment.contract_id}
                      onChange={e => {
                        const occ = data.occupancy.find(o => o.contract_id === e.target.value);
                        setNewPayment(f => ({ ...f, contract_id: e.target.value, resident_id: occ?.resident_id ?? '', amount: occ ? String(occ.monthly_rent) : f.amount }));
                      }}>
                      <option value="">-- Seleccionar --</option>
                      {data.occupancy.map(o => <option key={o.contract_id} value={o.contract_id}>{o.room_name} — {o.resident} ({o.contract_number})</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Monto</label>
                    <input type="number" className={inp} placeholder="0.00" value={newPayment.amount} onChange={e => setNewPayment(f => ({ ...f, amount: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Fecha</label>
                    <input type="date" className={inp} value={newPayment.payment_date || moDefaultDate} onChange={e => setNewPayment(f => ({ ...f, payment_date: e.target.value }))} />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="text-xs text-muted-foreground">Método</label>
                    <select className={inp} value={newPayment.method} onChange={e => setNewPayment(f => ({ ...f, method: e.target.value }))}>
                      {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={saveNewPayment} disabled={!newPayment.contract_id || !newPayment.amount} className={btnSave} style={{ background: '#3DAA6E' }}>Guardar</button>
                  <button onClick={() => setAddingPayment(false)} className={btnCancel}>Cancelar</button>
                </div>
              </div>
            )}

            {data.payments.length === 0 && !addingPayment && <p className="text-xs text-muted-foreground">Sin pagos registrados</p>}
            <div className="space-y-1">
              {data.payments.map(p => (
                <React.Fragment key={p.id}>
                  {editingPayment?.id === p.id ? (
                    <div className={inlineForm} style={inlineStyle}>
                      <p className="text-xs font-semibold text-blue-700">Editar ingreso — {p.room_name}</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Monto</label>
                          <input type="number" className={inp} value={editingPayment.amount} onChange={e => setEditingPayment(f => f && ({ ...f, amount: e.target.value }))} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Fecha</label>
                          <input type="date" className={inp} value={editingPayment.payment_date} onChange={e => setEditingPayment(f => f && ({ ...f, payment_date: e.target.value }))} />
                        </div>
                        <div className="space-y-1 col-span-2">
                          <label className="text-xs text-muted-foreground">Método</label>
                          <select className={inp} value={editingPayment.method} onChange={e => setEditingPayment(f => f && ({ ...f, method: e.target.value }))}>
                            {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={savePaymentEdit} disabled={updatePayment.isPending} className={btnSave} style={{ background: '#0071E3' }}>Guardar</button>
                        <button onClick={() => setEditingPayment(null)} className={btnCancel}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div className={rowBase} style={rowStyle}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">{p.room_name} · {p.resident}</p>
                        <p className="text-xs text-muted-foreground">{p.contract_number} · {formatDate(p.payment_date)} · {p.method}</p>
                      </div>
                      <span className="text-sm font-bold shrink-0" style={{ color: '#3DAA6E' }}>{formatMoney(p.amount)}</span>
                      <button onClick={() => { setEditingPayment({ id: p.id, amount: String(p.amount), payment_date: p.payment_date, method: p.method }); setAddingPayment(false); }}
                        className="p-1 rounded-lg hover:bg-blue-50 transition-colors shrink-0">
                        <Edit3 className="h-3.5 w-3.5" style={{ color: '#1D1D1F' }} />
                      </button>
                      {confirmId === p.id ? (
                        <div className="flex gap-1 shrink-0">
                          <button onClick={() => handleDelete(p.id, 'payment')} disabled={deletePayment.isPending} className="text-xs px-2 py-1 rounded-lg font-semibold" style={{ background: '#FF3B30', color: '#fff' }}>Sí</button>
                          <button onClick={() => setConfirmId(null)} className="text-xs px-2 py-1 rounded-lg border">No</button>
                        </div>
                      ) : (
                        <button onClick={() => handleDelete(p.id, 'payment')} className="p-1 rounded-lg hover:bg-red-50 transition-colors shrink-0">
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </button>
                      )}
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── GASTOS ── */}
          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#FF3B30' }}>
                Gastos · {formatMoney(data.expenses.reduce((s, e) => s + e.amount, 0))}
              </p>
              <button onClick={() => { setAddingExpense(v => !v); setEditingExpense(null); setNewExpense({ ...BLANK_EXPENSE, expense_date: moDefaultDate }); }}
                className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full border hover:bg-red-50 transition-colors"
                style={{ color: '#FF3B30', borderColor: 'rgba(255,59,48,0.3)' }}>
                <Plus className="h-3 w-3" /> Agregar
              </button>
            </div>

            {addingExpense && (
              <div className={inlineForm} style={inlineStyle}>
                <p className="text-xs font-semibold text-blue-700">Nuevo gasto</p>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Categoría</label>
                    <Select value={newExpense.category} onValueChange={v => setNewExpense(f => ({ ...f, category: v }))}>
                      <SelectTrigger className="h-8 text-xs rounded-[8px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_CATEGORIES.map(c => (
                          <SelectItem key={c} value={c} className="text-xs">{EXPENSE_CATEGORY_LABELS[c] ?? c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Descripción / Proveedor</label>
                    <input className={inp} placeholder="ej. Electricidad, Reparación..." value={newExpense.vendor} onChange={e => setNewExpense(f => ({ ...f, vendor: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Monto</label>
                    <input type="number" className={inp} placeholder="0.00" value={newExpense.amount} onChange={e => setNewExpense(f => ({ ...f, amount: e.target.value }))} />
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  <button onClick={saveNewExpense} disabled={!newExpense.amount || createExpense.isPending} className={btnSave} style={{ background: '#FF3B30' }}>Guardar</button>
                  <button onClick={() => setAddingExpense(false)} className={btnCancel}>Cancelar</button>
                </div>
              </div>
            )}

            {data.expenses.length === 0 && !addingExpense && <p className="text-xs text-muted-foreground">Sin gastos registrados</p>}
            <div className="space-y-1">
              {data.expenses.map(e => (
                <React.Fragment key={e.id}>
                  {editingExpense?.id === e.id ? (
                    <div className={inlineForm} style={inlineStyle}>
                      <p className="text-xs font-semibold text-blue-700">Editar gasto</p>
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Categoría</label>
                          <Select value={editingExpense.category} onValueChange={v => setEditingExpense(f => f && ({ ...f, category: v }))}>
                            <SelectTrigger className="h-8 text-xs rounded-[8px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {EXPENSE_CATEGORIES.map(c => (
                                <SelectItem key={c} value={c} className="text-xs">{EXPENSE_CATEGORY_LABELS[c] ?? c}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-muted-foreground">Descripción / Proveedor</label>
                          <input className={inp} value={editingExpense.vendor} onChange={ev => setEditingExpense(f => f && ({ ...f, vendor: ev.target.value }))} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">Monto</label>
                            <input type="number" className={inp} value={editingExpense.amount} onChange={ev => setEditingExpense(f => f && ({ ...f, amount: ev.target.value }))} />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">Fecha</label>
                            <input type="date" className={inp} value={editingExpense.expense_date} onChange={ev => setEditingExpense(f => f && ({ ...f, expense_date: ev.target.value }))} />
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <button onClick={saveExpenseEdit} disabled={updateExpense.isPending} className={btnSave} style={{ background: '#0071E3' }}>Guardar</button>
                        <button onClick={() => setEditingExpense(null)} className={btnCancel}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div className={rowBase} style={rowStyle}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">{e.vendor || '—'}</p>
                        <p className="text-xs text-muted-foreground">{EXPENSE_CATEGORY_LABELS[e.category] ?? e.category} · {formatDate(e.expense_date)}</p>
                      </div>
                      <span className="text-sm font-bold shrink-0" style={{ color: '#FF3B30' }}>{formatMoney(e.amount)}</span>
                      <button onClick={() => { setEditingExpense({ id: e.id, vendor: e.vendor, amount: String(e.amount), category: e.category, expense_date: e.expense_date }); setAddingExpense(false); }}
                        className="p-1 rounded-lg hover:bg-blue-50 transition-colors shrink-0">
                        <Edit3 className="h-3.5 w-3.5" style={{ color: '#1D1D1F' }} />
                      </button>
                      {confirmId === e.id ? (
                        <div className="flex gap-1 shrink-0">
                          <button onClick={() => handleDelete(e.id, 'expense')} disabled={deleteExpense.isPending} className="text-xs px-2 py-1 rounded-lg font-semibold" style={{ background: '#FF3B30', color: '#fff' }}>Sí</button>
                          <button onClick={() => setConfirmId(null)} className="text-xs px-2 py-1 rounded-lg border">No</button>
                        </div>
                      ) : (
                        <button onClick={() => handleDelete(e.id, 'expense')} className="p-1 rounded-lg hover:bg-red-50 transition-colors shrink-0">
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </button>
                      )}
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* ── OCUPACIÓN ── */}
          <div className="px-4 py-3 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#B86A00' }}>
              Ocupación · {data.occupancy.length} hab.
            </p>
            {data.occupancy.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin contratos activos</p>
            ) : (
              <div className="space-y-1">
                {data.occupancy.map(o => (
                  <div key={o.contract_number} className={rowBase} style={rowStyle}>
                    <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                      style={{ background: '#FFF5E6', color: '#B86A00' }}>{o.room_name}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">{o.resident}</p>
                      <p className="text-xs text-muted-foreground">{o.contract_number} · {formatMoney(o.monthly_rent)}/mes</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── TICKETS ── */}
          <div className="px-4 py-3 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#8FA0B0' }}>
              Tickets · {data.tickets.length}
            </p>
            {data.tickets.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin tickets en este mes</p>
            ) : (
              <div className="space-y-1">
                {data.tickets.map(t => (
                  <Link key={t.id} href={`/admin/tickets/${t.id}`}>
                    <div className={`${rowBase} hover:bg-accent transition-colors`} style={rowStyle}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{t.title ?? t.category}</p>
                        <p className="text-xs text-muted-foreground">{t.room_name} · {formatDate(t.created_at)}</p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                        style={{ color: PRIORITY_COLOR_MAP[t.priority] ?? '#8FA0B0', background: `${PRIORITY_COLOR_MAP[t.priority] ?? '#8FA0B0'}18` }}>
                        {t.priority}
                      </span>
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}

function ResumenTab({ propertyId }: { propertyId: string }) {
  const { data: rooms } = useRooms(propertyId);
  const { data: contracts } = useContracts({ property_id: propertyId, status: 'ACTIVE' });
  const { data: obligations } = useObligations(undefined, 'OVERDUE');
  const { data: tickets } = useTickets(undefined, propertyId);
  const { data: analytics, isLoading: analyticsLoading } = usePropertyAnalytics(propertyId);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [expandedMonth, setExpandedMonth] = useState<{ yr: number; mo: number } | null>(null);

  const toggleMonth = (yr: number, mo: number) => {
    setExpandedMonth(prev => prev?.yr === yr && prev?.mo === mo ? null : { yr, mo });
  };

  const totalRooms = rooms?.length ?? 0;
  const occupiedRooms = (rooms ?? []).filter(r => r.status === 'OCCUPIED').length;
  const vacantRooms = totalRooms - occupiedRooms;
  const occupancy = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  const OPEN = new Set(['NEW', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS']);
  const openTickets = (tickets ?? []).filter(t => OPEN.has(t.status)).length;
  const overdueCount = (obligations ?? []).length;

  const now = Date.now();
  const in30 = now + 30 * 86400000;
  const expiring = (contracts ?? [])
    .filter(c => { const d = new Date(c.end_date).getTime(); return d >= now && d <= in30; })
    .sort((a, b) => new Date(a.end_date).getTime() - new Date(b.end_date).getTime());

  // Analytics derived data
  const years = (analytics?.byYear ?? []).map(y => y.year);
  const filteredMonths = selectedYear === 'all'
    ? (analytics?.byMonth ?? [])
    : (analytics?.byMonth ?? []).filter(m => m.yr === selectedYear);

  const viewRevenue = filteredMonths.reduce((s, m) => s + m.revenue, 0);
  const viewExpenses = filteredMonths.reduce((s, m) => s + m.expenses, 0);
  const viewNet = viewRevenue - viewExpenses;
  const margin = viewRevenue > 0 ? Math.round((viewNet / viewRevenue) * 100) : 0;

  const selectedYearData = selectedYear !== 'all'
    ? analytics?.byYear.find(y => y.year === selectedYear)
    : null;

  const thisYearNum = new Date().getFullYear();
  const thisYearRev = analytics?.byYear.find(y => y.year === thisYearNum)?.revenue ?? 0;
  const annualGoal = (analytics?.mrr ?? 0) * 12;
  const avancePct = annualGoal > 0 ? Math.round((thisYearRev / annualGoal) * 100) : 0;

  return (
    <div className="space-y-5">

      {/* ─── KPI row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {[
          { label: 'Ocupación', value: `${occupancy}%`, sub: `${occupiedRooms}/${totalRooms} hab.`, color: occupancy >= 85 ? '#3DAA6E' : '#FF9500' },
          { label: 'MRR', value: formatMoney(analytics?.mrr ?? 0), sub: 'Ingresos recurrentes', color: '#1D1D1F' },
          { label: 'Tickets abiertos', value: String(openTickets), sub: openTickets === 0 ? 'Todo en orden ✓' : 'Requieren atención', color: openTickets === 0 ? '#3DAA6E' : '#FF3B30' },
          { label: 'Cobros vencidos', value: String(overdueCount), sub: overdueCount === 0 ? 'Al día ✓' : 'Acción requerida', color: overdueCount === 0 ? '#3DAA6E' : '#FF3B30' },
          { label: 'Habitaciones vacantes', value: String(vacantRooms), sub: vacantRooms === 0 ? 'Propiedad llena ✓' : 'Disponibles', color: vacantRooms === 0 ? '#3DAA6E' : '#1D1D1F' },
          { label: 'Meta anual', value: `${avancePct}%`, sub: `${formatMoney(thisYearRev)} / ${formatMoney(annualGoal)}`, color: avancePct >= 100 ? '#3DAA6E' : avancePct >= 60 ? '#FF9500' : '#1D1D1F' },
        ].map(s => (
          <div key={s.label} className="rounded-[12px] border p-4" style={{ borderColor: 'rgba(0,0,0,0.06)', background: 'white' }}>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: s.color, letterSpacing: '-0.5px' }}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* ─── Contracts expiring soon ───────────────────────────────────── */}
      {expiring.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Contratos por vencer (30 días)</p>
          <div className="space-y-1">
            {expiring.map(c => {
              const daysLeft = Math.ceil((new Date(c.end_date).getTime() - Date.now()) / 86400000);
              return (
                <Link key={c.id} href={`/admin/contracts/${c.id}`}>
                  <div className="flex items-center gap-3 px-4 py-3 rounded-[12px] border hover:bg-accent transition-colors"
                    style={{ borderColor: 'rgba(255,149,0,0.2)', background: '#FFFAF5' }}>
                    <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: '#FF9500' }} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{(c as { resident_name?: string }).resident_name ?? 'Residente'}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(c.end_date)}</p>
                    </div>
                    <span className="text-sm font-semibold shrink-0" style={{ color: '#FF9500' }}>{daysLeft}d</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Historical Analytics ──────────────────────────────────────── */}
      <div className="rounded-[16px] border" style={{ borderColor: 'rgba(0,0,0,0.07)', background: 'white' }}>

        {/* Header + year tabs */}
        <div className="px-4 pt-4 pb-3 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
          <p className="text-sm font-semibold mb-3">Historial financiero</p>
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={() => setSelectedYear('all')}
              className="px-3 py-1 rounded-full text-xs font-medium transition-all"
              style={{ background: selectedYear === 'all' ? '#0071E3' : '#F8F6F2', color: selectedYear === 'all' ? '#fff' : '#4A5568' }}
            >
              Todo
            </button>
            {years.map(yr => (
              <button
                key={yr}
                onClick={() => setSelectedYear(yr)}
                className="px-3 py-1 rounded-full text-xs font-medium transition-all"
                style={{ background: selectedYear === yr ? '#0071E3' : '#F8F6F2', color: selectedYear === yr ? '#fff' : '#4A5568' }}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {analyticsLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Calculando...</div>
        ) : !analytics || (analytics.byMonth.length === 0) ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Sin datos registrados aún.</div>
        ) : (
          <>
            {/* Summary cards for selected period */}
            <div className="grid grid-cols-2 gap-px sm:grid-cols-4" style={{ background: 'rgba(0,0,0,0.05)' }}>
              {[
                { label: 'Ingresos', value: formatMoney(viewRevenue), color: '#3DAA6E' },
                { label: 'Gastos', value: formatMoney(viewExpenses), color: '#FF3B30' },
                { label: 'Utilidad', value: formatMoney(viewNet), color: viewNet >= 0 ? '#1D1D1F' : '#FF3B30' },
                { label: 'Margen', value: `${margin}%`, color: margin >= 30 ? '#3DAA6E' : margin >= 0 ? '#FF9500' : '#FF3B30' },
              ].map(s => (
                <div key={s.label} className="px-4 py-3" style={{ background: 'white' }}>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-lg font-bold mt-0.5" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Year summary table — only when "Todo" selected */}
            {selectedYear === 'all' && analytics.byYear.length > 1 && (
              <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Por año</p>
                <div className="space-y-0 overflow-hidden rounded-[10px] border" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
                  <div className="grid text-xs font-medium text-muted-foreground px-3 py-1.5 border-b" style={{ gridTemplateColumns: '60px 1fr 1fr 1fr 60px', borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
                    <span>Año</span><span className="text-right">Ingresos</span><span className="text-right">Gastos</span><span className="text-right">Utilidad</span><span className="text-right">Ocup.</span>
                  </div>
                  {analytics.byYear.map((y, i) => (
                    <button
                      key={y.year}
                      onClick={() => setSelectedYear(y.year)}
                      className="w-full grid text-xs px-3 py-2.5 text-left hover:bg-blue-50 transition-colors"
                      style={{ gridTemplateColumns: '60px 1fr 1fr 1fr 60px', background: i % 2 === 0 ? 'white' : '#F8F6F2' }}
                    >
                      <span className="font-semibold">{y.year}</span>
                      <span className="text-right font-medium" style={{ color: '#3DAA6E' }}>{formatMoney(y.revenue)}</span>
                      <span className="text-right" style={{ color: '#FF3B30' }}>{formatMoney(y.expenses)}</span>
                      <span className="text-right font-medium" style={{ color: y.net >= 0 ? '#1D1D1F' : '#FF3B30' }}>{formatMoney(y.net)}</span>
                      <span className="text-right text-muted-foreground">{y.occupancyAvg}%</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Monthly breakdown */}
            <div className="px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                {selectedYear === 'all' ? 'Detalle mensual (todos los años)' : `Meses de ${selectedYear}`}
              </p>
              {filteredMonths.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Sin movimientos en este período.</p>
              ) : (
                <div className="overflow-hidden rounded-[10px] border" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
                  <div className="grid text-xs font-medium text-muted-foreground px-3 py-1.5 border-b" style={{ gridTemplateColumns: selectedYear === 'all' ? '100px 1fr 1fr 1fr 50px' : '80px 1fr 1fr 1fr 50px', borderColor: 'rgba(0,0,0,0.06)', background: '#F9F9FB' }}>
                    <span>Mes</span><span className="text-right">Ingresos</span><span className="text-right">Gastos</span><span className="text-right">Utilidad</span><span className="text-right">Ocup.</span>
                  </div>
                  <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                    {[...filteredMonths].reverse().map((m, i) => {
                      const netColor = m.net > 0 ? '#1D1D1F' : m.net < 0 ? '#FF3B30' : '#8FA0B0';
                      const isExpanded = expandedMonth?.yr === m.yr && expandedMonth?.mo === m.mo;
                      return (
                        <button
                          key={`${m.yr}-${m.mo}`}
                          onClick={() => toggleMonth(m.yr, m.mo)}
                          className="w-full grid text-xs px-3 py-2.5 text-left hover:bg-blue-50 transition-colors"
                          style={{ gridTemplateColumns: selectedYear === 'all' ? '100px 1fr 1fr 1fr 50px' : '80px 1fr 1fr 1fr 50px', background: isExpanded ? 'rgba(0,0,0,.025)' : i % 2 === 0 ? 'white' : '#F8F6F2', borderLeft: isExpanded ? '3px solid #0071E3' : '3px solid transparent' }}
                        >
                          <span className="font-medium text-foreground" style={{ color: isExpanded ? '#1D1D1F' : undefined }}>
                            {selectedYear === 'all' ? `${MONTH_NAMES[m.mo - 1]} ${m.yr}` : MONTH_NAMES[m.mo - 1]}
                          </span>
                          <span className="text-right" style={{ color: m.revenue > 0 ? '#3DAA6E' : '#8FA0B0' }}>{m.revenue > 0 ? formatMoney(m.revenue) : '—'}</span>
                          <span className="text-right" style={{ color: m.expenses > 0 ? '#FF3B30' : '#8FA0B0' }}>{m.expenses > 0 ? formatMoney(m.expenses) : '—'}</span>
                          <span className="text-right font-medium" style={{ color: netColor }}>{(m.revenue > 0 || m.expenses > 0) ? formatMoney(m.net) : '—'}</span>
                          <span className="text-right text-muted-foreground">{m.occupancyPct > 0 ? `${m.occupancyPct}%` : '—'}</span>
                        </button>
                      );
                    })}
                  </div>
                  {/* Footer totals */}
                  <div className="grid text-xs font-semibold px-3 py-2.5 border-t" style={{ gridTemplateColumns: selectedYear === 'all' ? '100px 1fr 1fr 1fr 50px' : '80px 1fr 1fr 1fr 50px', borderColor: 'rgba(0,0,0,0.08)', background: '#F8F6F2' }}>
                    <span>Total</span>
                    <span className="text-right" style={{ color: '#3DAA6E' }}>{formatMoney(viewRevenue)}</span>
                    <span className="text-right" style={{ color: '#FF3B30' }}>{formatMoney(viewExpenses)}</span>
                    <span className="text-right" style={{ color: viewNet >= 0 ? '#1D1D1F' : '#FF3B30' }}>{formatMoney(viewNet)}</span>
                    <span className="text-right text-muted-foreground">
                      {selectedYearData ? `${selectedYearData.occupancyAvg}%` : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Month detail panel — renders outside the scroll container */}
            {expandedMonth && (
              <div className="px-4 pb-4">
                <MonthDetailPanel
                  propertyId={propertyId}
                  yr={expandedMonth.yr}
                  mo={expandedMonth.mo}
                  onClose={() => setExpandedMonth(null)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: property, isLoading, isError, error, refetch } = useProperty(params.id);
  const updateProperty = useUpdateProperty(params.id);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !property) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <div>
      <PageHeader
        title={property.name}
        description={[property.address, property.city, property.state, property.country].filter(Boolean).join(', ')}
        actions={
          <div className="flex gap-2">
            <PropertyStatusButton property={property} />
            <EditPropertyDialog property={property} />
          </div>
        }
      />

      {property.status !== 'ACTIVE' && (
        <div className="mb-4 flex items-center gap-2 rounded-[12px] border px-4 py-3 text-sm"
          style={{ borderColor: 'rgba(255,149,0,0.3)', background: '#FFFAF0', color: '#B86A00' }}>
          <Archive className="h-4 w-4 shrink-0" />
          <span>Esta propiedad está <strong>{property.status === 'INACTIVE' ? 'inactiva' : property.status.toLowerCase()}</strong>. El historial se conserva completo. Puedes reactivarla cuando quieras.</span>
        </div>
      )}

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center gap-4 p-4">
          <PhotoUploader
            entityType="property"
            entityId={property.id}
            currentUrl={property.photo_url}
            size={72}
            onUpdate={url => updateProperty.mutateAsync({ photo_url: url })}
          />
          <StatusBadge status={property.status} />
          {(property.address || property.city) && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {[property.address, property.city, property.state, property.zip_code, property.country].filter(Boolean).join(', ')}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="habitaciones">
        <TabsList className="flex overflow-x-auto gap-0.5 h-auto p-1 w-full justify-start [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' } as React.CSSProperties}>
          <TabsTrigger value="resumen" className="shrink-0 gap-1.5" title="Resumen"><BarChart2 className="h-4 w-4" /><span className="hidden sm:inline">Resumen</span></TabsTrigger>
          <TabsTrigger value="habitaciones" className="shrink-0 gap-1.5" title="Habitaciones"><Home className="h-4 w-4" /><span className="hidden sm:inline">Habitaciones</span></TabsTrigger>
          <TabsTrigger value="residentes" className="shrink-0 gap-1.5" title="Residentes"><Users2 className="h-4 w-4" /><span className="hidden sm:inline">Residentes</span></TabsTrigger>
          <TabsTrigger value="contratos" className="shrink-0 gap-1.5" title="Contratos"><FileText className="h-4 w-4" /><span className="hidden sm:inline">Contratos</span></TabsTrigger>
          <TabsTrigger value="finanzas" className="shrink-0 gap-1.5" title="Finanzas"><DollarSign className="h-4 w-4" /><span className="hidden sm:inline">Finanzas</span></TabsTrigger>
          <TabsTrigger value="operaciones" className="shrink-0 gap-1.5" title="Operaciones"><ClipboardList className="h-4 w-4" /><span className="hidden sm:inline">Operaciones</span></TabsTrigger>
          <TabsTrigger value="areas" className="shrink-0 gap-1.5" title="Áreas Comunes"><CalendarRange className="h-4 w-4" /><span className="hidden sm:inline">Áreas Comunes</span></TabsTrigger>
          <TabsTrigger value="compliance" className="shrink-0 gap-1.5" title="Compliance"><ShieldX className="h-4 w-4" /><span className="hidden sm:inline">Compliance</span></TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="resumen"><ResumenTab propertyId={property.id} /></TabsContent>
          <TabsContent value="habitaciones"><HabitacionesTab propertyId={property.id} /></TabsContent>
          <TabsContent value="residentes"><ResidentesTab propertyId={property.id} /></TabsContent>
          <TabsContent value="contratos"><ContratosTab propertyId={property.id} /></TabsContent>
          <TabsContent value="finanzas"><FinanzasTab propertyId={property.id} /></TabsContent>
          <TabsContent value="operaciones"><OperacionesTab propertyId={property.id} /></TabsContent>
          <TabsContent value="areas"><AreasTab propertyId={property.id} /></TabsContent>
          <TabsContent value="compliance"><ComplianceTab propertyId={property.id} /></TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
