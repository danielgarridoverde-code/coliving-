'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Mail, Phone, Home, FileText, Wallet, AlertTriangle, Wrench, RefreshCw, Clock, Plus, X, ShieldAlert, ShieldX, Car, UserCheck, FileArchive, Trash2, ExternalLink, Users2, LogIn, LogOut, Bell, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/data/status-badge';
import { MoveOutDialog } from '@/features/finance-ops/move-out-dialog';
import { DetailSkeleton, ErrorState, EmptyState, ListSkeleton } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  useResidentProfile, useResidentTimeline,
  useEmergencyContacts, useCreateEmergencyContact, useDeleteEmergencyContact,
  useVehicles, useCreateVehicle, useDeleteVehicle,
  useDocuments,
  useResidentVisits, useCreateResidentVisit, useCheckInVisit, useCheckOutVisit,
  useDeactivateResident, useReactivateResident, useChangeRoom, useUpdateResident,
  type ResidentVisit,
} from '@/features/residents/hooks';
import { PhotoUploader } from '@/components/ui/photo-uploader';
import { useRooms } from '@/features/properties/hooks';
import { useWarnings, useStrikes, useStrikeCount, useCreateWarning, useCreateStrike, useRules } from '@/features/compliance/hooks';
import { useSendNotification } from '@/features/notifications/hooks';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const N = '#1D1D1F'; const T = '#0071E3'; const G = '#3DAA6E';
const G3 = '#5F7488'; const RED = '#FF3B30'; const TE = '#E07A5F';
const BORDER = 'rgba(0,0,0,.07)';
const SPRING = { type: 'spring' as const, stiffness: 500, damping: 25 };
const SPRING_UI = { type: 'spring' as const, stiffness: 300, damping: 30 };

