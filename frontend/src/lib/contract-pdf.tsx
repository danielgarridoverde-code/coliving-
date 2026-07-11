'use client';

import {
  Document, Page, Text, View, StyleSheet, Font,
} from '@react-pdf/renderer';

// ─── Types ────────────────────────────────────────────────────────────────────

export type DepositType = '1_cuota' | '2_cuotas' | '3_cuotas';

export interface ContractInventory {
  puertaBuenEstado: boolean;
  ventanaBuenEstado: boolean;
  camaQueen: boolean;
  colchonQueen: boolean;
  almohadas: number;
  juegoSabanas: boolean;
  mesaNoche: boolean;
  televisor: boolean;
  televisorMarca?: string;
  ventiladorTecho: boolean;
  ventiladorMarca?: string;
  lamparas: boolean;
  closet: boolean;
  cerraduraFuncional: boolean;
  refrigeradorPersonal: boolean;
  refrigeradorMarca?: string;
  pisoBuenEstado: boolean;
  paredesSinDanos: boolean;
  limpiezaAdecuada: boolean;
  // Utensilios cocina
  platosLlanos: boolean;
  platosHondos: boolean;
  vasos: boolean;
  tazas: boolean;
  tenedores: boolean;
  cuchillos: boolean;
  cucharas: boolean;
  cucharillas: boolean;
}

export interface ContractData {
  // Fecha del contrato
  contractDay: string;
  contractMonth: string;
  contractYear: string;

  // Propiedad / Licensor
  propertyAddress: string;
  propertyCity: string;
  propertyState: string;
  licensorName: string;
  licensorAddress: string;

  // Ocupante
  firstName: string;
  lastName: string;
  ocupanteAddress: string;
  ocupantePhone: string;
  idType: string;
  dlNumber: string;
  dob: string;
  issDate: string;
  expDate: string;

  // Habitación
  roomLetter: string;

  // Duración
  startDate: string;
  endDate: string;
  durationMonths: number;

  // Financiero
  monthlyRent: number;
  depositTotal: number;
  depositType: DepositType;
  depositInstallments: number[];

  // Renovación
  isRenewal: boolean;

  // Inventario
  inventory: ContractInventory;
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const S = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 56,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.55,
    color: '#111111',
  },

  // Header / branding
  headerWrap: { alignItems: 'center', marginBottom: 28 },
  brandColiving: { fontSize: 22, fontFamily: 'Helvetica-Bold', letterSpacing: 2 },
  brandSmyrna: { fontSize: 9, letterSpacing: 6, color: '#555555', marginTop: 1 },
  brandLine: { width: 60, height: 1.5, backgroundColor: '#111111', marginTop: 8 },

  // Section title
  sectionTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    marginTop: 18,
    marginBottom: 7,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionTitleLarge: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    marginTop: 20,
    marginBottom: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Subsection
  subTitle: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    marginTop: 10,
    marginBottom: 4,
  },

  // Body text
  body: { fontSize: 10, lineHeight: 1.6, marginBottom: 4 },
  bodyBold: { fontSize: 10, fontFamily: 'Helvetica-Bold', lineHeight: 1.6, marginBottom: 4 },
  intro: { fontSize: 10, lineHeight: 1.6, marginBottom: 10 },

  // Two-column layout
  row2: { flexDirection: 'row', gap: 24 },
  col: { flex: 1 },

  // Party block
  partyBlock: { marginBottom: 10 },
  partyLabel: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  partyField: { fontSize: 10, lineHeight: 1.6 },

  // Field line (label: value)
  fieldLine: { flexDirection: 'row', marginBottom: 2 },
  fieldLabel: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginRight: 4 },
  fieldValue: { fontSize: 10, flex: 1 },

  // Numbered list item
  listItem: { flexDirection: 'row', marginBottom: 4, paddingLeft: 8 },
  listNum: { width: 18, fontSize: 10, fontFamily: 'Helvetica-Bold' },
  listText: { flex: 1, fontSize: 10, lineHeight: 1.55 },

  // Sub list item (a, b, c)
  subListItem: { flexDirection: 'row', marginBottom: 3, paddingLeft: 26 },
  subListNum: { width: 16, fontSize: 10, fontFamily: 'Helvetica-Bold' },
  subListText: { flex: 1, fontSize: 10, lineHeight: 1.55 },

  // Checkbox item
  checkItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 3, paddingLeft: 8 },
  checkbox: {
    width: 10, height: 10,
    border: '1pt solid #333333',
    marginRight: 7,
    marginTop: 1,
    fontSize: 8,
    textAlign: 'center',
  },
  checkboxChecked: {
    width: 10, height: 10,
    border: '1pt solid #333333',
    marginRight: 7,
    marginTop: 1,
    fontSize: 7,
    textAlign: 'center',
    backgroundColor: '#f0f0f0',
  },
  checkLabel: { fontSize: 10, flex: 1 },

  // Signature block
  sigBlock: { flexDirection: 'row', gap: 32, marginTop: 16, marginBottom: 20 },
  sigCol: { flex: 1 },
  sigRole: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  sigName: { fontSize: 10, marginBottom: 14 },
  sigLine: { width: '100%', height: 1, backgroundColor: '#333333', marginBottom: 4 },
  sigLineLabel: { fontSize: 9, color: '#555555' },

  // Horizontal rule
  hr: { height: 1, backgroundColor: '#DDDDDD', marginVertical: 12 },

  // Note box
  noteBox: {
    border: '1pt solid #CCCCCC',
    borderRadius: 3,
    padding: 8,
    marginVertical: 8,
    backgroundColor: '#FAFAFA',
  },

  // Financial table
  finRow: { flexDirection: 'row', marginBottom: 4 },
  finLabel: { width: 180, fontSize: 10, fontFamily: 'Helvetica-Bold' },
  finValue: { flex: 1, fontSize: 10 },

  // Page footer
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 56,
    right: 56,
    textAlign: 'center',
    fontSize: 8,
    color: '#999999',
  },
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function usd(n: number) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function spellUsd(n: number): string {
  const map: [number, string][] = [
    [1000, 'mil'], [900, 'novecientos'], [800, 'ochocientos'], [700, 'setecientos'],
    [600, 'seiscientos'], [500, 'quinientos'], [400, 'cuatrocientos'], [300, 'trescientos'],
    [200, 'doscientos'], [100, 'cien'],
    [90, 'noventa'], [80, 'ochenta'], [70, 'setenta'], [60, 'sesenta'], [50, 'cincuenta'],
    [40, 'cuarenta'], [30, 'treinta'], [20, 'veinte'],
    [19, 'diecinueve'], [18, 'dieciocho'], [17, 'diecisiete'], [16, 'dieciséis'],
    [15, 'quince'], [14, 'catorce'], [13, 'trece'], [12, 'doce'], [11, 'once'],
    [10, 'diez'], [9, 'nueve'], [8, 'ocho'], [7, 'siete'], [6, 'seis'],
    [5, 'cinco'], [4, 'cuatro'], [3, 'tres'], [2, 'dos'], [1, 'uno'],
  ];
  if (n === 0) return 'cero';
  for (const [val, word] of map) {
    if (n >= val) {
      const rem = n - val;
      return rem === 0 ? word : `${word} ${spellUsd(rem)}`;
    }
  }
  return String(n);
}

