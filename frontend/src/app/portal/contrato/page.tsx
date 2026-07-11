'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Building2, Home, Calendar, DollarSign, CheckCircle, Clock, PenLine, ExternalLink } from 'lucide-react';
import { formatMoney, formatDate } from '@/lib/utils';
import { useOwnProfile } from '@/features/residents/hooks';
import { useSignContract, useRespondToRenewal } from '@/features/contracts/hooks';
import { useFiles } from '@/features/files/hooks';
import { filesApi } from '@/features/files/api';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { useI18n } from '@/lib/i18n';
import type { Contract, RenewalProcess } from '@/types/domain';

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string; label: string }> = {
  DRAFT:   { bg: '#F2F2F7', text: '#5F7488', border: 'rgba(0,0,0,0.08)', label: 'Borrador' },
  SENT:    { bg: '#EBF3FF', text: '#0071E3', border: 'rgba(0,122,255,0.2)', label: 'Pendiente de firma' },
  SIGNED:  { bg: '#E8F8EC', text: '#1A7A35', border: 'rgba(52,199,89,0.2)', label: 'Firmado' },
  ACTIVE:  { bg: '#E8F8EC', text: '#1A7A35', border: 'rgba(52,199,89,0.2)', label: 'Vigente' },
  FINISHED:{ bg: '#F2F2F7', text: '#5F7488', border: 'rgba(0,0,0,0.08)', label: 'Finalizado' },
};

function InfoRow({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-b-0">
      <div className="flex items-center gap-2.5 text-[13px]" style={{ color: '#5F7488' }}>
        {icon}
        {label}
      </div>
      <span className="text-[15px] font-medium" style={{ color: '#1D1D1F' }}>{value}</span>
    </div>
  );
}

function ContractFilesView({ contractId }: { contractId: string }) {
  const { data: files } = useFiles('CONTRACT', contractId);
  const pdfs = (files ?? []).filter(
    f => f.file_name?.toLowerCase().endsWith('.pdf') || f.file_type === 'application/pdf',
  );
  if (!pdfs.length) return null;

  return (
    <div className="mx-5 mt-3">
      <p style={{ fontSize: '11px', fontWeight: 700, color: '#5F7488', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: '6px' }}>
        Documento del contrato
      </p>
      <div className="rounded-[14px] border overflow-hidden bg-white" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
        {pdfs.map((f, idx) => (
          <a
            key={f.id}
            href={filesApi.fileUrl(f.file_url)}
            target="_blank"
            rel="noopener noreferrer"
            className={idx > 0 ? 'border-t' : ''}
            style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
              textDecoration: 'none', borderColor: 'rgba(0,0,0,0.06)',
            }}
          >
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <FileText style={{ width: 18, height: 18, color: '#0071E3' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '14px', fontWeight: 600, color: '#1D1D1F', margin: 0 }}>Ver contrato en PDF</p>
              <p style={{ fontSize: '12px', color: '#5F7488', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.file_name ?? 'contrato.pdf'}
              </p>
            </div>
            <ExternalLink style={{ width: 16, height: 16, color: '#5F7488', flexShrink: 0 }} />
          </a>
        ))}
      </div>
    </div>
  );
}