const AVATAR_PALETTE = [
  { from: '#0071E3', to: '#40AFFF' },
  { from: '#3DAA6E', to: '#5CDDA0' },
  { from: '#E07A5F', to: '#F5A893' },
  { from: '#9B6DCA', to: '#C49DFF' },
  { from: '#5BAA9D', to: '#80D4CC' },
  { from: '#C05040', to: '#E07870' },
];
function avatarColors(id: string) {
  const h = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

const RES_TABS = [
  { id: 'contracts',  label: 'Contratos'      },
  { id: 'payments',   label: 'Pagos'           },
  { id: 'penalties',  label: 'Penalizaciones'  },
  { id: 'disciplina', label: 'Disciplina'      },
  { id: 'tickets',    label: 'Tickets'         },
  { id: 'renewals',   label: 'Renovaciones'    },
  { id: 'contactos',  label: 'Contactos'       },
  { id: 'vehiculos',  label: 'Vehículos'       },
  { id: 'docs',       label: 'Docs'            },
  { id: 'visitas',    label: 'Visitas'         },
  { id: 'timeline',   label: 'Historial'       },
];

const humanizeEvent = (action: string) =>
  action.split('_').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');

export default function ResidentProfilePage() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useResidentProfile(params.id);
  const timeline = useResidentTimeline(params.id);
  const warnings = useWarnings(params.id);
  const strikes = useStrikes(params.id);
  const strikeCount = useStrikeCount(params.id);
  const { data: rules = [] } = useRules();
  const createWarning = useCreateWarning(params.id);
  const createStrike = useCreateStrike(params.id);

  const emergencyContacts = useEmergencyContacts(params.id);
  const createEmergencyContact = useCreateEmergencyContact(params.id);
  const deleteEmergencyContact = useDeleteEmergencyContact(params.id);
  const vehicles = useVehicles(params.id);
  const createVehicle = useCreateVehicle(params.id);
  const deleteVehicle = useDeleteVehicle(params.id);
  const updateResident = useUpdateResident(params.id);
  const documents = useDocuments(params.id);
  const visitsQuery = useResidentVisits(params.id);
  const createVisit = useCreateResidentVisit(params.id);
  const checkIn = useCheckInVisit(params.id);
  const checkOut = useCheckOutVisit(params.id);

  const [showAddVisit, setShowAddVisit] = useState(false);
  const [visitName, setVisitName] = useState('');
  const [visitPhone, setVisitPhone] = useState('');
  const [visitScheduled, setVisitScheduled] = useState('');

  const [showAddWarning, setShowAddWarning] = useState(false);
  const [warnDesc, setWarnDesc] = useState('');
  const [warnRuleId, setWarnRuleId] = useState('');
  const [showAddStrike, setShowAddStrike] = useState(false);
  const [strikeReason, setStrikeReason] = useState('');
  const [strikeRuleId, setStrikeRuleId] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelationship, setContactRelationship] = useState('');
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');

  const [showNotifDialog, setShowNotifDialog] = useState(false);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifPriority, setNotifPriority] = useState('MEDIUM');
  const sendNotification = useSendNotification();
  const deactivate = useDeactivateResident(params.id);
  const reactivate = useReactivateResident(params.id);
  const changeRoom = useChangeRoom(params.id);

  const [showChangeRoomDialog, setShowChangeRoomDialog] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');

  const [claimLoading, setClaimLoading] = useState(false);
  const [claimUrl, setClaimUrl] = useState<string | null>(null);
  const [claimEmailSent, setClaimEmailSent] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [showPinReset, setShowPinReset] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinSuccess, setPinSuccess] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('contracts');

  const availableRooms = useRooms(data?.resident.property_id ?? undefined, 'AVAILABLE');

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (isError || !data) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const { resident, contracts, payment_obligations, penalties, tickets, renewal_processes } = data;
  const name = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Residente sin nombre';

  const av = avatarColors(resident.id);
  const ini = ((resident.first_name?.[0] ?? '') + (resident.last_name?.[0] ?? '')).toUpperCase() || '?';
  const statusActive = resident.status === 'ACTIVE';

  return (
    <div>
      {/* Back link */}
      <motion.div initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={SPRING_UI}>
        <Link href="/admin/residents" style={{ display:'inline-flex', alignItems:'center', gap:5, fontSize:13, color:G3, textDecoration:'none', marginBottom:16 }}>
          <ArrowLeft size={14} strokeWidth={2} /> Residentes
        </Link>
      </motion.div>

      {/* ── HERO ── */}
      <motion.div
        initial={{ opacity:0, y:18 }}
        animate={{ opacity:1, y:0 }}
        transition={{ ...SPRING_UI, delay:0.04 }}
        style={{ background:`linear-gradient(135deg, #1A3550 0%, #1F4A6E 45%, #1E4A42 100%)`, borderRadius:22, padding:'22px 20px', marginBottom:16, boxShadow:'0 10px 40px rgba(20,50,80,.30)', position:'relative', overflow:'hidden' }}
      >
        {/* Decorative circles */}
        <div style={{ position:'absolute', top:-28, right:-28, width:130, height:130, borderRadius:'50%', background:'rgba(255,255,255,.04)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', bottom:-40, left:-15, width:110, height:110, borderRadius:'50%', background:'rgba(255,255,255,.03)', pointerEvents:'none' }} />

        {/* Avatar + name row */}
        <div style={{ display:'flex', alignItems:'flex-start', gap:14, marginBottom:18 }}>
          {/* Avatar (tappable for photo upload) */}
          <div style={{ position:'relative', width:68, height:68, flexShrink:0 }}>
            <div style={{ width:68, height:68, borderRadius:22, background:`linear-gradient(135deg, ${av.from}, ${av.to})`, display:'flex', alignItems:'center', justifyContent:'center', border:'2px solid rgba(255,255,255,.22)', boxShadow:`0 6px 20px ${av.from}55` }}>
              {resident.photo_url
                ? <img src={resident.photo_url} alt={name} style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:20 }} />
                : <span style={{ fontSize:24, fontWeight:800, color:'#fff', letterSpacing:'-.5px' }}>{ini}</span>
              }
            </div>
            {/* Invisible overlay for PhotoUploader */}
            <div style={{ position:'absolute', inset:0, opacity:0, overflow:'hidden', borderRadius:22 }}>
              <PhotoUploader entityType="resident" entityId={resident.id} currentUrl={resident.photo_url} size={68} onUpdate={url => updateResident.mutateAsync({ photo_url: url })} />
            </div>
          </div>
          {/* Name + location */}
          <div style={{ flex:1, minWidth:0, paddingTop:2 }}>
            <h1 style={{ fontSize:22, fontWeight:800, color:'#fff', margin:0, letterSpacing:'-.4px', lineHeight:1.2 }}>{name}</h1>
            <p style={{ fontSize:12, color:'rgba(255,255,255,.55)', margin:'4px 0 0', display:'flex', alignItems:'center', gap:4 }}>
              {resident.property_name && <span>{resident.property_name}</span>}
              {resident.room_name && <><span style={{ opacity:.35 }}>·</span><span>Hab. {resident.room_name}</span></>}
            </p>
          </div>
          {/* Status pill */}
          <span style={{ fontSize:10, fontWeight:700, padding:'4px 10px', borderRadius:999, background: statusActive ? 'rgba(61,170,110,.22)' : 'rgba(224,122,95,.22)', color: statusActive ? '#7BEDB5' : '#F9B09E', border:`1px solid ${statusActive ? 'rgba(61,170,110,.3)' : 'rgba(224,122,95,.3)'}`, flexShrink:0 }}>
            {resident.status === 'ACTIVE' ? 'Activo' : resident.status === 'PAST' ? 'Anterior' : resident.status === 'SUSPENDED' ? 'Suspendido' : 'Pendiente'}
          </span>
        </div>

        {/* Stats row */}
        <div style={{ display:'flex', gap:20, paddingTop:14, borderTop:'1px solid rgba(255,255,255,.10)', flexWrap:'wrap' }}>
          {contracts[0]?.monthly_rent && (
            <div>
              <p style={{ fontSize:9, fontWeight:700, color:'rgba(255,255,255,.4)', textTransform:'uppercase', letterSpacing:'.09em', margin:0 }}>RENTA</p>
              <p style={{ fontSize:18, fontWeight:800, color:'#fff', margin:'3px 0 0', letterSpacing:'-.4px' }}>{formatMoney(contracts[0].monthly_rent)}</p>
            </div>
          )}
          {resident.email && (
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ fontSize:9, fontWeight:700, color:'rgba(255,255,255,.4)', textTransform:'uppercase', letterSpacing:'.09em', margin:0 }}>EMAIL</p>
              <p style={{ fontSize:12, fontWeight:600, color:'rgba(255,255,255,.75)', margin:'3px 0 0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{resident.email}</p>
            </div>
          )}
          {resident.move_in_date && (
            <div>
              <p style={{ fontSize:9, fontWeight:700, color:'rgba(255,255,255,.4)', textTransform:'uppercase', letterSpacing:'.09em', margin:0 }}>INGRESO</p>
              <p style={{ fontSize:12, fontWeight:600, color:'rgba(255,255,255,.75)', margin:'3px 0 0' }}>{formatDate(resident.move_in_date)}</p>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div style={{ display:'flex', gap:8, marginTop:16, flexWrap:'wrap' }}>
          <motion.button whileTap={{ scale:0.93 }} transition={SPRING}
            onClick={() => setShowNotifDialog(true)}
            style={{ height:34, padding:'0 14px', borderRadius:999, background:'rgba(255,255,255,.12)', border:'1px solid rgba(255,255,255,.18)', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
            <Bell size={12} color="#fff" strokeWidth={2} /> Notificar
          </motion.button>
          <motion.button whileTap={{ scale:0.93 }} transition={SPRING}
            onClick={() => { setSelectedRoomId(''); setShowChangeRoomDialog(true); }}
            style={{ height:34, padding:'0 14px', borderRadius:999, background:'rgba(255,255,255,.12)', border:'1px solid rgba(255,255,255,.18)', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
            <Home size={12} color="#fff" strokeWidth={2} /> Cambiar cuarto
          </motion.button>
          {statusActive ? (
            <motion.button whileTap={{ scale:0.93 }} transition={SPRING}
              disabled={deactivate.isPending}
              onClick={() => { if (confirm(`¿Desactivar a ${name}?`)) deactivate.mutate(undefined, { onSuccess: () => refetch() }); }}
              style={{ height:34, padding:'0 14px', borderRadius:999, background:'rgba(255,59,48,.2)', border:'1px solid rgba(255,59,48,.35)', color:'#FF8A7A', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
              Desactivar
            </motion.button>
          ) : (
            <motion.button whileTap={{ scale:0.93 }} transition={SPRING}
              disabled={reactivate.isPending}
              onClick={() => reactivate.mutate(undefined, { onSuccess: () => refetch() })}
              style={{ height:34, padding:'0 14px', borderRadius:999, background:'rgba(61,170,110,.2)', border:'1px solid rgba(61,170,110,.35)', color:'#7BEDB5', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
              Reactivar
            </motion.button>
          )}
          {statusActive && (contracts.find(c => ['ACTIVE','SIGNED','SENT'].includes(c.status)) ?? contracts[0]) && (
            <MoveOutDialog
              contractId={(contracts.find(c => ['ACTIVE','SIGNED','SENT'].includes(c.status)) ?? contracts[0]).id}
              residentName={name}
              trigger={
                <motion.button whileTap={{ scale:0.93 }} transition={SPRING}
                  style={{ height:34, padding:'0 14px', borderRadius:999, background:'rgba(255,149,0,.2)', border:'1px solid rgba(255,149,0,.35)', color:'#FFCB8A', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
                  <LogOut size={12} color="#FFCB8A" strokeWidth={2} /> Salida
                </motion.button>
              }
            />
          )}
        </div>
      </motion.div>

      <Dialog open={showNotifDialog} onOpenChange={setShowNotifDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enviar notificación a {name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="notif_title">Título</Label>
              <input
                id="notif_title"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="ej. Recordatorio de pago"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notif_msg">Mensaje (opcional)</Label>
              <Textarea
                id="notif_msg"
                placeholder="Detalle del mensaje…"
                rows={3}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Prioridad</Label>
              <Select value={notifPriority} onValueChange={setNotifPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Baja</SelectItem>
                  <SelectItem value="MEDIUM">Media</SelectItem>
                  <SelectItem value="HIGH">Alta</SelectItem>
                  <SelectItem value="CRITICAL">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {sendNotification.isError && (
              <p className="text-sm text-destructive">Error al enviar la notificación</p>
            )}
            {sendNotification.isSuccess && (
              <p className="text-sm text-green-600">Notificación enviada.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNotifDialog(false)}>Cancelar</Button>
            <Button
              disabled={!notifTitle.trim() || sendNotification.isPending}
              onClick={() =>
                sendNotification.mutate(
                  { user_id: resident.user_id, title: notifTitle, message: notifMessage || undefined, priority: notifPriority },
                  { onSuccess: () => { setShowNotifDialog(false); setNotifTitle(''); setNotifMessage(''); setNotifPriority('MEDIUM'); } },
                )
              }
            >
              {sendNotification.isPending ? 'Enviando…' : 'Enviar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change room dialog */}
      <Dialog open={showChangeRoomDialog} onOpenChange={setShowChangeRoomDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cambiar habitación — {name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Habitación actual: <strong>{resident.room_name ?? '—'}</strong>
            </p>
            <div className="space-y-1.5">
              <Label>Nueva habitación</Label>
              <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar habitación disponible" />
                </SelectTrigger>
                <SelectContent>
                  {(availableRooms.data ?? []).map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name} — ${Number(r.monthly_rent).toLocaleString('es-MX')}/mes
                    </SelectItem>
                  ))}
                  {availableRooms.isLoading && <SelectItem value="" disabled>Cargando…</SelectItem>}
                  {!availableRooms.isLoading && (availableRooms.data?.length ?? 0) === 0 && (
                    <SelectItem value="" disabled>Sin habitaciones disponibles</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            {changeRoom.isError && (
              <p className="text-sm text-destructive">No se pudo cambiar la habitación</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowChangeRoomDialog(false)}>Cancelar</Button>
            <Button
              disabled={!selectedRoomId || changeRoom.isPending}
              onClick={() =>
                changeRoom.mutate(selectedRoomId, {
                  onSuccess: () => { setShowChangeRoomDialog(false); refetch(); },
                })
              }
            >
              {changeRoom.isPending ? 'Cambiando…' : 'Confirmar cambio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Portal del Residente ─────────────────────────────────────── */}
      {resident.user_id && (
        <div style={{
          background: '#fff', border: '1px solid rgba(0,0,0,.09)',
          borderRadius: 14, padding: '16px 20px', marginBottom: 20,
          boxShadow: '0 2px 12px rgba(0,0,0,.08)',
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(91,170,157,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LogIn size={16} color="#0071E3" strokeWidth={1.75} />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#1D1D1F', margin: 0 }}>Portal del Residente</p>
                <p style={{ fontSize: 11, color: '#8FA0B0', margin: 0 }}>lolocoliving.com/login · PIN + email</p>
              </div>
            </div>
            {resident.email && (
              <span style={{ fontSize: 11, color: '#0071E3', background: 'rgba(91,170,157,.10)', borderRadius: 999, padding: '3px 10px', fontWeight: 600 }}>
                {resident.email}
              </span>
            )}
          </div>

          {/* Actions row */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {/* Send activation link */}
            <button
              disabled={claimLoading}
              onClick={async () => {
                setClaimLoading(true);
                setClaimUrl(null);
                setClaimEmailSent(false);
                setClaimError(null);
                try {
                  const { useAuthStore } = await import('@/lib/auth-store');
                  const token = useAuthStore.getState().token;
                  const res = await fetch(`/api/v1/users/${resident.user_id}/claim-token`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                  });
                  const json = await res.json();
                  if (!res.ok) throw new Error(json?.message ?? 'Error');
                  setClaimUrl(json.claim_url);
                  setClaimEmailSent(json.email_sent);
                } catch (e: unknown) {
                  setClaimError(e instanceof Error ? e.message : 'Error');
                } finally {
                  setClaimLoading(false);
                }
              }}
              style={{ height: 34, padding: '0 16px', borderRadius: 10, background: 'rgba(91,170,157,.12)', border: '1px solid rgba(91,170,157,.2)', color: '#0071E3', fontSize: 13, fontWeight: 700, cursor: claimLoading ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Mail size={13} color="#0071E3" />
              {claimLoading ? 'Generando…' : 'Enviar link de activación'}
            </button>

            {/* Reset PIN */}
            <button
              onClick={() => { setShowPinReset(v => !v); setPinValue(''); setPinSuccess(false); setPinError(null); }}
              style={{ height: 34, padding: '0 16px', borderRadius: 10, background: 'rgba(0,0,0,.06)', border: '1px solid rgba(0,0,0,.09)', color: '#1D1D1F', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <ShieldAlert size={13} color="#1D1D1F" />
              Resetear PIN
            </button>
          </div>

          {/* Claim result */}
          {claimEmailSent && claimUrl && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(61,170,110,.08)', borderRadius: 10, border: '1px solid rgba(61,170,110,.2)' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#3DAA6E', margin: '0 0 4px' }}>Email enviado · Link generado</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: '#1D1D1F', wordBreak: 'break-all', flex: 1 }}>{claimUrl}</span>
                <button
                  onClick={() => { navigator.clipboard.writeText(claimUrl); }}
                  style={{ flexShrink: 0, padding: '3px 10px', borderRadius: 12, background: '#fff', border: '1px solid rgba(0,0,0,.12)', fontSize: 11, color: '#1D1D1F', fontWeight: 700, cursor: 'pointer' }}
                >
                  Copiar
                </button>
              </div>
            </div>
          )}
          {claimError && (
            <p style={{ marginTop: 8, fontSize: 11, color: '#FF3B30' }}>Error: {claimError}</p>
          )}

          {/* PIN reset inline */}
          {showPinReset && (
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Nuevo PIN (4-6 dígitos)"
                value={pinValue}
                onChange={e => { setPinValue(e.target.value.replace(/\D/g, '')); setPinSuccess(false); setPinError(null); }}
                style={{ height: 34, padding: '0 12px', borderRadius: 10, border: '1px solid rgba(0,0,0,.15)', fontSize: 13, width: 180, outline: 'none' }}
              />
              <button
                disabled={pinValue.length < 4 || pinLoading}
                onClick={async () => {
                  setPinLoading(true);
                  setPinSuccess(false);
                  setPinError(null);
                  try {
                    const { useAuthStore } = await import('@/lib/auth-store');
                    const token = useAuthStore.getState().token;
                    const res = await fetch(`/api/v1/users/${resident.user_id}/reset-pin`, {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                      body: JSON.stringify({ pin: pinValue }),
                    });
                    if (!res.ok) { const j = await res.json(); throw new Error(j?.message ?? 'Error'); }
                    setPinSuccess(true);
                    setPinValue('');
                  } catch (e: unknown) {
                    setPinError(e instanceof Error ? e.message : 'Error');
                  } finally {
                    setPinLoading(false);
                  }
                }}
                style={{ height: 34, padding: '0 16px', borderRadius: 10, background: pinValue.length >= 4 ? '#0071E3' : 'rgba(91,138,232,.2)', border: 'none', color: '#fff', fontSize: 13, fontWeight: 700, cursor: pinValue.length >= 4 ? 'pointer' : 'default' }}
              >
                {pinLoading ? 'Guardando…' : 'Confirmar PIN'}
              </button>
              {pinSuccess && <span style={{ fontSize: 11, color: '#3DAA6E', fontWeight: 700 }}>PIN actualizado</span>}
              {pinError && <span style={{ fontSize: 11, color: '#FF3B30' }}>Error: {pinError}</span>}
            </div>
          )}
        </div>
      )}

      {/* ── iOS Tab Navigation ── */}
      <div style={{ display:'flex', gap:7, overflowX:'auto', scrollbarWidth:'none', WebkitOverflowScrolling:'touch' as any, marginBottom:18, paddingBottom:2 }}>
        {RES_TABS.map(tab => {
          const isActive = activeTab === tab.id;
          const badge = tab.id === 'disciplina' && (strikeCount.data?.count ?? 0) > 0 ? strikeCount.data!.count : null;
          return (
            <motion.button key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              whileTap={{ scale: 0.92 }}
              transition={SPRING}
              style={{ height:34, padding:'0 14px', borderRadius:999, border:`1.5px solid ${isActive ? N : BORDER}`, background: isActive ? N : '#fff', color: isActive ? '#fff' : G3, fontSize:12, fontWeight: isActive ? 700 : 500, cursor:'pointer', flexShrink:0, whiteSpace:'nowrap' as any, display:'flex', alignItems:'center', gap:5 }}>
              {tab.label}
              {badge && (
                <span style={{ fontSize:9, fontWeight:800, padding:'1px 5px', borderRadius:999, background: badge >= 3 ? '#FF3B30' : '#FF9500', color:'#fff', lineHeight:1.4 }}>{badge}</span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* ── Tab Content ── */}
      <div>

        {activeTab === 'contracts' && (<motion.div key="contracts" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {resident.status === 'SUSPENDED' && contracts.some(c => c.status === 'ACTIVE') && (
            <div
              className="mb-3 flex items-start gap-2.5 rounded-lg border px-4 py-3"
              style={{ background: '#FFFBEB', borderColor: '#FCD34D' }}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <p className="text-sm text-amber-800">
                <span className="font-semibold">Residente suspendido con contrato vigente.</span>{' '}
                La suspensión es administrativa (bloquea acceso al portal) pero no rescinde el arrendamiento.
                El contrato sigue activo y las obligaciones de pago se mantienen.
                Para rescindirlo debes cancelar el contrato por separado.
              </p>
            </div>
          )}
          {contracts.length === 0 ? (
            <EmptyState title="Sin contratos" description="Este residente aún no tiene contratos." />
          ) : (
            <div className="space-y-3">
              {contracts.map((c) => (
                <Link key={c.id} href={`/admin/contracts/${c.id}`}>
                  <Card className="transition-colors hover:bg-accent/50">
                    <CardContent className="flex items-center justify-between gap-3 p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{c.contract_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(c.start_date)} – {formatDate(c.end_date)} · {formatMoney(c.monthly_rent)}/mes
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {resident.status === 'SUSPENDED' && c.status === 'ACTIVE' && (
                          <span
                            className="rounded-full px-2 py-0.5 text-xs font-semibold"
                            style={{ background: '#FEF3C7', color: '#92400E' }}
                          >
                            Residente suspendido
                          </span>
                        )}
                        <StatusBadge status={c.status} />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </motion.div>)}

        {activeTab === 'payments' && (<motion.div key="payments" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {payment_obligations.length === 0 ? (
            <EmptyState title="Sin cobros" description="Los cobros futuros y pasados aparecerán aquí." />
          ) : (
            <div className="space-y-3">
              {payment_obligations.map((p) => (
                <Card key={p.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <Wallet className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="font-semibold">{formatMoney(p.amount_due)}</p>
                        <p className="text-sm text-muted-foreground">Vence {formatDate(p.due_date)}</p>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {activeTab === 'penalties' && (<motion.div key="penalties" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {penalties.length === 0 ? (
            <EmptyState title="Sin penalizaciones" description="Las penalizaciones aplicadas a este residente aparecerán aquí." />
          ) : (
            <div className="space-y-3">
              {penalties.map((p) => (
                <Card key={p.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{p.reason}</p>
                        <p className="text-sm text-muted-foreground">
                          {p.type} · {formatMoney(p.amount)} · {formatDate(p.created_at)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {activeTab === 'disciplina' && (<motion.div key="disciplina" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {/* Strike counter bar */}
          <div className="mb-4 rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold">Strikes ({strikeCount.data?.count ?? 0}/3)</p>
              <button
                onClick={() => setShowAddStrike(true)}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
              >
                <Plus className="h-3.5 w-3.5" /> Strike
              </button>
            </div>
            <div className="flex gap-2">
              {[1,2,3].map(n => (
                <div
                  key={n}
                  className={`h-3 flex-1 rounded-full ${(strikeCount.data?.count ?? 0) >= n ? 'bg-red-500' : 'bg-gray-200 dark:bg-gray-700'}`}
                />
              ))}
            </div>
            {(strikeCount.data?.count ?? 0) >= 3 && (
              <p className="mt-2 text-xs text-red-600 font-semibold">Maximo de strikes alcanzado — contrato suspendido automaticamente</p>
            )}
          </div>

          {/* Strike list */}
          <div className="mb-6">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Historial de Strikes</h4>
            {strikes.isLoading ? <ListSkeleton rows={2} /> : (strikes.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin strikes</p>
            ) : (
              <div className="space-y-2">
                {(strikes.data ?? []).map(s => (
                  <Card key={s.id}>
                    <CardContent className="flex items-start gap-3 p-3">
                      <ShieldX className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{s.reason}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(s.created_at)} · por {s.issued_by_first_name} {s.issued_by_last_name}
                          {s.notified_at ? ' · notificado' : ' · pendiente notificación'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Warnings */}
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Avisos</h4>
            <button
              onClick={() => setShowAddWarning(true)}
              className="flex items-center gap-1 rounded-lg bg-yellow-500 px-3 py-1 text-xs font-medium text-white hover:bg-yellow-600"
            >
              <Plus className="h-3.5 w-3.5" /> Warning
            </button>
          </div>
          {warnings.isLoading ? <ListSkeleton rows={2} /> : (warnings.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin avisos registrados</p>
          ) : (
            <div className="space-y-2">
              {(warnings.data ?? []).map(w => (
                <Card key={w.id} className={w.is_active === false ? 'opacity-50' : ''}>
                  <CardContent className="flex items-start gap-3 p-3">
                    <ShieldAlert className={`mt-0.5 h-4 w-4 shrink-0 ${w.is_active !== false ? 'text-yellow-500' : 'text-gray-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{w.description ?? '—'}</p>
                        {w.is_active === false && <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">Expirado</span>}
                        {w.is_active !== false && <span className="rounded-full bg-yellow-100 px-1.5 py-0.5 text-xs text-yellow-700">Activo</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Nivel {w.level} · {formatDate(w.created_at)} · expira {formatDate(w.expires_at)}
                        {w.notified_at ? ' · notificado' : ''}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Add Warning modal */}
          {showAddWarning && (
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
              <div className="w-full max-w-md rounded-2xl bg-white p-5 dark:bg-gray-900">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold">Emitir Warning</h3>
                  <button onClick={() => setShowAddWarning(false)}><X className="h-4 w-4" /></button>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">El residente recibirá una notificación automática. El warning expira en 20 días pero queda en el historial.</p>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">Regla relacionada (opcional)</label>
                    <select className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" value={warnRuleId} onChange={e => setWarnRuleId(e.target.value)}>
                      <option value="">Sin regla específica</option>
                      {rules.map(r => <option key={r.id} value={r.id}>{r.type} — {r.description}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">Descripción *</label>
                    <textarea rows={3} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" value={warnDesc} onChange={e => setWarnDesc(e.target.value)} placeholder="Explica el motivo del aviso..." />
                  </div>
                </div>
                <div className="mt-4 flex gap-3">
                  <button onClick={() => setShowAddWarning(false)} className="flex-1 rounded-xl border py-2 text-sm">Cancelar</button>
                  <button
                    disabled={!warnDesc.trim() || createWarning.isPending}
                    onClick={() => createWarning.mutate({ resident_id: params.id, rule_id: warnRuleId || undefined, description: warnDesc }, { onSuccess: () => { setShowAddWarning(false); setWarnDesc(''); setWarnRuleId(''); } })}
                    className="flex-1 rounded-xl bg-yellow-500 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {createWarning.isPending ? 'Emitiendo...' : 'Emitir Warning'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Add Strike modal */}
          {showAddStrike && (
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
              <div className="w-full max-w-md rounded-2xl bg-white p-5 dark:bg-gray-900">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-red-600">Emitir Strike</h3>
                  <button onClick={() => setShowAddStrike(false)}><X className="h-4 w-4" /></button>
                </div>
                {(strikeCount.data?.count ?? 0) >= 3 ? (
                  <p className="text-sm text-red-600">Este residente ya tiene 3 strikes. No se pueden emitir más.</p>
                ) : (
                  <>
                    <p className="mb-3 text-xs text-muted-foreground">
                      Un strike es una falta al contrato. Máximo 3. Al tercer strike el contrato se suspende automáticamente y el residente es notificado.
                    </p>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Regla violada (opcional)</label>
                        <select className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" value={strikeRuleId} onChange={e => setStrikeRuleId(e.target.value)}>
                          <option value="">Sin regla específica</option>
                          {rules.map(r => <option key={r.id} value={r.id}>{r.type} — {r.description}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Razón del strike *</label>
                        <textarea rows={3} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" value={strikeReason} onChange={e => setStrikeReason(e.target.value)} placeholder="Falta grave al contrato: ..." />
                      </div>
                    </div>
                    <div className="mt-4 flex gap-3">
                      <button onClick={() => setShowAddStrike(false)} className="flex-1 rounded-xl border py-2 text-sm">Cancelar</button>
                      <button
                        disabled={!strikeReason.trim() || createStrike.isPending}
                        onClick={() => createStrike.mutate({
                          resident_id: params.id,
                          contract_id: contracts?.[0]?.id,
                          reason: strikeReason,
                          rule_id: strikeRuleId || undefined,
                        }, { onSuccess: () => { setShowAddStrike(false); setStrikeReason(''); setStrikeRuleId(''); } })}
                        className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {createStrike.isPending ? 'Emitiendo...' : 'Emitir Strike'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </motion.div>)}

        {activeTab === 'tickets' && (<motion.div key="tickets" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {tickets.length === 0 ? (
            <EmptyState title="Sin tickets" description="Los tickets de mantenimiento y soporte aparecerán aquí." />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <Card key={t.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Wrench className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{t.title ?? 'Sin título'}</p>
                        <p className="text-sm text-muted-foreground">{formatDate(t.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {activeTab === 'renewals' && (<motion.div key="renewals" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {renewal_processes.length === 0 ? (
            <EmptyState title="Sin renovaciones" description="La actividad de renovación de contratos aparecerá aquí." />
          ) : (
            <div className="space-y-3">
              {renewal_processes.map((r) => (
                <Card key={r.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <RefreshCw className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">Etapa: {r.stage.replace(/_/g, ' ')}</p>
                        <p className="text-sm text-muted-foreground">
                          Actualizado {formatDate(r.updated_at ?? r.created_at)}
                          {r.resident_response ? ` · Residente: ${r.resident_response}` : ''}
                          {r.admin_decision ? ` · Admin: ${r.admin_decision}` : ''}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}
        {/* ── Contactos de emergencia ──────────────────────────────────────── */}
        {activeTab === 'contactos' && (<motion.div key="contactos" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          <div className="mb-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setShowAddContact((v) => !v)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Agregar contacto
            </Button>
          </div>
          {showAddContact && (
            <Card className="mb-4">
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Nombre *</Label>
                    <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Nombre completo" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Teléfono *</Label>
                    <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+52 55 0000 0000" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Parentesco</Label>
                    <Input value={contactRelationship} onChange={(e) => setContactRelationship(e.target.value)} placeholder="ej. Madre, Esposo" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { setShowAddContact(false); setContactName(''); setContactPhone(''); setContactRelationship(''); }}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={!contactName || !contactPhone || createEmergencyContact.isPending}
                    onClick={() => {
                      createEmergencyContact.mutate(
                        { name: contactName, phone: contactPhone, relationship: contactRelationship || undefined, is_primary: (emergencyContacts.data?.length ?? 0) === 0 },
                        { onSuccess: () => { setShowAddContact(false); setContactName(''); setContactPhone(''); setContactRelationship(''); } },
                      );
                    }}
                  >
                    Guardar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
          {emergencyContacts.isLoading && <ListSkeleton rows={2} />}
          {!emergencyContacts.isLoading && (emergencyContacts.data?.length ?? 0) === 0 && (
            <EmptyState title="Sin contactos de emergencia" description="Agrega un contacto de emergencia para este residente." />
          )}
          {emergencyContacts.data && emergencyContacts.data.length > 0 && (
            <div className="space-y-2">
              {emergencyContacts.data.map((c) => (
                <Card key={c.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <UserCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{c.name}</p>
                          {c.is_primary && <Badge variant="secondary" className="text-xs">Principal</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {c.phone}{c.relationship ? ` · ${c.relationship}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteEmergencyContact.mutate(c.id)}
                      disabled={deleteEmergencyContact.isPending}
                      className="rounded p-1 hover:bg-accent"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {/* ── Vehículos ─────────────────────────────────────────────────────── */}
        {activeTab === 'vehiculos' && (<motion.div key="vehiculos" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          <div className="mb-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setShowAddVehicle((v) => !v)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Agregar vehículo
            </Button>
          </div>
          {showAddVehicle && (
            <Card className="mb-4">
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Placa *</Label>
                    <Input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="ABC-1234" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Marca</Label>
                    <Input value={vehicleMake} onChange={(e) => setVehicleMake(e.target.value)} placeholder="ej. Toyota" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Modelo</Label>
                    <Input value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} placeholder="ej. Corolla" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Color</Label>
                    <Input value={vehicleColor} onChange={(e) => setVehicleColor(e.target.value)} placeholder="ej. Blanco" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { setShowAddVehicle(false); setVehiclePlate(''); setVehicleMake(''); setVehicleModel(''); setVehicleColor(''); }}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={!vehiclePlate || createVehicle.isPending}
                    onClick={() => {
                      createVehicle.mutate(
                        { license_plate: vehiclePlate, make: vehicleMake || undefined, model: vehicleModel || undefined, color: vehicleColor || undefined },
                        { onSuccess: () => { setShowAddVehicle(false); setVehiclePlate(''); setVehicleMake(''); setVehicleModel(''); setVehicleColor(''); } },
                      );
                    }}
                  >
                    Guardar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
          {vehicles.isLoading && <ListSkeleton rows={2} />}
          {!vehicles.isLoading && (vehicles.data?.length ?? 0) === 0 && (
            <EmptyState title="Sin vehículos registrados" description="Registra el vehículo del residente para control de acceso." />
          )}
          {vehicles.data && vehicles.data.length > 0 && (
            <div className="space-y-2">
              {vehicles.data.map((v) => (
                <Card key={v.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <Car className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm">{v.license_plate}</p>
                        <p className="text-xs text-muted-foreground">
                          {[v.make, v.model, v.color].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteVehicle.mutate(v.id)}
                      disabled={deleteVehicle.isPending}
                      className="rounded p-1 hover:bg-accent"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {/* ── Documentos ────────────────────────────────────────────────────── */}
        {activeTab === 'docs' && (<motion.div key="docs" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {documents.isLoading && <ListSkeleton rows={3} />}
          {!documents.isLoading && (documents.data?.length ?? 0) === 0 && (
            <EmptyState title="Sin documentos" description="Los documentos cargados para este residente aparecerán aquí." />
          )}
          {documents.data && documents.data.length > 0 && (
            <div className="space-y-2">
              {documents.data.map((d) => (
                <Card key={d.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileArchive className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm">{d.file_name ?? d.file_url.split('/').pop()}</p>
                        <p className="text-xs text-muted-foreground">
                          {d.category ?? d.entity_type} · {formatDate(d.uploaded_at)}
                        </p>
                      </div>
                    </div>
                    <a
                      href={d.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded p-1 hover:bg-accent"
                    >
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {/* ── Visitas ───────────────────────────────────────────────────────── */}
        {activeTab === 'visitas' && (<motion.div key="visitas" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Users2 className="h-4 w-4 text-muted-foreground" />
              Visitas registradas
            </h3>
            <Button size="sm" variant="outline" onClick={() => setShowAddVisit(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Registrar visita
            </Button>
          </div>
          {showAddVisit && (
            <Card className="mb-3 border-dashed">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Nueva visita</p>
                  <button onClick={() => setShowAddVisit(false)}><X className="h-4 w-4" /></button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Nombre del visitante *</Label>
                    <Input placeholder="Nombre completo" value={visitName} onChange={(e) => setVisitName(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Teléfono</Label>
                    <Input placeholder="+52 55..." value={visitPhone} onChange={(e) => setVisitPhone(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Fecha y hora *</Label>
                    <Input type="datetime-local" value={visitScheduled} onChange={(e) => setVisitScheduled(e.target.value)} />
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={!visitName.trim() || !visitScheduled || createVisit.isPending}
                  onClick={() => createVisit.mutate(
                    { visitor_name: visitName.trim(), phone: visitPhone || undefined, scheduled_at: visitScheduled },
                    {
                      onSuccess: () => {
                        setShowAddVisit(false);
                        setVisitName(''); setVisitPhone(''); setVisitScheduled('');
                      },
                    }
                  )}
                >
                  {createVisit.isPending ? 'Guardando…' : 'Registrar'}
                </Button>
              </CardContent>
            </Card>
          )}
          {visitsQuery.isLoading && <ListSkeleton rows={3} />}
          {!visitsQuery.isLoading && (visitsQuery.data?.length ?? 0) === 0 && (
            <EmptyState title="Sin visitas" description="Las visitas registradas para este residente aparecerán aquí." />
          )}
          {visitsQuery.data && visitsQuery.data.length > 0 && (
            <div className="space-y-2">
              {visitsQuery.data.map((v: ResidentVisit) => (
                <Card key={v.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Users2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm">{v.visitor_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(v.scheduled_at)}
                          {v.phone ? ` · ${v.phone}` : ''}
                        </p>
                        {v.checkin_at && (
                          <p className="text-xs text-green-600">Ingresó {formatDate(v.checkin_at)}</p>
                        )}
                        {v.checkout_at && (
                          <p className="text-xs text-muted-foreground">Salió {formatDate(v.checkout_at)}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge status={v.status} />
                      {v.status === 'REGISTERED' && (
                        <Button size="sm" variant="outline" onClick={() => checkIn.mutate(v.id)}>
                          <LogIn className="mr-1 h-3 w-3" />
                          Check-in
                        </Button>
                      )}
                      {v.status === 'ARRIVED' && (
                        <Button size="sm" variant="outline" onClick={() => checkOut.mutate(v.id)}>
                          <LogOut className="mr-1 h-3 w-3" />
                          Check-out
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}

        {/* ── Historial ─────────────────────────────────────────────────────── */}
        {activeTab === 'timeline' && (<motion.div key="timeline" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={SPRING_UI}>
          {timeline.isLoading && <ListSkeleton rows={4} />}
          {timeline.isError && <ErrorState error={timeline.error} onRetry={() => timeline.refetch()} />}
          {!timeline.isLoading && !timeline.isError && (timeline.data?.length ?? 0) === 0 && (
            <EmptyState title="Sin eventos" description="La actividad de este residente aparecerá aquí conforme ocurra." />
          )}
          {!timeline.isLoading && timeline.data && timeline.data.length > 0 && (
            <div className="space-y-2">
              {timeline.data.map((entry) => (
                <Card key={entry.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm">{humanizeEvent(entry.action)}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.entity_type.replace(/_/g, ' ')}
                          {entry.entity_id ? ` · ${entry.entity_id.slice(0, 8)}…` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted-foreground">{entry.category}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(entry.created_at)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>)}
      </div>
    </div>
  );
}
