'use client';

import { Document, Page, View, Text, Image, StyleSheet, pdf } from '@react-pdf/renderer';

export interface ReceiptData {
  type: 'RENT' | 'DEPOSIT' | 'REFUND';
  receiptNumber: string;
  residentName: string;
  email?: string;
  room?: string;
  property?: string;
  contractNumber?: string;
  // rent
  amount?: number;
  method?: string;
  paymentDate?: string;
  confirmedAt?: string;
  dueDate?: string;
  status?: string;
  // deposit / refund
  depositTotal?: number;
  deductionItems?: { description: string; amount: number }[];
  deductionTotal?: number;
  returnedAmount?: number;
  settledAt?: string;
  notes?: string;
}

const INK = '#1D1D1F';
const GRAY = '#6E6E73';
const BLUE = '#0071E3';
const LINE = '#E5E5EA';

const money = (n?: number) => `$${Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fdate = (d?: string) => (d ? new Date(d).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }) : '—');
const METHODS: Record<string, string> = { CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro' };
const TITLES: Record<string, string> = { RENT: 'Recibo de pago de renta', DEPOSIT: 'Recibo de depósito', REFUND: 'Recibo de reembolso de depósito' };

const s = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 56, paddingHorizontal: 46, fontSize: 10, color: INK, fontFamily: 'Helvetica' },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logo: { width: 92, height: 30, objectFit: 'contain' },
  brand: { fontSize: 9, color: GRAY, marginTop: 6 },
  recBox: { alignItems: 'flex-end' },
  recNum: { fontSize: 9, color: GRAY },
  recNumB: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: INK, marginTop: 2 },
  rule: { height: 1, backgroundColor: LINE, marginVertical: 18 },
  title: { fontSize: 19, fontFamily: 'Helvetica-Bold', letterSpacing: -0.3, marginBottom: 3 },
  sub: { fontSize: 10, color: GRAY, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  cell: { width: '50%', marginBottom: 12 },
  label: { fontSize: 8, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  value: { fontSize: 11, color: INK },
  amountBox: { backgroundColor: '#F5F5F7', borderRadius: 10, padding: 18, marginTop: 8, marginBottom: 18, alignItems: 'center' },
  amountLbl: { fontSize: 9, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
  amountVal: { fontSize: 30, fontFamily: 'Helvetica-Bold', color: BLUE, letterSpacing: -1 },
  paidTag: { marginTop: 8, fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#1A7A35' },
  tblHead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 5, marginTop: 6 },
  th: { fontSize: 8, color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: LINE, paddingVertical: 7 },
  tdDesc: { width: '72%', fontSize: 10.5 },
  tdAmt: { width: '28%', fontSize: 10.5, textAlign: 'right' },
  totRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  totLbl: { fontSize: 10.5, color: GRAY },
  totVal: { fontSize: 10.5, fontFamily: 'Helvetica-Bold' },
  refundRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#E8F8EC', borderRadius: 8, padding: 12, marginTop: 8 },
  refundLbl: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#1A7A35' },
  refundVal: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: '#1A7A35' },
  notes: { fontSize: 9.5, color: GRAY, marginTop: 14, lineHeight: 1.4 },
  footer: { position: 'absolute', bottom: 30, left: 46, right: 46, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
  footTxt: { fontSize: 8, color: '#AEAEB2' },
});

function Cell({ label, value }: { label: string; value?: string }) {
  return (
    <View style={s.cell}><Text style={s.label}>{label}</Text><Text style={s.value}>{value || '—'}</Text></View>
  );
}

export function ReceiptDoc({ data, logoUrl }: { data: ReceiptData; logoUrl: string }) {
  const isRefund = data.type === 'REFUND';
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.headRow}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={logoUrl} style={s.logo} />
            <Text style={s.brand}>{data.property || 'LoLô Co-Living'} · Smyrna, Tennessee</Text>
          </View>
          <View style={s.recBox}>
            <Text style={s.recNum}>Recibo N.º</Text>
            <Text style={s.recNumB}>{data.receiptNumber}</Text>
            <Text style={[s.recNum, { marginTop: 6 }]}>{fdate(data.settledAt || data.confirmedAt || data.paymentDate || new Date().toISOString())}</Text>
          </View>
        </View>

        <View style={s.rule} />
        <Text style={s.title}>{TITLES[data.type]}</Text>
        <Text style={s.sub}>Emitido a {data.residentName}</Text>

        <View style={s.grid}>
          <Cell label="Residente" value={data.residentName} />
          <Cell label="Habitación" value={data.room} />
          {data.contractNumber ? <Cell label="Contrato" value={data.contractNumber} /> : null}
          {data.email ? <Cell label="Correo" value={data.email} /> : null}
        </View>

        {data.type === 'RENT' && (
          <>
            <View style={s.amountBox}>
              <Text style={s.amountLbl}>Monto pagado</Text>
              <Text style={s.amountVal}>{money(data.amount)}</Text>
              {(data.status === 'CONFIRMED' || data.status === 'PAID') ? <Text style={s.paidTag}>PAGO CONFIRMADO</Text> : null}
            </View>
            <View style={s.grid}>
              <Cell label="Método de pago" value={METHODS[data.method || ''] || data.method} />
              <Cell label="Fecha de pago" value={fdate(data.paymentDate)} />
              {data.dueDate ? <Cell label="Período" value={fdate(data.dueDate)} /> : null}
              <Cell label="Confirmado" value={fdate(data.confirmedAt)} />
            </View>
          </>
        )}

        {data.type === 'DEPOSIT' && (
          <View style={s.amountBox}>
            <Text style={s.amountLbl}>Depósito de garantía recibido</Text>
            <Text style={s.amountVal}>{money(data.depositTotal)}</Text>
          </View>
        )}

        {isRefund && (
          <>
            <View style={s.totRow}><Text style={s.totLbl}>Depósito de garantía</Text><Text style={s.totVal}>{money(data.depositTotal)}</Text></View>
            {(data.deductionItems?.length ?? 0) > 0 && (
              <>
                <View style={s.tblHead}><Text style={[s.th, { width: '72%' }]}>Retención / concepto</Text><Text style={[s.th, { width: '28%', textAlign: 'right' }]}>Monto</Text></View>
                {data.deductionItems!.map((it, i) => (
                  <View style={s.tr} key={i}><Text style={s.tdDesc}>{it.description}</Text><Text style={s.tdAmt}>-{money(it.amount)}</Text></View>
                ))}
                <View style={s.totRow}><Text style={s.totLbl}>Total retenido</Text><Text style={[s.totVal, { color: '#C1271E' }]}>-{money(data.deductionTotal)}</Text></View>
              </>
            )}
            <View style={s.refundRow}><Text style={s.refundLbl}>Reembolso al residente</Text><Text style={s.refundVal}>{money(data.returnedAmount)}</Text></View>
            {data.notes ? <Text style={s.notes}>Nota: {data.notes}</Text> : null}
          </>
        )}

        <Text style={s.notes}>
          Este recibo es un comprobante emitido por {data.property || 'LoLô Co-Living'}. Consérvalo para tus registros.
          {isRefund ? ' El desglose de retenciones corresponde a gastos documentados por daños o reparaciones fuera del uso normal.' : ''}
        </Text>

        <View style={s.footer} fixed>
          <Text style={s.footTxt}>LoLô Co-Living · Smyrna, TN · info@lolocoliving.com</Text>
          <Text style={s.footTxt} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/** Generate the PDF blob and trigger a download in the browser. */
export async function downloadReceipt(data: ReceiptData) {
  const logoUrl = `${window.location.origin}/images/lolo_logo_transparente.png`;
  const blob = await pdf(<ReceiptDoc data={data} logoUrl={logoUrl} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${data.receiptNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
