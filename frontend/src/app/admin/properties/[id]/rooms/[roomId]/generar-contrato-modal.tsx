'use client';

import { useState, useCallback, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { FileText, Download, X, ChevronDown, ChevronRight, RefreshCw, Users, Send, CheckCircle } from 'lucide-react';
import type { ContractData, ContractInventory, DepositType } from '@/lib/contract-pdf';
import { contractsApi } from '@/features/contracts/api';
import { filesApi } from '@/features/files/api';
import { useResidentSearch } from '@/features/residents/hooks';

import { ContractPDF } from '@/lib/contract-pdf';

// PDFDownloadLink uses URL.createObjectURL — browser-only, must skip SSR
const PDFDownloadLink = dynamic(
  () => import('@react-pdf/renderer').then(m => m.PDFDownloadLink),
  { ssr: false, loading: () => null },
);

// ─── Design tokens ────────────────────────────────────────────────────────────
const T   = '#0071E3';
const N   = '#1D1D1F';
const G   = '#3DAA6E';
const GR  = '#8FA0B0';
const BG  = '#F5F5F7';
const ERR = '#FF3B30';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Props {
  roomName: string;
  propertyAddress: string;
  propertyCity: string;
  propertyState: string;
  monthlyRent: number;
  depositAmount: number;
  propertyId: string;
  roomId: string;
  residentId?: string;
  residentName?: string;
  onClose: () => void;
}

type SendStep = 'idle' | 'creating' | 'generating' | 'uploading' | 'sending' | 'done';

const STEP_LABELS: Record<SendStep, string> = {
  idle: '',
  creating: 'Creando contrato…',
  generating: 'Generando PDF…',
  uploading: 'Subiendo PDF…',
  sending: 'Enviando para firma…',
  done: '✓ Enviado',
};

// ─── Small helpers ────────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: GR, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 5 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width: '100%', height: 38, border: `1.5px solid rgba(0,0,0,.14)`, borderRadius: 10, padding: '0 12px', fontSize: 13, color: N, outline: 'none', boxSizing: 'border-box', background: '#fff' }}
      onFocus={e => (e.target.style.borderColor = T)}
      onBlur={e => (e.target.style.borderColor = 'rgba(0,0,0,.14)')}
    />
  );
}

function SectionHead({ icon, title }: { icon: string; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid rgba(0,0,0,.08)' }}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      <p style={{ fontSize: 13, fontWeight: 700, color: N }}>{title}</p>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        height: 34, padding: '0 14px', borderRadius: 999,
        background: active ? T : 'rgba(0,0,0,.05)',
        color: active ? '#fff' : N,
        fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
        transition: 'all .15s',
      }}
    >
      {children}
    </button>
  );
}

