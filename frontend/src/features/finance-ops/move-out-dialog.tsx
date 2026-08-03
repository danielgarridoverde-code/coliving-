'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatMoney } from '@/lib/utils';
import { DownloadReceiptButton } from '@/components/receipts/download-receipt-button';
import { useMoveOutPreview, useMoveOut } from './hooks';

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Salida de residente: fecha ajustable → prorrateo con días reales →
 * el cobro va al depósito o lo paga el residente → deducciones extra →
 * liquidación del depósito con desglose en vivo → confirmar.
 */
export function MoveOutDialog({
  contractId, residentName, trigger,
}: {
  contractId: string;
  residentName: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [exitDate, setExitDate] = useState(todayISO());
  const [chargeSource, setChargeSource] = useState<'DEPOSIT' | 'RESIDENT' | 'NONE'>('DEPOSIT');
  const [extras, setExtras] = useState<{ description: string; amount: string }[]>([]);
  const [done, setDone] = useState(false);

  const preview = useMoveOutPreview(contractId, exitDate, open);
  const moveOut = useMoveOut();
  const p = preview.data;

  const extraTotal = extras.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const prorated = p?.prorated_rent ?? 0;
  const deposit = p?.deposit_amount ?? 0;
  const depositDeductions = (chargeSource === 'DEPOSIT' ? prorated : 0) + extraTotal;
  const refund = Math.max(0, deposit - depositDeductions);

  const submit = () => {
    moveOut.mutate(
      {
        contractId,
        exit_date: exitDate,
        charge_source: chargeSource,
        extra_deductions: extras.filter(e => e.description.trim() && Number(e.amount) > 0).map(e => ({ description: e.description.trim(), amount: Number(e.amount) })),
      },
      { onSuccess: () => setDone(true) },
    );
  };

  const gray = '#5F7488';
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setDone(false); setExtras([]); setChargeSource('DEPOSIT'); setExitDate(todayISO()); } }}>
      <div onClick={() => setOpen(true)} style={{ display: 'contents' }}>{trigger}</div>
      <DialogContent>
        <DialogHeader><DialogTitle>Registrar salida · {residentName}</DialogTitle></DialogHeader>

        {done ? (
          <div style={{ padding: '8px 2px' }}>
            <div style={{ background: '#E8F8EC', borderRadius: 12, padding: '14px 16px' }}>
              <p style={{ fontSize: 15, fontWeight: 700, color: '#1A7A35', margin: 0 }}>Salida registrada ✓</p>
              <p style={{ fontSize: 13, color: '#3DAA6E', margin: '4px 0 0' }}>
                Contrato finalizado, habitación liberada. {chargeSource === 'DEPOSIT' ? `Se descontó del depósito.` : chargeSource === 'RESIDENT' ? 'Se generó el cobro al residente.' : ''} A devolver del depósito: <strong>{formatMoney(refund)}</strong>.
              </p>
            </div>
            {p?.deposit_id && (
              <div style={{ marginTop: 12 }}>
                <DownloadReceiptButton endpoint={`/deposits/${p.deposit_id}/receipt-data`} label="Descargar recibo de liquidación (PDF)" />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Fecha de salida */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: gray, display: 'block', marginBottom: 6 }}>Fecha de salida</label>
              <input type="date" value={exitDate} onChange={e => setExitDate(e.target.value)}
                style={{ width: '100%', height: 44, borderRadius: 12, border: '1px solid rgba(0,0,0,.12)', padding: '0 12px', fontSize: 15 }} />
            </div>

            {/* Prorrateo (auto, días reales) */}
            <div style={{ background: '#F5F5F7', borderRadius: 12, padding: '12px 14px' }}>
              {preview.isLoading ? (
                <p style={{ fontSize: 13, color: gray, margin: 0 }}>Calculando…</p>
              ) : p ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: gray }}>
                    <span>Renta {formatMoney(p.monthly_rent)} · {p.days_occupied} de {p.days_in_month} días</span>
                    <strong style={{ color: '#1D1D1F' }}>{formatMoney(prorated)}</strong>
                  </div>
                  <p style={{ fontSize: 11, color: '#8FA0B0', margin: '4px 0 0' }}>Prorrateo con días reales del mes.</p>
                </>
              ) : <p style={{ fontSize: 13, color: '#FF3B30', margin: 0 }}>No se pudo calcular.</p>}
            </div>

            {/* ¿Cómo se cubre el prorrateo? */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: gray, display: 'block', marginBottom: 6 }}>El cobro prorrateado…</label>
              <div style={{ display: 'flex', gap: 6, background: 'rgba(0,0,0,.05)', borderRadius: 12, padding: 4 }}>
                {([['DEPOSIT', 'Al depósito'], ['RESIDENT', 'Lo paga'], ['NONE', 'No cobrar']] as const).map(([v, l]) => (
                  <button key={v} onClick={() => setChargeSource(v)}
                    style={{ flex: 1, height: 36, borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: chargeSource === v ? 700 : 500,
                      background: chargeSource === v ? '#fff' : 'transparent', color: chargeSource === v ? '#0071E3' : gray, boxShadow: chargeSource === v ? '0 1px 4px rgba(0,0,0,.1)' : 'none' }}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {/* Deducciones extra */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: gray }}>Deducciones extra (daños, limpieza…)</label>
                <button onClick={() => setExtras(x => [...x, { description: '', amount: '' }])} style={{ fontSize: 12, fontWeight: 700, color: '#0071E3', background: 'none', border: 'none', cursor: 'pointer' }}>+ Agregar</button>
              </div>
              {extras.map((e, i) => (
                <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input placeholder="Concepto" value={e.description} onChange={ev => setExtras(x => x.map((y, j) => j === i ? { ...y, description: ev.target.value } : y))}
                    style={{ flex: 1, height: 40, borderRadius: 10, border: '1px solid rgba(0,0,0,.12)', padding: '0 10px', fontSize: 14 }} />
                  <input placeholder="$" type="number" value={e.amount} onChange={ev => setExtras(x => x.map((y, j) => j === i ? { ...y, amount: ev.target.value } : y))}
                    style={{ width: 90, height: 40, borderRadius: 10, border: '1px solid rgba(0,0,0,.12)', padding: '0 10px', fontSize: 14 }} />
                  <button onClick={() => setExtras(x => x.filter((_, j) => j !== i))} style={{ width: 40, borderRadius: 10, border: '1px solid rgba(0,0,0,.12)', background: 'transparent', color: '#FF3B30', cursor: 'pointer' }}>✕</button>
                </div>
              ))}
            </div>

            {/* Liquidación del depósito — desglose en vivo */}
            <div style={{ background: '#EBF3FF', borderRadius: 14, padding: '14px 16px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#0071E3', letterSpacing: '.06em', textTransform: 'uppercase', margin: '0 0 8px' }}>Liquidación del depósito</p>
              <Row label="Depósito" value={formatMoney(deposit)} />
              {chargeSource === 'DEPOSIT' && prorated > 0 && <Row label={`− Renta prorrateada (${p?.days_occupied ?? 0} días)`} value={`− ${formatMoney(prorated)}`} red />}
              {extraTotal > 0 && <Row label="− Deducciones extra" value={`− ${formatMoney(extraTotal)}`} red />}
              <div style={{ borderTop: '1px solid rgba(0,113,227,.2)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 14, color: '#1D1D1F' }}>A devolver al residente</strong>
                <strong style={{ fontSize: 16, color: '#0071E3' }}>{formatMoney(refund)}</strong>
              </div>
              {chargeSource === 'RESIDENT' && prorated > 0 && (
                <p style={{ fontSize: 12, color: gray, margin: '8px 0 0' }}>Además, el residente pagará aparte {formatMoney(prorated)} (se genera obligación de pago).</p>
              )}
            </div>

            {moveOut.isError && <p style={{ fontSize: 13, color: '#FF3B30' }}>No se pudo registrar la salida. Intenta de nuevo.</p>}
          </div>
        )}

        <DialogFooter>
          {done ? (
            <button onClick={() => setOpen(false)} style={{ height: 44, padding: '0 20px', borderRadius: 12, background: '#0071E3', color: '#fff', border: 'none', fontWeight: 600, cursor: 'pointer' }}>Listo</button>
          ) : (
            <button onClick={submit} disabled={!p || moveOut.isPending}
              style={{ height: 44, padding: '0 20px', borderRadius: 12, background: (!p || moveOut.isPending) ? '#8FA0B0' : '#0071E3', color: '#fff', border: 'none', fontWeight: 600, cursor: (!p || moveOut.isPending) ? 'not-allowed' : 'pointer' }}>
              {moveOut.isPending ? 'Registrando…' : 'Confirmar salida'}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, red }: { label: string; value: string; red?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '2px 0' }}>
      <span style={{ color: '#5F7488' }}>{label}</span>
      <span style={{ color: red ? '#FF3B30' : '#1D1D1F', fontWeight: 500 }}>{value}</span>
    </div>
  );
}