function SignBanner({ contract, signerName, onSigned }: { contract: Contract; signerName: string; onSigned: () => void }) {
  const sign = useSignContract(contract.id);
  const [done, setDone] = useState(false);
  const [consented, setConsented] = useState(false);
  const { t } = useI18n();

  if (done) return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mx-5 mt-4 rounded-[16px] p-4"
      style={{ background: '#E8F8EC', border: '1px solid rgba(52,199,89,0.25)' }}
    >
      <div className="flex items-center gap-3 mb-3">
        <CheckCircle className="h-5 w-5 shrink-0" style={{ color: '#34C759' }} />
        <p className="text-[15px] font-semibold" style={{ color: '#1A7A35' }}>Contrato firmado digitalmente</p>
      </div>
      <p style={{ fontSize: '12px', color: '#3DAA6E', lineHeight: 1.5 }}>
        Recibirás un correo de confirmación con el registro de tu firma. Válido bajo el ESIGN Act (15 U.S.C. §7001).
      </p>
    </motion.div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="mx-5 mt-4 rounded-[16px] p-4"
      style={{ background: '#EBF3FF', border: '1px solid rgba(0,122,255,0.2)' }}
    >
      <div className="flex items-start gap-3 mb-3">
        <PenLine className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#0071E3' }} />
        <div>
          <p className="font-semibold" style={{ fontSize: '15px', color: '#1D1D1F' }}>{t('portal.dashboard.signContractTitle')}</p>
          <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>{t('portal.dashboard.signContractReady')}</p>
        </div>
      </div>

      {/* Resumen de términos */}
      <div className="mb-3 rounded-[12px] px-4 py-3" style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,122,255,0.12)' }}>
        <p style={{ fontSize: '11px', fontWeight: 700, color: '#0071E3', letterSpacing: '.06em', textTransform: 'uppercase', margin: '0 0 8px' }}>
          Confirma los términos que estás aceptando
        </p>
        <div style={{ fontSize: '13px', color: '#1D1D1F', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {contract.monthly_rent && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#5F7488' }}>Renta mensual</span>
              <span style={{ fontWeight: 700 }}>${Number(contract.monthly_rent).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          {contract.start_date && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#5F7488' }}>Inicio</span>
              <span style={{ fontWeight: 600 }}>{new Date(contract.start_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          )}
          {contract.end_date && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#5F7488' }}>Vencimiento</span>
              <span style={{ fontWeight: 600 }}>{new Date(contract.end_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          )}
        </div>
      </div>

      {/* Consentimiento explícito — requerido por ESIGN Act */}
      <label className="flex items-start gap-3 mb-3 cursor-pointer">
        <input
          type="checkbox"
          checked={consented}
          onChange={e => setConsented(e.target.checked)}
          style={{ marginTop: '2px', accentColor: '#0071E3', width: '16px', height: '16px', flexShrink: 0 }}
        />
        <span style={{ fontSize: '12px', color: '#5F7488', lineHeight: 1.5 }}>
          Acepto firmar este contrato <strong>electrónicamente</strong> y confirmo que he leído y acepto los términos indicados. Esta firma tiene plena validez legal bajo el <em>Electronic Signatures in Global and National Commerce Act</em> (ESIGN Act, 15 U.S.C. §7001).
        </span>
      </label>

      {sign.isError && (
        <p style={{ fontSize: '13px', color: '#C05040', marginBottom: 8 }}>
          Error al firmar. Intenta de nuevo.
        </p>
      )}

      <button
        disabled={sign.isPending || !consented}
        onClick={() => sign.mutate(signerName, { onSuccess: () => { setDone(true); onSigned(); } })}
        className="w-full rounded-[12px] py-3 text-[15px] font-semibold text-white"
        style={{ background: (!consented || sign.isPending) ? '#8FA0B0' : '#0071E3', transition: 'background .2s', cursor: (!consented || sign.isPending) ? 'not-allowed' : 'pointer' }}
      >
        {sign.isPending ? t('portal.dashboard.signing') : t('portal.dashboard.signContract')}
      </button>
    </motion.div>
  );
}

function RenewalBanner({ renewal, contractId, onResponded }: { renewal: RenewalProcess; contractId: string; onResponded: () => void }) {
  const respond = useRespondToRenewal(contractId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="mx-5 mt-4 rounded-[16px] p-4"
      style={{ background: '#FFF5E6', border: '1px solid rgba(255,149,0,0.25)' }}
    >
      <div className="flex items-start gap-3 mb-3">
        <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: '#FF9500' }} />
        <div>
          <p className="font-semibold" style={{ fontSize: '15px', color: '#1D1D1F' }}>Propuesta de renovación</p>
          <p style={{ fontSize: '13px', color: '#5F7488', marginTop: '2px' }}>El administrador ha iniciado el proceso de renovación de tu contrato.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          disabled={respond.isPending}
          onClick={() => respond.mutate('RENEW', { onSuccess: onResponded })}
          className="flex-1 rounded-[10px] py-2.5 text-[14px] font-semibold text-white"
          style={{ background: '#34C759' }}
        >
          Aceptar
        </button>
        <button
          disabled={respond.isPending}
          onClick={() => respond.mutate('NOT_RENEW', { onSuccess: onResponded })}
          className="flex-1 rounded-[10px] py-2.5 text-[14px] font-semibold"
          style={{ background: '#FFF0EF', color: '#FF3B30', border: '1px solid rgba(255,59,48,0.2)' }}
        >
          Rechazar
        </button>
      </div>
    </motion.div>
  );
}

export default function PortalContratoPage() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useOwnProfile();

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) return <ErrorState error={error} onRetry={() => refetch()} />;

  const { resident, contracts, renewal_processes } = data;
  const signerName = [resident.first_name, resident.last_name].filter(Boolean).join(' ') || 'Residente';

  const sortedContracts = [...contracts].sort((a, b) => {
    const order: Record<string, number> = { ACTIVE: 0, SIGNED: 1, SENT: 2, DRAFT: 3, FINISHED: 4 };
    return (order[a.status] ?? 5) - (order[b.status] ?? 5);
  });

  return (
    <div className="ios-scroll pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="px-5 pt-6 pb-2"
      >
        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.3px', color: '#1D1D1F' }}>
          Mi contrato
        </h1>
        <p style={{ fontSize: '15px', color: '#5F7488', marginTop: '4px' }}>
          Términos y condiciones de tu estadía
        </p>
      </motion.div>

      {contracts.length === 0 && (
        <div className="mx-5 mt-6 flex flex-col items-center gap-3 rounded-[16px] border p-8" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
          <FileText className="h-10 w-10" style={{ color: '#8FA0B0' }} />
          <p className="text-center" style={{ fontSize: '15px', color: '#5F7488' }}>Aún no tienes ningún contrato registrado.</p>
        </div>
      )}

      {sortedContracts.map((contract, idx) => {
        const style = STATUS_COLORS[contract.status] ?? STATUS_COLORS.DRAFT;
        const pendingRenewal = renewal_processes?.find(
          r => r.contract_id === contract.id && r.stage !== 'CLOSED' && r.stage !== 'APPROVED',
        );

        return (
          <motion.div
            key={contract.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, delay: idx * 0.06 }}
            className="mx-5 mt-4"
          >
            {/* Contract card */}
            <div
              className="rounded-[16px] border overflow-hidden bg-white"
              style={{ borderColor: 'rgba(0,0,0,0.06)', boxShadow: '0px 1px 2px rgba(0,0,0,0.04)' }}
            >
              {/* Card header */}
              <div className="px-5 py-4 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-[10px]"
                      style={{ background: style.bg, border: `1px solid ${style.border}` }}
                    >
                      <FileText className="h-4.5 w-4.5" style={{ color: style.text }} />
                    </div>
                    <div>
                      <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
                        {contract.contract_number ?? 'Contrato'}
                      </p>
                      <span
                        className="rounded-full px-2 py-0.5"
                        style={{ fontSize: '11px', fontWeight: 700, background: style.bg, color: style.text, border: `1px solid ${style.border}` }}
                      >
                        {style.label}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="px-5 py-2">
                {contract.property_name && (
                  <InfoRow
                    label="Propiedad"
                    value={contract.property_name}
                    icon={<Building2 className="h-4 w-4" />}
                  />
                )}
                {contract.room_name && (
                  <InfoRow
                    label="Habitación"
                    value={contract.room_name}
                    icon={<Home className="h-4 w-4" />}
                  />
                )}
                <InfoRow
                  label="Renta mensual"
                  value={formatMoney(contract.monthly_rent)}
                  icon={<DollarSign className="h-4 w-4" />}
                />
                <InfoRow
                  label="Depósito"
                  value={formatMoney(contract.deposit_amount)}
                  icon={<DollarSign className="h-4 w-4" />}
                />
                <InfoRow
                  label="Inicio"
                  value={formatDate(contract.start_date)}
                  icon={<Calendar className="h-4 w-4" />}
                />
                <InfoRow
                  label="Vencimiento"
                  value={formatDate(contract.end_date)}
                  icon={<Calendar className="h-4 w-4" />}
                />
                {contract.signed_at && (
                  <InfoRow
                    label="Firmado el"
                    value={formatDate(contract.signed_at)}
                    icon={<CheckCircle className="h-4 w-4" />}
                  />
                )}
              </div>
            </div>

            {/* PDF document link */}
            <ContractFilesView contractId={contract.id} />

            {/* Sign banner */}
            {contract.status === 'SENT' && (
              <SignBanner
                contract={contract}
                signerName={signerName}
                onSigned={() => refetch()}
              />
            )}

            {/* Renewal banner */}
            {pendingRenewal && (
              <RenewalBanner
                renewal={pendingRenewal}
                contractId={contract.id}
                onResponded={() => refetch()}
              />
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