function monthNameEs(monthStr: string): string {
  const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const m = parseInt(monthStr, 10);
  return isNaN(m) ? monthStr : (months[m - 1] ?? monthStr);
}

function formatDateEs(isoDate: string): string {
  if (!isoDate) return '___';
  const d = new Date(isoDate + 'T00:00:00');
  if (isNaN(d.getTime())) return isoDate;
  return `${d.getDate()} de ${['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][d.getMonth()]} de ${d.getFullYear()}`;
}

function CheckItem({ checked, label }: { checked: boolean; label: string }) {
  return (
    <View style={S.checkItem}>
      <View style={checked ? S.checkboxChecked : S.checkbox}>
        {checked && <Text>✓</Text>}
      </View>
      <Text style={S.checkLabel}>{label}</Text>
    </View>
  );
}

function ListItem({ num, children }: { num: string; children: React.ReactNode }) {
  return (
    <View style={S.listItem}>
      <Text style={S.listNum}>{num}.</Text>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

function SubListItem({ letter, text }: { letter: string; text: string }) {
  return (
    <View style={S.subListItem}>
      <Text style={S.subListNum}>{letter}.</Text>
      <Text style={S.subListText}>{text}</Text>
    </View>
  );
}

function HR() {
  return <View style={S.hr} />;
}

function PageFooter({ num }: { num: number }) {
  return (
    <Text style={S.footer} render={({ pageNumber, totalPages }) =>
      `Página ${pageNumber} de ${totalPages}  ·  Contrato de Licencia de Uso – Co-Living  ·  Confidencial`
    } fixed />
  );
}

// ─── PDF Document ─────────────────────────────────────────────────────────────

export function ContractPDF({ data }: { data: ContractData }) {
  const {
    contractDay, contractMonth, contractYear,
    propertyAddress, propertyCity, propertyState,
    licensorName, licensorAddress,
    firstName, lastName,
    ocupanteAddress, ocupantePhone,
    idType, dlNumber, dob, issDate, expDate,
    roomLetter,
    startDate, endDate, durationMonths,
    monthlyRent, depositTotal, depositType, depositInstallments,
    isRenewal,
    inventory,
  } = data;

  const fullName = `${firstName} ${lastName}`.trim();
  const rentSpelled = spellUsd(Math.round(monthlyRent));
  const depositSpelled = spellUsd(Math.round(depositTotal));
  const cityState = `${propertyCity || 'Smyrna'}, ${propertyState || 'Tennessee'}`;

  // Deposit section text
  const depositSection = () => {
    if (isRenewal) {
      return (
        <View>
          <Text style={S.subTitle}>C. Depósito de seguridad</Text>
          <View style={S.noteBox}>
            <Text style={S.bodyBold}>RENOVACIÓN — Depósito ya pagado</Text>
            <Text style={S.body}>
              Este contrato constituye una renovación del acuerdo anterior. El depósito de seguridad ya fue recibido y se mantiene vigente. No se requiere nuevo depósito.
            </Text>
          </View>
        </View>
      );
    }

    if (depositType === '1_cuota') {
      return (
        <View>
          <Text style={S.subTitle}>C. Depósito de seguridad</Text>
          <Text style={S.body}>
            Monto total del depósito: <Text style={{ fontFamily: 'Helvetica-Bold' }}>USD {usd(depositTotal)}</Text> ({depositSpelled} dólares), pagado en su totalidad el día de la mudanza junto con la primera renta.
          </Text>
        </View>
      );
    }

    if (depositType === '2_cuotas') {
      const cuota1 = depositInstallments[0] ?? Math.round(depositTotal / 2);
      const cuota2 = depositInstallments[1] ?? depositTotal - cuota1;
      return (
        <View>
          <Text style={S.subTitle}>C. Depósito de seguridad</Text>
          <Text style={S.body}>
            Monto total del depósito: <Text style={{ fontFamily: 'Helvetica-Bold' }}>USD {usd(depositTotal)}</Text> ({depositSpelled} dólares), pagado en dos partes:
          </Text>
          <View style={S.finRow}>
            <Text style={S.finLabel}>Depósito de reserva:</Text>
            <Text style={S.finValue}>USD {usd(cuota1)}</Text>
          </View>
          <View style={S.finRow}>
            <Text style={S.finLabel}>Saldo del depósito:</Text>
            <Text style={S.finValue}>USD {usd(cuota2)}, pagado el día de la mudanza junto con la renta.</Text>
          </View>
        </View>
      );
    }

    // 3 cuotas
    const cuota1 = depositInstallments[0] ?? Math.round(depositTotal / 3);
    const cuota2 = depositInstallments[1] ?? Math.round(depositTotal / 3);
    const cuota3 = depositInstallments[2] ?? depositTotal - cuota1 - cuota2;
    return (
      <View>
        <Text style={S.subTitle}>C. Depósito de seguridad</Text>
        <Text style={S.body}>
          Monto total del depósito: <Text style={{ fontFamily: 'Helvetica-Bold' }}>USD {usd(depositTotal)}</Text> ({depositSpelled} dólares), pagado en tres cuotas:
        </Text>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Cuota 1 (al reservar):</Text>
          <Text style={S.finValue}>USD {usd(cuota1)}</Text>
        </View>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Cuota 2 (mes 2):</Text>
          <Text style={S.finValue}>USD {usd(cuota2)}, incluido en el pago del segundo mes.</Text>
        </View>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Cuota 3 (mes 3):</Text>
          <Text style={S.finValue}>USD {usd(cuota3)}, incluido en el pago del tercer mes.</Text>
        </View>
        <Text style={{ ...S.body, marginTop: 4, fontFamily: 'Helvetica-Oblique', fontSize: 9, color: '#555555' }}>
          El desglose mensual será: Mes 1: {usd(monthlyRent)} renta + {usd(cuota1)} depósito = {usd(monthlyRent + cuota1)} · Mes 2: {usd(monthlyRent)} renta + {usd(cuota2)} depósito = {usd(monthlyRent + cuota2)} · Mes 3: {usd(monthlyRent)} renta + {usd(cuota3)} depósito = {usd(monthlyRent + cuota3)}
        </Text>
      </View>
    );
  };

  return (
    <Document title={`Contrato de Licencia — Habitación ${roomLetter} — ${fullName}`} author="LoLô Co-Living" creator="LoLô Co-Living Platform">

      {/* ── PAGE 1: Header + Sección I + II ───────────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={1} />

        {/* Branding */}
        <View style={S.headerWrap}>
          <Text style={S.brandColiving}>coliving</Text>
          <Text style={S.brandSmyrna}>{(propertyCity || 'SMYRNA').toUpperCase()}</Text>
          <View style={S.brandLine} />
        </View>

        {/* Sección I */}
        <Text style={S.sectionTitleLarge}>I. Identificación de las Partes</Text>
        <Text style={S.intro}>
          En {cityState}, a {contractDay || '___'} de {monthNameEs(contractMonth) || '_____________'} de {contractYear || '2026'}, celebran el presente contrato: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{propertyAddress}</Text>
        </Text>

        <View style={S.row2}>
          <View style={S.col}>
            <View style={S.partyBlock}>
              <Text style={S.partyLabel}>LICENSOR / PROPIETARIO</Text>
              <Text style={S.partyField}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{licensorName}</Text></Text>
              <Text style={S.partyField}>Dirección: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{licensorAddress}</Text></Text>
            </View>
          </View>
          <View style={S.col}>
            <View style={S.partyBlock}>
              <Text style={S.partyLabel}>LICENSEE / OCUPANTE</Text>
              <Text style={S.partyField}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{fullName}</Text></Text>
              <Text style={S.partyField}>Dirección: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{ocupanteAddress || '___'}</Text></Text>
              <Text style={S.partyField}>Teléfono: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{ocupantePhone || '___'}</Text></Text>
              <Text style={S.partyField}>Identificación válida en EE. UU.: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{idType || '___'}</Text></Text>
              <Text style={S.partyField}>Número de Licencia (DL No.): <Text style={{ fontFamily: 'Helvetica-Bold' }}>{dlNumber || '___'}</Text></Text>
              <Text style={S.partyField}>Fecha de nacimiento (DOB): <Text style={{ fontFamily: 'Helvetica-Bold' }}>{dob || '___'}</Text></Text>
              <Text style={S.partyField}>Fecha de emisión (ISS): <Text style={{ fontFamily: 'Helvetica-Bold' }}>{issDate || '___'}</Text></Text>
              <Text style={S.partyField}>Fecha de expiración (EXP): <Text style={{ fontFamily: 'Helvetica-Bold' }}>{expDate || '___'}</Text></Text>
              <Text style={{ ...S.partyField, marginTop: 6, fontFamily: 'Helvetica-Oblique', fontSize: 9, color: '#555' }}>
                El Ocupante declara haber presentado identificación válida y verificable. La entrega de información falsa constituye <Text style={{ fontFamily: 'Helvetica-BoldOblique' }}>incumplimiento grave</Text>.
              </Text>
            </View>
          </View>
        </View>

        <HR />

        {/* Sección II */}
        <Text style={S.sectionTitleLarge}>II. Naturaleza del Contrato y Modelo de Ocupación</Text>
        <Text style={S.intro}>
          El presente contrato <Text style={{ fontFamily: 'Helvetica-Bold' }}>NO constituye un arrendamiento residencial tradicional</Text>, sino una <Text style={{ fontFamily: 'Helvetica-Bold' }}>licencia personal, limitada, revocable y condicionada de uso</Text>, otorgada exclusivamente sobre una habitación específica dentro de una vivienda tipo co-living funcional.
        </Text>
        <Text style={{ ...S.body, marginBottom: 6 }}>Las partes reconocen expresamente que:</Text>

        <ListItem num="1"><Text style={S.listText}>El Ocupante <Text style={{ fontFamily: 'Helvetica-Bold' }}>{'no adquiere derechos de tenencia, posesión, permanencia ni "leasehold"'}</Text> sobre la propiedad completa.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>La habitación asignada se concede como <Text style={{ fontFamily: 'Helvetica-Bold' }}>licencia de uso</Text> (license), no como arrendamiento (lease).</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Las áreas comunes se conceden únicamente como <Text style={{ fontFamily: 'Helvetica-Bold' }}>licencia de uso revocable</Text>, sujeta al cumplimiento estricto de este contrato.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Este modelo está orientado al <Text style={{ fontFamily: 'Helvetica-Bold' }}>orden, descanso, seguridad y convivencia funcional</Text>, y no a convivencia social, familiar ni comunitaria.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>El incumplimiento de las normas de convivencia, seguridad y pago constituye base suficiente para la <Text style={{ fontFamily: 'Helvetica-Bold' }}>revocación de la licencia</Text>, terminación del acuerdo y acciones civiles conforme a ley.</Text></ListItem>
      </Page>

      {/* ── PAGE 2: Sección III + IV ───────────────────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={2} />

        <Text style={S.sectionTitleLarge}>III. Objeto del Contrato</Text>

        <ListItem num="1"><Text style={S.listText}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Uso exclusivo, personal e individual de la HABITACIÓN {roomLetter}.</Text></Text></ListItem>
        <ListItem num="2"><Text style={S.listText}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Uso exclusivo de la DESPENSA {roomLetter}</Text> (espacio asignado para alimentos y artículos personales).</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Uso exclusivo de la NEVERA {roomLetter}</Text> (espacio asignado para alimentos y artículos personales).</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Uso exclusivo de un espacio asignado en la lavandería</Text> para almacenar sus <Text style={{ fontFamily: 'Helvetica-Bold' }}>productos personales de limpieza</Text> (por ejemplo: detergente, suavizante, toallas de secado, quitamanchas u otros productos similares).</Text></ListItem>
        <ListItem num="5">
          <Text style={S.listText}>Uso compartido y condicionado de:</Text>
          <SubListItem letter="a" text="Baño asignado" />
          <SubListItem letter="b" text="Cocina" />
          <SubListItem letter="c" text="Lavandería" />
          <SubListItem letter="d" text="Estacionamiento (si aplica)" />
        </ListItem>
        <ListItem num="6"><Text style={S.listText}>Tránsito por áreas comunes únicamente para acceso y uso autorizado, conforme a las reglas de este contrato.</Text></ListItem>

        <Text style={{ ...S.body, marginTop: 6, fontFamily: 'Helvetica-Oblique' }}>No se concede ningún otro derecho distinto a los aquí expresamente descritos.</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>IV. Prohibición de Cesión, Subarrendamiento y Ocupación por Terceros</Text>
        <Text style={{ ...S.body, marginBottom: 6 }}>Queda estrictamente prohibido:</Text>

        <ListItem num="1"><Text style={S.listText}>Ceder este contrato, total o parcialmente.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Subarrendar la habitación.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Prestar, compartir o permitir el uso de la habitación a terceros.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Prestar, compartir o permitir el uso de la despensa asignada o la nevera asignada a terceros.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>{'Permitir que otra persona "viva", "se quede", "duerma", "resida" o use la habitación, aunque sea por un periodo corto.'}</Text></ListItem>

        <Text style={{ ...S.body, marginTop: 6 }}>Esta prohibición aplica incluso sin pago, incluso por una noche, incluso tratándose de familiares o conocidos.</Text>
        <Text style={S.body}>La habitación es para uso personal exclusivo del Ocupante, quien será la única persona que reside de forma habitual en ella.</Text>
        <Text style={{ ...S.body, fontFamily: 'Helvetica-Bold' }}>Cualquier infracción constituye incumplimiento grave y causal de terminación inmediata.</Text>
      </Page>

      {/* ── PAGE 3: Sección V (Inventario) + VI (Renta) ───────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={3} />

        <Text style={S.sectionTitleLarge}>V. Inventario de la Habitación {roomLetter}</Text>
        <Text style={S.subTitle}>Checklist de Entrega y Devolución</Text>

        <View style={{ flexDirection: 'row', gap: 24 }}>
          <View style={{ flex: 1 }}>
            <CheckItem checked={inventory.puertaBuenEstado} label="Puerta en buen estado" />
            <CheckItem checked={inventory.ventanaBuenEstado} label="Ventana en buen estado" />
            <CheckItem checked={inventory.camaQueen} label="Cama tamaño queen" />
            <CheckItem checked={inventory.colchonQueen} label="Colchón tamaño queen" />
            <CheckItem checked={inventory.almohadas > 0} label={`Almohadas (cantidad: ${inventory.almohadas || '__'})`} />
            <CheckItem checked={inventory.juegoSabanas} label="Juego de sábanas" />
            <CheckItem checked={inventory.mesaNoche} label="Mesas de noche" />
            <CheckItem checked={inventory.televisor} label={`Televisor${inventory.televisorMarca ? ` — ${inventory.televisorMarca}` : ''}`} />
          </View>
          <View style={{ flex: 1 }}>
            <CheckItem checked={inventory.ventiladorTecho} label={`Ventilador de techo${inventory.ventiladorMarca ? ` — ${inventory.ventiladorMarca}` : ''}`} />
            <CheckItem checked={inventory.lamparas} label="Lámparas" />
            <CheckItem checked={inventory.closet} label="Closet" />
            <CheckItem checked={inventory.cerraduraFuncional} label="Cerradura funcional" />
            <CheckItem checked={inventory.refrigeradorPersonal} label={`Refrigerador personal (Nevera ${roomLetter})${inventory.refrigeradorMarca ? ` — ${inventory.refrigeradorMarca}` : ''}`} />
            <CheckItem checked={inventory.pisoBuenEstado} label="Piso en buen estado" />
            <CheckItem checked={inventory.paredesSinDanos} label="Paredes sin daños" />
            <CheckItem checked={inventory.limpiezaAdecuada} label="Limpieza general adecuada" />
          </View>
        </View>

        <Text style={{ ...S.body, marginTop: 8 }}>Todos los bienes son propiedad exclusiva del Licensor. El Ocupante no puede retirar, reemplazar ni llevarse ningún bien del inventario. Daños, pérdidas o deterioros fuera del uso normal serán deducidos del depósito o cobrados por vía civil.</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>VI. Renta, Depósito y Pagos</Text>

        <Text style={S.subTitle}>A. Renta</Text>
        <Text style={S.body}>Monto mensual: <Text style={{ fontFamily: 'Helvetica-Bold' }}>USD {usd(monthlyRent)}</Text> ({rentSpelled} dólares).</Text>
        <Text style={S.body}>La renta deberá pagarse entre el día <Text style={{ fontFamily: 'Helvetica-Bold' }}>28</Text> y el día <Text style={{ fontFamily: 'Helvetica-Bold' }}>30</Text> de cada mes, sin excepción.</Text>

        <Text style={S.subTitle}>B. Mora y penalidades</Text>
        <Text style={S.body}>Multa de <Text style={{ fontFamily: 'Helvetica-Bold' }}>USD $50.00</Text> por cada día de mora. Las multas no se deducen del depósito y deben pagarse junto con la renta. Estas multas constituyen una estimación razonable de daños administrativos y operativos, y no una penalidad. Con cinco (5) días consecutivos de mora, el incumplimiento se considera grave y el Licensor podrá terminar el contrato de forma inmediata e iniciar acciones civiles.</Text>

        {depositSection()}

        <Text style={{ ...S.body, marginTop: 8, fontFamily: 'Helvetica-Bold' }}>
          El depósito de garantía NO constituye renta bajo ninguna circunstancia, NO puede utilizarse para pagar total ni parcialmente la renta, NO sustituye pagos mensuales, NO puede aplicarse a meses finales, ni siquiera con autorización verbal.
        </Text>
        <Text style={{ ...S.body, marginTop: 4 }}>El depósito tiene como único y exclusivo propósito garantizar el cumplimiento del contrato y cubrir costos derivados de: (1) Daños físicos a la habitación, baño o áreas asignadas. (2) Reparación, reposición o sustitución de bienes del inventario dañados, faltantes o deteriorados fuera del uso normal. (3) Limpieza profunda o extraordinaria requerida por mal uso. (4) Multas contractuales. (5) Incumplimientos, salida sin aviso o abandono.</Text>

        <Text style={S.subTitle}>D. Uso y devolución del depósito</Text>
        <Text style={S.body}>El depósito podrá utilizarse para cubrir daños, limpieza extraordinaria, multas, incumplimientos contractuales y salida sin aviso. El Licensor dispondrá de hasta <Text style={{ fontFamily: 'Helvetica-Bold' }}>15 días hábiles</Text> desde la entrega de la habitación para devolver el saldo correspondiente, si lo hubiere.</Text>
      </Page>

      {/* ── PAGE 4: Sección VII + VIII + IX ───────────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={4} />

        <Text style={S.sectionTitleLarge}>VII. Duración, Aviso, Salida Anticipada y Renovación</Text>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Duración inicial:</Text>
          <Text style={S.finValue}><Text style={{ fontFamily: 'Helvetica-Bold' }}>{durationMonths} {durationMonths === 1 ? 'mes' : 'meses'}</Text> ({formatDateEs(startDate)} al {formatDateEs(endDate)}).</Text>
        </View>
        <Text style={{ ...S.body, marginTop: 6 }}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Aviso de salida:</Text> Cualquiera de las partes podrá terminar el contrato con <Text style={{ fontFamily: 'Helvetica-Bold' }}>15 días de aviso escrito</Text>.</Text>
        <Text style={S.body}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Salida sin aviso:</Text> Si el Ocupante desocupa la habitación sin otorgar el aviso de 15 días, se aplicará una multa equivalente a <Text style={{ fontFamily: 'Helvetica-Bold' }}>quince (15) días de renta</Text>, la cual será deducida del depósito de seguridad, sin perjuicio de otros cargos aplicables.</Text>
        <Text style={S.subTitle}>Renovación</Text>
        <Text style={S.body}>La renovación podrá realizarse por periodos sucesivos de tres (3) meses mediante <Text style={{ fontFamily: 'Helvetica-Bold' }}>Anexo de Renovación</Text>, sin generar derecho adquirido ni conversión a arrendamiento tradicional. El Licensor no está obligado a renovar.</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>VIII. Normas de Uso de Cocina</Text>
        <Text style={S.body}><Text style={{ fontFamily: 'Helvetica-Bold' }}>Horario de uso:</Text> La cocina solo podrá utilizarse hasta las <Text style={{ fontFamily: 'Helvetica-Bold' }}>10:00 PM</Text>, sin excepción. Fuera de este horario no está permitido cocinar, utilizar estufa, microondas ni preparar alimentos.</Text>

        <Text style={S.subTitle}>Utensilios personales asignados</Text>
        <View style={{ flexDirection: 'row', gap: 24 }}>
          <View style={{ flex: 1 }}>
            <CheckItem checked={inventory.platosLlanos} label="2 platos llanos" />
            <CheckItem checked={inventory.platosHondos} label="2 platos hondos" />
            <CheckItem checked={inventory.vasos} label="2 vasos" />
            <CheckItem checked={inventory.tazas} label="2 tazas" />
          </View>
          <View style={{ flex: 1 }}>
            <CheckItem checked={inventory.tenedores} label="2 tenedores" />
            <CheckItem checked={inventory.cuchillos} label="2 cuchillos" />
            <CheckItem checked={inventory.cucharas} label="2 cucharas" />
            <CheckItem checked={inventory.cucharillas} label="2 cucharillas" />
          </View>
        </View>

        <Text style={S.subTitle}>Normas</Text>
        <ListItem num="1"><Text style={S.listText}>Uso obligatorio del extractor de olores al cocinar.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Uso exclusivo de sus utensilios.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Lavar, secar y guardar inmediatamente después de cada uso.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>No dejar objetos en el fregadero.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>No dejar trastes en remojo ni secándose.</Text></ListItem>
        <ListItem num="6"><Text style={S.listText}>Dejar cocina, superficies y piso completamente limpios.</Text></ListItem>
        <ListItem num="7"><Text style={S.listText}>Queda prohibido dejar comida, grasa, migas o basura en superficies.</Text></ListItem>
        <ListItem num="8"><Text style={S.listText}>Queda prohibido almacenar alimentos o productos fuera de su espacio asignado.</Text></ListItem>
        <ListItem num="9"><Text style={S.listText}>El Ocupante usará exclusivamente su <Text style={{ fontFamily: 'Helvetica-Bold' }}>Despensa {roomLetter}</Text> y su <Text style={{ fontFamily: 'Helvetica-Bold' }}>Nevera {roomLetter}</Text>. Queda prohibido ocupar, mezclar o invadir espacios ajenos.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>IX. Normas de Uso de Baño</Text>
        <ListItem num="1"><Text style={S.listText}>El baño es compartido y debe dejarse limpio después de cada uso.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Queda prohibido dejar ropa, artículos personales, residuos o cabellos.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Queda prohibido dejar toallas mojadas en el suelo, tapetes sucios o acumulación de basura.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Si el Ocupante utiliza productos personales (jabón, shampoo, etc.), deberá mantenerlos ordenados en su área asignada y no dispersarlos por el baño.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>La reincidencia en desorden, suciedad o mal uso constituye incumplimiento grave.</Text></ListItem>
      </Page>

      {/* ── PAGE 5: Sección X–XV ──────────────────────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={5} />

        <Text style={S.sectionTitleLarge}>X. Lavandería</Text>
        <ListItem num="1"><Text style={S.listText}>Uso permitido <Text style={{ fontFamily: 'Helvetica-Bold' }}>una (1) vez por semana</Text>.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Prohibido dejar ropa dentro de la lavadora o secadora.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Ropa olvidada podrá ser retirada sin responsabilidad del Licensor.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>El Ocupante tiene asignado <Text style={{ fontFamily: 'Helvetica-Bold' }}>un espacio específico en la lavandería</Text> para guardar sus productos personales de limpieza (detergente, suavizante u otros).</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>Ese espacio deberá mantenerse ordenado, limpio y sin derrames.</Text></ListItem>
        <ListItem num="6"><Text style={S.listText}>Queda prohibido ocupar espacios ajenos, mover productos de otros ocupantes o dejar productos fuera del espacio asignado.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XI. Estacionamiento</Text>
        <ListItem num="1"><Text style={S.listText}>Se asigna un (1) espacio, si aplica.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Prohibido bloquear accesos, entradas, salidas o vehículos de terceros.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Prohibido dejar vehículos inoperantes o usar el estacionamiento como bodega.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Mecánica permitida: solo mantenimiento básico, sin ensuciar ni causar molestias.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>Cualquier derrame de aceite, gasolina u otros fluidos deberá ser limpiado inmediatamente por quien lo cause.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XII. Sistemas, Modificaciones y Reparaciones</Text>
        <Text style={{ ...S.body, marginBottom: 4 }}>El Ocupante NO puede:</Text>
        <ListItem num="1"><Text style={S.listText}>Modificar la temperatura del aire acondicionado o calefacción sin autorización.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Realizar reparaciones o modificaciones por su cuenta.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Taladrar, fijar, pegar, clavar o alterar instalaciones.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Instalar equipos adicionales sin autorización escrita.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>Alterar cerraduras, controles, configuraciones o dispositivos del inmueble.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XIII. Conducta, Decoro y Prohibiciones Generales</Text>
        <Text style={{ ...S.body, marginBottom: 4 }}>Queda estrictamente prohibido:</Text>
        <ListItem num="1"><Text style={S.listText}>Caminar en ropa interior o desnudo en cualquier área de la propiedad.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Tener mascotas.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Fumar dentro o fuera de la propiedad; está prohibido en todo el terreno.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Violencia física o verbal.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>Música o dispositivos a alto volumen.</Text></ListItem>
        <ListItem num="6"><Text style={S.listText}>Mecánica mayor.</Text></ListItem>
        <ListItem num="7"><Text style={S.listText}>Retirar bienes que no sean de su propiedad.</Text></ListItem>
      </Page>

      {/* ── PAGE 6: Sección XIV–XVIII ─────────────────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={6} />

        <Text style={S.sectionTitleLarge}>XIV. Prohibición Absoluta de Drogas, Sustancias Ilegales y Cualquier Actividad Ilícita</Text>
        <ListItem num="1">
          <Text style={S.listText}>Queda estrictamente prohibido, dentro de la habitación, áreas comunes, cocina, baño, lavandería, estacionamiento, despensa, nevera o cualquier zona de la propiedad:</Text>
          <SubListItem letter="a" text="Introducir, poseer, consumir, almacenar, distribuir, vender, regalar o facilitar drogas ilegales, sustancias controladas, estupefacientes, narcóticos, sustancias prohibidas o parafernalia de drogas." />
          <SubListItem letter="b" text="Mantener o guardar cualquier objeto ilícito, bienes robados o elementos prohibidos por ley." />
          <SubListItem letter="c" text="Realizar actividades ilegales de cualquier tipo dentro de la propiedad o usar la propiedad para facilitar actividades ilegales fuera de ella." />
        </ListItem>
        <ListItem num="2">
          <Text style={S.listText}>Cualquier incumplimiento de esta sección será considerado <Text style={{ fontFamily: 'Helvetica-Bold' }}>incumplimiento grave</Text>, y faculta al Licensor a:</Text>
          <SubListItem letter="a" text="Terminar el contrato de forma inmediata y revocar la licencia de uso." />
          <SubListItem letter="b" text="Retener y aplicar el depósito a daños, limpieza, multas y costos derivados del incumplimiento." />
          <SubListItem letter="c" text="Notificar a las autoridades competentes si corresponde." />
          <SubListItem letter="d" text="Iniciar acciones civiles por daños, pérdidas, afectación del inmueble y cualquier costo legal derivado." />
        </ListItem>
        <ListItem num="3"><Text style={S.listText}>En caso de terminación por esta causa, no habrá reembolso de renta ni compensación alguna.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XV. Visitas</Text>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Horario:</Text>
          <Text style={S.finValue}><Text style={{ fontFamily: 'Helvetica-Bold' }}>9:00 AM a 9:00 PM</Text></Text>
        </View>
        <View style={S.finRow}>
          <Text style={S.finLabel}>Duración máxima:</Text>
          <Text style={S.finValue}><Text style={{ fontFamily: 'Helvetica-Bold' }}>5 horas</Text></Text>
        </View>
        <Text style={S.subTitle}>Pernoctación</Text>
        <Text style={S.body}>Máximo una (1) noche por mes calendario, con autorización escrita previa.</Text>
        <Text style={S.subTitle}>Notificación obligatoria</Text>
        <Text style={S.body}>Nombre completo, identificación, teléfono y horario. Ingreso no notificado = ingreso no autorizado (trespass).</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>XVI. Uso de Correspondencia y Dirección</Text>
        <ListItem num="1">
          <Text style={S.listText}>La dirección NO puede usarse para:</Text>
          <SubListItem letter="a" text="Trámites migratorios" />
          <SubListItem letter="b" text="Procesos judiciales" />
          <SubListItem letter="c" text="Registros gubernamentales" />
          <SubListItem letter="d" text="Negocios, empresas o garantías" />
          <Text style={{ ...S.listText, fontFamily: 'Helvetica-Oblique', marginTop: 4 }}>Solo para banco, teléfono y notificaciones personales básicas</Text>
        </ListItem>
        <ListItem num="2">
          <Text style={S.listText}>La correspondencia personal del Ocupante se manejará así:</Text>
          <SubListItem letter="a" text="El Ocupante NO puede ir al mailbox principal a retirar correspondencia." />
          <SubListItem letter="b" text="La administración será la única responsable de retirar la correspondencia del mailbox principal." />
          <SubListItem letter="c" text="Queda prohibido retirar, abrir, manipular o revisar correspondencia ajena." />
        </ListItem>
        <ListItem num="3"><Text style={S.listText}>Cualquier violación a esta regla constituye falta grave y puede dar lugar a terminación del contrato y acciones civiles.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XVII. Limpieza General y Responsabilidad de la Administración</Text>
        <ListItem num="1"><Text style={S.listText}>La administración realizará una limpieza general semanal de las áreas comunes.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>La administración es responsable de mantener limpias las áreas comunes, incluyendo pasillos, baños compartidos, cocina y estacionamiento.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>El Ocupante deberá mantener su habitación y sus espacios exclusivos (Despensa {roomLetter}, Nevera {roomLetter} y su espacio asignado en lavandería) en orden y limpieza razonables.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Si alguna zona común se encuentra sucia, el Ocupante solo debe avisar para que sea limpiada sin problema.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XVIII. Servicios, Fuerza Mayor y No Reembolso</Text>
        <ListItem num="1"><Text style={S.listText}>El Licensor no será responsable por interrupciones, fallas o suspensión temporal de servicios (incluyendo, sin limitarse: agua, electricidad, gas, internet, calefacción, aire acondicionado u otros) cuando dichas interrupciones se deban a eventos extraordinarios, fortuitos, fuerza mayor o fenómenos naturales, incluyendo, pero no limitándose a: tormentas, inundaciones, incendios, fallas de proveedores, actos gubernamentales, emergencias, accidentes o reparaciones no programadas.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Dichas interrupciones no darán derecho a reembolso, reducción de renta, crédito, descuento ni compensación alguna.</Text></ListItem>
      </Page>

      {/* ── PAGE 7: Sección XIX–XXVII + Firmas ───────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={7} />

        <Text style={S.sectionTitleLarge}>XIX. Acceso, Seguridad y Responsabilidad</Text>
        <ListItem num="1"><Text style={S.listText}>El Licensor podrá ingresar por emergencia, inspección razonable, mantenimiento o reparaciones necesarias.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>El Licensor no se responsabiliza por pertenencias personales del Ocupante, incluyendo dinero, documentos, joyas u objetos de valor.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>El Ocupante es responsable de mantener su habitación cerrada y cuidar sus pertenencias.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Existen cámaras solo en áreas comunes.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XX. Consentimiento Expreso para Uso de Cámaras de Seguridad</Text>
        <ListItem num="1"><Text style={S.listText}>El Ocupante declara conocer, aceptar y consentir expresamente que la propiedad cuenta con cámaras de seguridad instaladas exclusivamente en áreas comunes, tales como accesos, exteriores, pasillos o zonas compartidas.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Se establece expresamente que <Text style={{ fontFamily: 'Helvetica-Bold' }}>no existen cámaras dentro de habitaciones privadas ni baños</Text>.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>El propósito de las cámaras es seguridad, prevención de incidentes, control de acceso, protección del inmueble y soporte probatorio en caso de daños, incumplimientos, robos, disputas o hechos que afecten la convivencia.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>El Ocupante otorga su consentimiento libre, informado y voluntario para la captación de imágenes en dichas áreas comunes durante la vigencia del contrato.</Text></ListItem>
        <ListItem num="5"><Text style={S.listText}>El Ocupante renuncia expresamente a reclamos relacionados con privacidad o uso de imagen respecto de dichas áreas comunes, siempre que las cámaras se mantengan dentro de los límites descritos en esta cláusula.</Text></ListItem>
        <ListItem num="6"><Text style={S.listText}>El Licensor podrá utilizar las grabaciones como medio de prueba en caso de incidentes, incumplimientos contractuales o procedimientos civiles, cuando sea legalmente permitido.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XXI. No Renuncia de Derechos (No Waiver)</Text>
        <ListItem num="1"><Text style={S.listText}>La tolerancia del Licensor ante un incumplimiento, un retraso, una falta o una excepción, no constituye renuncia a sus derechos.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>El hecho de que el Licensor no exija de inmediato una obligación no significa que pierda el derecho de exigirla posteriormente.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Cualquier excepción o permiso deberá constar por escrito para ser válido.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>El Licensor conserva el derecho de exigir el cumplimiento estricto del contrato en cualquier momento.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XXII. Divisibilidad (Severability)</Text>
        <ListItem num="1"><Text style={S.listText}>Si alguna cláusula, frase o parte de este contrato fuese declarada inválida, ilegal o inaplicable por una autoridad competente, dicha invalidez afectará únicamente esa parte específica.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Todas las demás disposiciones permanecerán vigentes, válidas y exigibles en la máxima medida permitida por la ley.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XXIII. Notificaciones</Text>
        <ListItem num="1">
          <Text style={S.listText}>Para efectos de avisos, advertencias, multas, solicitudes, incumplimientos, terminación, renovaciones o cualquier comunicación relacionada con este contrato, las partes aceptan que las notificaciones podrán realizarse por:</Text>
          <SubListItem letter="a" text="Aviso escrito" />
          <SubListItem letter="b" text="Mensaje de texto (SMS)" />
          <SubListItem letter="c" text="WhatsApp" />
          <SubListItem letter="d" text="Entrega personal" />
        </ListItem>
        <ListItem num="2"><Text style={S.listText}>El Ocupante reconoce como válidos dichos medios para comunicaciones operativas y contractuales.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>El aviso de 15 días para terminación deberá ser realizado por escrito (puede ser por WhatsApp o mensaje escrito), indicando claramente la fecha de salida.</Text></ListItem>
      </Page>

      {/* ── PAGE 8: Sección XXIV–XXVII + Firmas ──────────────────────────── */}
      <Page size="LETTER" style={S.page}>
        <PageFooter num={8} />

        <Text style={S.sectionTitleLarge}>XXIV. Idioma, Lectura y Comprensión</Text>
        <ListItem num="1"><Text style={S.listText}>El Ocupante declara que ha leído el contrato completo, que comprende su contenido, su naturaleza como licencia y las obligaciones que asume.</Text></ListItem>
        <ListItem num="2"><Text style={S.listText}>Declara que ha tenido oportunidad suficiente de hacer preguntas antes de firmar.</Text></ListItem>
        <ListItem num="3"><Text style={S.listText}>Declara que firma de manera voluntaria, sin coacción, engaño o presión indebida.</Text></ListItem>
        <ListItem num="4"><Text style={S.listText}>Declara que entiende que el incumplimiento puede generar terminación inmediata y consecuencias civiles.</Text></ListItem>

        <HR />

        <Text style={S.sectionTitleLarge}>XXV. Validez Legal y Uso Civil</Text>
        <Text style={S.body}>Este contrato tiene plena validez legal y podrá ser utilizado por el Licensor/Propietario como prueba en cualquier procedimiento civil relacionado con incumplimiento de pago, daños o reparaciones, multas contractuales, pérdidas o reposición de inventario, salida sin aviso o abandono, y cualquier uso indebido de la propiedad o violación de reglas; el Ocupante reconoce que este documento establece obligaciones exigibles y que su firma constituye aceptación expresa.</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>XXVI. Ley Aplicable</Text>
        <Text style={S.body}>Este contrato se rige por las leyes del Estado de {propertyState || 'Tennessee'}, con jurisdicción en el Condado correspondiente. Se hace la entrega de un ejemplar en físico a <Text style={{ fontFamily: 'Helvetica-Bold' }}>{fullName}</Text>.</Text>

        <HR />

        <Text style={S.sectionTitleLarge}>XXVII. Firmas</Text>
        <Text style={{ ...S.body, marginBottom: 12, fontFamily: 'Helvetica-Oblique', fontSize: 9, color: '#555' }}>
          Al firmar este documento, ambas partes declaran haber leído, entendido y aceptado todas las cláusulas y condiciones aquí establecidas.
        </Text>

        <View style={S.sigBlock}>
          <View style={S.sigCol}>
            <Text style={S.sigRole}>LICENSOR / PROPIETARIO</Text>
            <Text style={S.sigName}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{licensorName}</Text></Text>
            <View style={S.sigLine} />
            <Text style={S.sigLineLabel}>Firma</Text>
            <Text style={{ ...S.sigName, marginTop: 16 }}>Fecha: ___ / ___ / ___</Text>
          </View>
          <View style={S.sigCol}>
            <Text style={S.sigRole}>LICENSEE / OCUPANTE</Text>
            <Text style={S.sigName}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{fullName}</Text></Text>
            <View style={S.sigLine} />
            <Text style={S.sigLineLabel}>Firma</Text>
            <Text style={{ ...S.sigName, marginTop: 16 }}>Fecha: ___ / ___ / ___</Text>
          </View>
        </View>

        <View style={{ ...S.sigBlock, marginTop: 24 }}>
          <View style={S.sigCol}>
            <Text style={S.sigRole}>LICENSOR / PROPIETARIO</Text>
            <Text style={S.sigName}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{licensorName}</Text></Text>
            <View style={S.sigLine} />
            <Text style={S.sigLineLabel}>Firma (segunda copia)</Text>
            <Text style={{ ...S.sigName, marginTop: 16 }}>Fecha: ___ / ___ / ___</Text>
          </View>
          <View style={S.sigCol}>
            <Text style={S.sigRole}>LICENSEE / OCUPANTE</Text>
            <Text style={S.sigName}>Nombre: <Text style={{ fontFamily: 'Helvetica-Bold' }}>{fullName}</Text></Text>
            <View style={S.sigLine} />
            <Text style={S.sigLineLabel}>Firma (segunda copia)</Text>
            <Text style={{ ...S.sigName, marginTop: 16 }}>Fecha: ___ / ___ / ___</Text>
          </View>
        </View>

        <View style={{ marginTop: 32, padding: 10, border: '1pt solid #CCCCCC', borderRadius: 3 }}>
          <Text style={{ fontSize: 8, color: '#666666', textAlign: 'center', lineHeight: 1.6 }}>
            Este contrato fue generado digitalmente por la plataforma LoLô Co-Living el {new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}.{'\n'}
            El documento impreso y firmado constituye el original válido para efectos legales.
          </Text>
        </View>
      </Page>

    </Document>
  );
}