function CheckRow({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '4px 0' }}
    >
      <div style={{
        width: 18, height: 18, borderRadius: 10,
        background: checked ? T : '#fff',
        border: `1.5px solid ${checked ? T : 'rgba(0,0,0,.2)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, transition: 'all .12s',
      }}>
        {checked && <span style={{ color: '#fff', fontSize: 11, fontWeight: 800 }}>✓</span>}
      </div>
      <span style={{ fontSize: 13, color: N }}>{label}</span>
    </div>
  );
}

// ─── Extract room letter from name ────────────────────────────────────────────
function extractRoomLetter(roomName: string): string {
  // Try last uppercase letter: "Habitación C" → "C", "Room A" → "A", "C" → "C"
  const m = roomName.match(/([A-Z])(?:\s*$|\b(?!\w))/);
  if (m) return m[1];
  // Fallback: last non-space character
  return roomName.trim().slice(-1).toUpperCase() || 'X';
}

function calcEndDate(startStr: string, months: number): string {
  if (!startStr) return '';
  const s = new Date(startStr + 'T00:00:00');
  if (isNaN(s.getTime())) return '';
  const end = new Date(s.getFullYear(), s.getMonth() + months, 0);
  return end.toISOString().slice(0, 10);
}

const DEFAULT_INVENTORY: ContractInventory = {
  puertaBuenEstado: true, ventanaBuenEstado: true,
  camaQueen: true, colchonQueen: true, almohadas: 2,
  juegoSabanas: true, mesaNoche: true, televisor: false,
  televisorMarca: '', ventiladorTecho: true, ventiladorMarca: '',
  lamparas: true, closet: true, cerraduraFuncional: true,
  refrigeradorPersonal: true, refrigeradorMarca: '',
  pisoBuenEstado: true, paredesSinDanos: true, limpiezaAdecuada: true,
  platosLlanos: true, platosHondos: true, vasos: true, tazas: true,
  tenedores: true, cuchillos: true, cucharas: true, cucharillas: true,
};

// ─── Main Component ───────────────────────────────────────────────────────────
export function GenerarContratoModal({
  roomName, propertyAddress, propertyCity, propertyState,
  monthlyRent, depositAmount, propertyId, roomId, residentId, residentName, onClose,
}: Props) {
  const today = new Date();
  const roomLetter = extractRoomLetter(roomName);

  // Resident search (only used when residentId prop is not provided)
  const [residentQuery, setResidentQuery] = useState('');
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);
  const [selectedResidentLabel, setSelectedResidentLabel] = useState('');
  const residentResults = useResidentSearch(residentQuery);
  const residentIdToUse = residentId ?? selectedResidentId;

  // Send-to-sign flow state
  const [sendStep, setSendStep] = useState<SendStep>('idle');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Form state
  const [firstName,  setFirstName]  = useState('');
  const [lastName,   setLastName]   = useState('');
  const [address,    setAddress]    = useState('');
  const [phone,      setPhone]      = useState('');
  const [idType,     setIdType]     = useState('Temporary Driver License – State of Tennessee');
  const [dlNumber,   setDlNumber]   = useState('');
  const [dob,        setDob]        = useState('');
  const [issDate,    setIssDate]    = useState('');
  const [expDate,    setExpDate]    = useState('');

  const [startDate,       setStartDate]       = useState('');
  const [durationMonths,  setDurationMonths]  = useState(3);
  const [endDate,         setEndDate]         = useState('');
  const [isRenewal,       setIsRenewal]       = useState(false);

  const [rent,    setRent]    = useState(String(monthlyRent));
  const [deposit, setDeposit] = useState(String(depositAmount));
  const [depositType, setDepositType] = useState<DepositType>('2_cuotas');
  const [cuota1, setCuota1] = useState('');
  const [cuota2, setCuota2] = useState('');
  const [cuota3, setCuota3] = useState('');

  const [contractDay,   setContractDay]   = useState(String(today.getDate()));
  const [contractMonth, setContractMonth] = useState(String(today.getMonth() + 1));
  const [contractYear,  setContractYear]  = useState(String(today.getFullYear()));

  const [licensorName,    setLicensorName]    = useState('Leonela Martínez');
  const [licensorAddress, setLicensorAddress] = useState(propertyAddress);

  const [inventory, setInventory] = useState<ContractInventory>(DEFAULT_INVENTORY);

  const [showConfig, setShowConfig] = useState(false);
  const [ready, setReady] = useState(false);

  // Auto-update end date
  const handleStartDate = (v: string) => {
    setStartDate(v);
    if (v) setEndDate(calcEndDate(v, durationMonths));
  };
  const handleDuration = (m: number) => {
    setDurationMonths(m);
    if (startDate) setEndDate(calcEndDate(startDate, m));
  };

  // Auto-split deposit into installments
  const handleDepositType = (t: DepositType) => {
    setDepositType(t);
    const total = parseFloat(deposit) || depositAmount;
    if (t === '2_cuotas') {
      setCuota1(String(Math.round(total / 2)));
      setCuota2(String(total - Math.round(total / 2)));
      setCuota3('');
    } else if (t === '3_cuotas') {
      const third = Math.round(total / 3);
      setCuota1(String(third));
      setCuota2(String(third));
      setCuota3(String(total - third * 2));
    } else {
      setCuota1('');
      setCuota2('');
      setCuota3('');
    }
  };

  const toggleInv = useCallback((key: keyof ContractInventory, val: boolean | number | string) => {
    setInventory(prev => ({ ...prev, [key]: val }));
  }, []);

  // Validate required fields
  const canGenerate = firstName.trim() && lastName.trim() && startDate && endDate;

  const handleCreateAndSend = async () => {
    if (!canGenerate || !residentIdToUse) return;
    setSending(true);
    setSendError(null);
    try {
      setSendStep('creating');
      const contract = await contractsApi.create({
        resident_id: residentIdToUse,
        property_id: propertyId,
        room_id: roomId,
        start_date: startDate,
        end_date: endDate,
        monthly_rent: parseFloat(rent) || monthlyRent,
        deposit_amount: parseFloat(deposit) || depositAmount,
      });

      setSendStep('generating');
      const pdfMod = await import('@react-pdf/renderer');
      const blob = await pdfMod.pdf(<ContractPDF data={buildData()} />).toBlob();
      const filename = `Contrato_Hab_${roomLetter}_${(lastName || firstName).replace(/\s+/g, '_')}.pdf`;
      const pdfFile = new File([blob], filename, { type: 'application/pdf' });

      setSendStep('uploading');
      await filesApi.uploadMultipart('CONTRACT', contract.id, pdfFile);

      setSendStep('sending');
      await contractsApi.send(contract.id);

      setSendStep('done');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Error inesperado. Intenta de nuevo.');
      setSendStep('idle');
    } finally {
      setSending(false);
    }
  };

  // Build ContractData
  const buildData = (): ContractData => {
    const totalDeposit = parseFloat(deposit) || depositAmount;
    const installments =
      depositType === '1_cuota' ? [totalDeposit] :
      depositType === '2_cuotas' ? [parseFloat(cuota1) || Math.round(totalDeposit / 2), parseFloat(cuota2) || totalDeposit - Math.round(totalDeposit / 2)] :
      [parseFloat(cuota1) || Math.round(totalDeposit / 3), parseFloat(cuota2) || Math.round(totalDeposit / 3), parseFloat(cuota3) || totalDeposit - Math.round(totalDeposit / 3) * 2];

    return {
      contractDay, contractMonth, contractYear,
      propertyAddress: propertyAddress || licensorAddress,
      propertyCity: propertyCity || 'Smyrna',
      propertyState: propertyState || 'Tennessee',
      licensorName,
      licensorAddress: licensorAddress || propertyAddress,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ocupanteAddress: address,
      ocupantePhone: phone,
      idType,
      dlNumber,
      dob,
      issDate,
      expDate,
      roomLetter,
      startDate,
      endDate,
      durationMonths,
      monthlyRent: parseFloat(rent) || monthlyRent,
      depositTotal: totalDeposit,
      depositType,
      depositInstallments: installments,
      isRenewal,
      inventory,
    };
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        width: '100%', maxWidth: 640,
        maxHeight: '92vh',
        background: '#fff',
        borderRadius: 20,
        boxShadow: '0 24px 60px rgba(0,0,0,.18)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid rgba(0,0,0,.08)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: `rgba(0,113,227,.1)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileText size={18} color={T} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: N }}>Generar Contrato PDF</p>
            <p style={{ fontSize: 13, color: GR }}>Habitación {roomLetter} · {roomName}</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 999, border: 'none', background: 'rgba(0,0,0,.06)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={15} color={N} />
          </button>
        </div>

        {/* ── Body (scrollable) ─────────────────────────────────────────────── */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '0 24px 24px' }}>

          {/* Renovación toggle */}
          <div style={{ marginTop: 16, padding: '12px 14px', borderRadius: 12, background: isRenewal ? 'rgba(61,170,110,.08)' : BG, border: `1.5px solid ${isRenewal ? G : 'rgba(0,0,0,.08)'}`, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              onClick={() => setIsRenewal(r => !r)}
              style={{
                width: 42, height: 24, borderRadius: 999,
                background: isRenewal ? G : 'rgba(0,0,0,.15)',
                position: 'relative', cursor: 'pointer', flexShrink: 0, transition: 'background .2s',
              }}
            >
              <div style={{
                position: 'absolute', top: 2, left: isRenewal ? 20 : 2, width: 20, height: 20,
                borderRadius: '50%', background: '#fff',
                boxShadow: '0 1px 4px rgba(0,0,0,.2)', transition: 'left .2s',
              }} />
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: N }}>
                {isRenewal ? 'Renovación — depósito ya pagado' : 'Primer contrato'}
              </p>
              <p style={{ fontSize: 11, color: GR }}>
                {isRenewal ? 'El contrato indicará que el depósito se mantiene del período anterior.' : 'El contrato incluirá la sección de pago del depósito.'}
              </p>
            </div>
          </div>

          {/* ── Residente (necesario para firma digital) ──────────────────── */}
          <SectionHead icon="🔗" title="Residente vinculado" />

          {residentId ? (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(61,170,110,.08)', border: '1px solid rgba(61,170,110,.2)', display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(61,170,110,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Users size={15} color={G} />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: N, margin: 0 }}>{residentName}</p>
                <p style={{ fontSize: 11, color: GR, margin: 0 }}>Residente activo · vinculado desde el contrato</p>
              </div>
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              <Input
                value={residentQuery}
                onChange={v => { setResidentQuery(v); setSelectedResidentId(null); setSelectedResidentLabel(''); }}
                placeholder="Buscar residente por nombre…"
              />
              {selectedResidentId && (
                <div style={{ marginTop: 6, padding: '8px 12px', borderRadius: 10, background: 'rgba(61,170,110,.08)', border: '1px solid rgba(61,170,110,.2)', fontSize: 13, color: N, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle size={14} color={G} />
                  {selectedResidentLabel}
                </div>
              )}
              {!selectedResidentId && residentQuery.length > 0 && residentResults.data && (
                <div style={{ position: 'absolute', left: 0, right: 0, marginTop: 4, borderRadius: 10, border: '1px solid rgba(0,0,0,.1)', background: '#fff', boxShadow: '0 4px 16px rgba(0,0,0,.08)', overflow: 'hidden', zIndex: 10 }}>
                  {(residentResults.data ?? []).length === 0 ? (
                    <p style={{ padding: '10px 14px', fontSize: 13, color: GR, margin: 0 }}>Sin resultados</p>
                  ) : (
                    (residentResults.data ?? []).slice(0, 5).map(r => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedResidentId(r.id);
                          const label = [r.first_name, r.last_name].filter(Boolean).join(' ');
                          setSelectedResidentLabel(label);
                          if (r.first_name) setFirstName(r.first_name);
                          if (r.last_name) setLastName(r.last_name);
                          setResidentQuery('');
                        }}
                        style={{ display: 'flex', flexDirection: 'column', width: '100%', textAlign: 'left', padding: '10px 14px', borderBottom: '1px solid rgba(0,0,0,.06)', background: 'none', border: 'none', cursor: 'pointer' }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 600, color: N }}>{r.first_name} {r.last_name}</span>
                        <span style={{ fontSize: 11, color: GR }}>{r.status}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
              {!residentIdToUse && (
                <p style={{ fontSize: 11, color: GR, marginTop: 5 }}>
                  Selecciona el residente para poder crear el contrato en el sistema y enviarlo para firma.
                </p>
              )}
            </div>
          )}

          {/* ── Datos del Ocupante ─────────────────────────────────────────── */}
          <SectionHead icon="👤" title="Datos del Ocupante" />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Nombre *">
              <Input value={firstName} onChange={setFirstName} placeholder="Juan" />
            </Field>
            <Field label="Apellido *">
              <Input value={lastName} onChange={setLastName} placeholder="Pérez" />
            </Field>
            <Field label="Dirección">
              <Input value={address} onChange={setAddress} placeholder="123 Main St, Smyrna, TN" />
            </Field>
            <Field label="Teléfono">
              <Input value={phone} onChange={setPhone} placeholder="+1 (615) 000-0000" />
            </Field>
          </div>

          {/* ID Info */}
          <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <Field label="Tipo de ID">
              <Input value={idType} onChange={setIdType} placeholder="Driver License" />
            </Field>
            <Field label="Número DL / ID">
              <Input value={dlNumber} onChange={setDlNumber} placeholder="156041181" />
            </Field>
          </div>
          <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Field label="Fecha Nac. (DOB)">
              <Input value={dob} onChange={setDob} placeholder="09 / 15 / 1969" />
            </Field>
            <Field label="Fecha emisión (ISS)">
              <Input value={issDate} onChange={setIssDate} placeholder="09 / 06 / 2024" />
            </Field>
            <Field label="Vence (EXP)">
              <Input value={expDate} onChange={setExpDate} placeholder="07 / 27 / 2026" />
            </Field>
          </div>

          {/* ── Duración ──────────────────────────────────────────────────── */}
          <SectionHead icon="📅" title="Duración del Contrato" />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <Field label="Fecha de inicio *">
              <Input type="date" value={startDate} onChange={handleStartDate} />
            </Field>
            <Field label="Fecha de fin (auto)">
              <Input type="date" value={endDate} onChange={setEndDate} />
            </Field>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[1, 3, 6, 9, 12].map(m => (
              <Pill key={m} active={durationMonths === m} onClick={() => handleDuration(m)}>
                {m} {m === 1 ? 'mes' : 'meses'}
              </Pill>
            ))}
          </div>

          {/* ── Financiero ───────────────────────────────────────────────── */}
          <SectionHead icon="💰" title="Renta y Depósito" />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <Field label="Renta mensual (USD)">
              <Input value={rent} onChange={setRent} placeholder="760.00" />
            </Field>
            <Field label="Depósito total (USD)">
              <Input value={deposit} onChange={v => { setDeposit(v); handleDepositType(depositType); }} placeholder="760.00" />
            </Field>
          </div>

          {!isRenewal && (
            <>
              <Field label="Pago del depósito">
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <Pill active={depositType === '1_cuota'}   onClick={() => handleDepositType('1_cuota')}>1 cuota (completo)</Pill>
                  <Pill active={depositType === '2_cuotas'}  onClick={() => handleDepositType('2_cuotas')}>2 cuotas</Pill>
                  <Pill active={depositType === '3_cuotas'}  onClick={() => handleDepositType('3_cuotas')}>3 cuotas</Pill>
                </div>
              </Field>

              {depositType === '2_cuotas' && (
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '10px 12px', background: BG, borderRadius: 10 }}>
                  <Field label="Cuota 1 (al reservar)">
                    <Input value={cuota1} onChange={setCuota1} placeholder="380.00" />
                  </Field>
                  <Field label="Cuota 2 (mudanza)">
                    <Input value={cuota2} onChange={setCuota2} placeholder="380.00" />
                  </Field>
                </div>
              )}

              {depositType === '3_cuotas' && (
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, padding: '10px 12px', background: BG, borderRadius: 10 }}>
                  <Field label="Cuota 1 (al reservar)">
                    <Input value={cuota1} onChange={setCuota1} placeholder="253.33" />
                  </Field>
                  <Field label="Cuota 2 (mes 2)">
                    <Input value={cuota2} onChange={setCuota2} placeholder="253.33" />
                  </Field>
                  <Field label="Cuota 3 (mes 3)">
                    <Input value={cuota3} onChange={setCuota3} placeholder="253.34" />
                  </Field>
                </div>
              )}

              {depositType === '1_cuota' && (
                <p style={{ fontSize: 11, color: GR, marginTop: 6 }}>
                  Depósito completo de <strong>USD ${parseFloat(deposit) || depositAmount}</strong> pagado al momento de la mudanza.
                </p>
              )}
            </>
          )}

          {/* ── Inventario ───────────────────────────────────────────────── */}
          <SectionHead icon="📦" title={`Inventario — Habitación ${roomLetter}`} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 24px' }}>
            <CheckRow checked={inventory.puertaBuenEstado}    onChange={v => toggleInv('puertaBuenEstado', v)}    label="Puerta en buen estado" />
            <CheckRow checked={inventory.ventanaBuenEstado}   onChange={v => toggleInv('ventanaBuenEstado', v)}   label="Ventana en buen estado" />
            <CheckRow checked={inventory.camaQueen}           onChange={v => toggleInv('camaQueen', v)}           label="Cama tamaño queen" />
            <CheckRow checked={inventory.colchonQueen}        onChange={v => toggleInv('colchonQueen', v)}        label="Colchón tamaño queen" />
            <CheckRow checked={inventory.juegoSabanas}        onChange={v => toggleInv('juegoSabanas', v)}        label="Juego de sábanas" />
            <CheckRow checked={inventory.mesaNoche}           onChange={v => toggleInv('mesaNoche', v)}           label="Mesas de noche" />
            <CheckRow checked={inventory.televisor}           onChange={v => toggleInv('televisor', v)}           label="Televisor" />
            {inventory.televisor && (
              <input
                value={inventory.televisorMarca ?? ''}
                onChange={e => toggleInv('televisorMarca', e.target.value)}
                placeholder="Marca / modelo (ej: Samsung 32&quot;)"
                style={{ gridColumn: '1 / -1', height: 32, border: '1px solid rgba(0,0,0,.14)', borderRadius: 8, padding: '0 10px', fontSize: 11, color: N, marginBottom: 4 }}
              />
            )}
            <CheckRow checked={inventory.ventiladorTecho}     onChange={v => toggleInv('ventiladorTecho', v)}     label="Ventilador de techo" />
            {inventory.ventiladorTecho && (
              <input
                value={inventory.ventiladorMarca ?? ''}
                onChange={e => toggleInv('ventiladorMarca', e.target.value)}
                placeholder="Marca / modelo (ej: Hunter 52&quot;)"
                style={{ gridColumn: '1 / -1', height: 32, border: '1px solid rgba(0,0,0,.14)', borderRadius: 8, padding: '0 10px', fontSize: 11, color: N, marginBottom: 4 }}
              />
            )}
            <CheckRow checked={inventory.lamparas}            onChange={v => toggleInv('lamparas', v)}            label="Lámparas" />
            <CheckRow checked={inventory.closet}              onChange={v => toggleInv('closet', v)}              label="Closet" />
            <CheckRow checked={inventory.cerraduraFuncional}  onChange={v => toggleInv('cerraduraFuncional', v)}  label="Cerradura funcional" />
            <CheckRow checked={inventory.refrigeradorPersonal} onChange={v => toggleInv('refrigeradorPersonal', v)} label={`Nevera ${roomLetter} (refrigerador personal)`} />
            {inventory.refrigeradorPersonal && (
              <input
                value={inventory.refrigeradorMarca ?? ''}
                onChange={e => toggleInv('refrigeradorMarca', e.target.value)}
                placeholder="Marca / modelo (ej: Whirlpool mini)"
                style={{ gridColumn: '1 / -1', height: 32, border: '1px solid rgba(0,0,0,.14)', borderRadius: 8, padding: '0 10px', fontSize: 11, color: N, marginBottom: 4 }}
              />
            )}
            <CheckRow checked={inventory.pisoBuenEstado}      onChange={v => toggleInv('pisoBuenEstado', v)}      label="Piso en buen estado" />
            <CheckRow checked={inventory.paredesSinDanos}     onChange={v => toggleInv('paredesSinDanos', v)}     label="Paredes sin daños" />
            <CheckRow checked={inventory.limpiezaAdecuada}    onChange={v => toggleInv('limpiezaAdecuada', v)}    label="Limpieza general adecuada" />
          </div>

          {/* Almohadas */}
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, color: N, fontWeight: 600 }}>Almohadas:</span>
            {[0, 1, 2, 3, 4].map(n => (
              <Pill key={n} active={inventory.almohadas === n} onClick={() => toggleInv('almohadas', n)}>{n}</Pill>
            ))}
          </div>

          {/* ── Inventario Cocina ─────────────────────────────────────────── */}
          <SectionHead icon="🍽️" title="Utensilios Cocina Asignados" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 24px' }}>
            <CheckRow checked={inventory.platosLlanos}  onChange={v => toggleInv('platosLlanos', v)}  label="2 platos llanos" />
            <CheckRow checked={inventory.tenedores}     onChange={v => toggleInv('tenedores', v)}     label="2 tenedores" />
            <CheckRow checked={inventory.platosHondos}  onChange={v => toggleInv('platosHondos', v)}  label="2 platos hondos" />
            <CheckRow checked={inventory.cuchillos}     onChange={v => toggleInv('cuchillos', v)}     label="2 cuchillos" />
            <CheckRow checked={inventory.vasos}         onChange={v => toggleInv('vasos', v)}         label="2 vasos" />
            <CheckRow checked={inventory.cucharas}      onChange={v => toggleInv('cucharas', v)}      label="2 cucharas" />
            <CheckRow checked={inventory.tazas}         onChange={v => toggleInv('tazas', v)}         label="2 tazas" />
            <CheckRow checked={inventory.cucharillas}   onChange={v => toggleInv('cucharillas', v)}   label="2 cucharillas" />
          </div>

          {/* ── Config avanzada (licensor, fecha) ────────────────────────── */}
          <button
            type="button"
            onClick={() => setShowConfig(c => !c)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 20, fontSize: 13, color: GR, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            {showConfig ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Configuración avanzada (Licensor, fecha del contrato)
          </button>

          {showConfig && (
            <div style={{ marginTop: 10, padding: '12px 14px', background: BG, borderRadius: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <Field label="Nombre del Licensor">
                  <Input value={licensorName} onChange={setLicensorName} placeholder="Leonela Martínez" />
                </Field>
                <Field label="Dirección del Licensor">
                  <Input value={licensorAddress} onChange={setLicensorAddress} />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <Field label="Día del contrato">
                  <Input value={contractDay} onChange={setContractDay} placeholder="15" />
                </Field>
                <Field label="Mes (número)">
                  <Input value={contractMonth} onChange={setContractMonth} placeholder="7" />
                </Field>
                <Field label="Año">
                  <Input value={contractYear} onChange={setContractYear} placeholder="2026" />
                </Field>
              </div>
            </div>
          )}

          {/* Validation hint */}
          {!canGenerate && (
            <p style={{ fontSize: 11, color: ERR, marginTop: 16 }}>
              * Completa Nombre, Apellido y fechas de inicio/fin para generar el PDF.
            </p>
          )}
        </div>

        {/* ── Footer / Actions ─────────────────────────────────────────────── */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid rgba(0,0,0,.08)', background: '#fff' }}>
          {!ready ? (
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={onClose}
                style={{ flex: 1, height: 44, borderRadius: 12, border: '1.5px solid rgba(0,0,0,.14)', background: '#fff', fontSize: 15, fontWeight: 600, color: N, cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={() => { if (canGenerate) setReady(true); }}
                disabled={!canGenerate}
                style={{
                  flex: 2, height: 44, borderRadius: 12, border: 'none',
                  background: canGenerate ? T : 'rgba(0,113,227,.35)',
                  color: '#fff', fontSize: 15, fontWeight: 600,
                  cursor: canGenerate ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                <FileText size={16} />
                Preparar PDF
              </button>
            </div>
          ) : sendStep === 'done' ? (
            <div>
              <div style={{ borderRadius: 12, padding: '12px 16px', background: 'rgba(61,170,110,.08)', border: '1px solid rgba(61,170,110,.2)', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <CheckCircle size={18} color={G} />
                <div>
                  <p style={{ fontSize: 15, fontWeight: 700, color: '#1A7A35', margin: 0 }}>Contrato creado y enviado para firma digital</p>
                  <p style={{ fontSize: 13, color: G, margin: 0 }}>El residente recibirá un email con el enlace para firmar.</p>
                </div>
              </div>
              <button onClick={onClose} style={{ width: '100%', height: 44, borderRadius: 12, border: '1.5px solid rgba(0,0,0,.14)', background: '#fff', fontSize: 15, fontWeight: 600, color: N, cursor: 'pointer' }}>
                Cerrar
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Row 1: re-edit + download */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={onClose}
                  style={{ height: 44, borderRadius: 12, border: '1.5px solid rgba(0,0,0,.14)', background: '#fff', fontSize: 13, fontWeight: 600, color: N, cursor: 'pointer', padding: '0 14px' }}
                >
                  Cancelar
                </button>
                <button
                  onClick={() => setReady(false)}
                  style={{ height: 44, width: 44, borderRadius: 12, border: '1.5px solid rgba(0,0,0,.14)', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                  title="Volver a editar"
                >
                  <RefreshCw size={15} color={GR} />
                </button>
                <PDFDownloadLink
                  document={<ContractPDF data={buildData()} />}
                  fileName={`Contrato_Hab_${roomLetter}_${lastName}_${firstName}.pdf`.replace(/\s+/g, '_')}
                  style={{ flex: 1, textDecoration: 'none' }}
                >
                  {({ loading }) => (
                    <div style={{
                      height: 44, borderRadius: 12, background: BG, color: N, border: '1.5px solid rgba(0,0,0,.14)',
                      fontSize: 13, fontWeight: 600,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      cursor: loading ? 'wait' : 'pointer', width: '100%',
                    }}>
                      {loading ? (
                        <><RefreshCw size={14} style={{ animation: 'spin .8s linear infinite' }} /> Generando…</>
                      ) : (
                        <><Download size={14} /> Descargar PDF</>
                      )}
                    </div>
                  )}
                </PDFDownloadLink>
              </div>

              {/* Row 2: Create + Send (full width, green) */}
              {sendError && (
                <p style={{ fontSize: 13, color: ERR, margin: '0 0 2px' }}>{sendError}</p>
              )}
              <button
                onClick={handleCreateAndSend}
                disabled={sending || !residentIdToUse || !canGenerate}
                style={{
                  height: 48, borderRadius: 12, border: 'none',
                  background: (!residentIdToUse || !canGenerate) ? 'rgba(61,170,110,.3)' : sending ? 'rgba(61,170,110,.7)' : G,
                  color: '#fff', fontSize: 15, fontWeight: 600,
                  cursor: (sending || !residentIdToUse || !canGenerate) ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%',
                }}
              >
                {sending ? (
                  <><RefreshCw size={15} style={{ animation: 'spin .8s linear infinite' }} /> {STEP_LABELS[sendStep]}</>
                ) : !residentIdToUse ? (
                  '⚠ Selecciona un residente para enviar'
                ) : (
                  <><Send size={15} /> Crear contrato + Enviar para firma digital</>
                )}
              </button>
            </div>
          )}
        </div>

        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    </div>
  );
}
