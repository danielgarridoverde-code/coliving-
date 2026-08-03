'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { downloadReceipt, type ReceiptData } from './receipt-pdf';

/** Fetches the receipt JSON from `endpoint` and downloads a professional PDF. */
export function DownloadReceiptButton({ endpoint, label = 'Recibo', compact, style }: {
  endpoint: string; label?: string; compact?: boolean; style?: React.CSSProperties;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const go = async () => {
    setBusy(true); setErr(false);
    try {
      const data = await apiClient.get<ReceiptData>(endpoint);
      await downloadReceipt(data);
    } catch { setErr(true); }
    finally { setBusy(false); }
  };
  return (
    <button onClick={go} disabled={busy} title="Descargar recibo PDF"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer',
        height: compact ? 28 : 34, padding: compact ? '0 10px' : '0 14px', borderRadius: compact ? 8 : 10,
        border: '1px solid rgba(0,113,227,.25)', background: 'rgba(0,113,227,.06)', color: '#0071E3',
        fontSize: compact ? 11 : 13, fontWeight: 600, ...style,
      }}>
      {busy ? <Loader2 size={compact ? 13 : 15} className="animate-spin" /> : <Download size={compact ? 13 : 15} strokeWidth={2} />}
      {err ? 'Error' : label}
    </button>
  );
}
