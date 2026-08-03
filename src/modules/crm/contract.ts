/**
 * Contract engine — the formal 12-page co-living license.
 *
 * The template holds {{placeholders}} filled from two sources:
 *   · Admin offer: room letter, duration, rent, payment window, deposit split,
 *     areas, room + kitchen inventory checklists.
 *   · Resident data: legal name, address, phone, ID type/number, DOB, ISS, EXP.
 * Pages are separated by <<<PAGE>>> so the UI renders "hoja por hoja".
 */

export interface ContractData {
  fecha_contrato?: string;
  nombre?: string; direccion?: string; telefono?: string;
  tipo_id?: string; documento?: string; dob?: string; iss?: string; exp?: string;
  hab?: string; renta?: string; ventana_pago?: string;
  deposito_total?: string; deposito_reserva?: string; deposito_saldo?: string;
  duracion?: string; fecha_inicio?: string; fecha_fin?: string;
  areas?: string; inventario_habitacion?: string; inventario_cocina?: string;
}

/** The default template (seed). Admin can edit it later; placeholders are {{key}}. */
export const DEFAULT_CONTRACT_TEMPLATE = `<<<PAGE>>>
# I. IDENTIFICACIÓN DE LAS PARTES
En Smyrna, Tennessee, a {{fecha_contrato}}, celebran el presente contrato sobre el inmueble ubicado en **116 Raspberry Lane – Smyrna, Tennessee 37167**.

**LICENSOR / PROPIETARIO**
Nombre: Leonela Martínez
Dirección: 116 Raspberry Lane, Smyrna, TN 37167

**LICENSEE / OCUPANTE**
Nombre: {{nombre}}
Dirección: {{direccion}}
Teléfono: {{telefono}}
Identificación válida en EE. UU.: {{tipo_id}}
Número de Licencia (DL No.): {{documento}}
Fecha de nacimiento (DOB): {{dob}}
Fecha de emisión (ISS): {{iss}}
Fecha de expiración (EXP): {{exp}}

El Ocupante declara haber presentado identificación válida y verificable. La entrega de información falsa constituye incumplimiento grave.

# II. NATURALEZA DEL CONTRATO Y MODELO DE OCUPACIÓN
El presente contrato NO constituye un arrendamiento residencial tradicional, sino una **licencia personal, limitada, revocable y condicionada de uso**, otorgada exclusivamente sobre una habitación específica dentro de una vivienda tipo co-living funcional.
Las partes reconocen expresamente que:
1. El Ocupante no adquiere derechos de tenencia, posesión, permanencia ni "leasehold" sobre la propiedad completa.
2. La habitación asignada se concede como licencia de uso (license), no como arrendamiento (lease).
3. Las áreas comunes se conceden únicamente como licencia de uso revocable, sujeta al cumplimiento estricto de este contrato.
4. Este modelo está orientado al orden, descanso, seguridad y convivencia funcional.

<<<PAGE>>>
# III. OBJETO DEL CONTRATO
1. Uso exclusivo, personal e individual de la **HABITACIÓN {{hab}}**.
2. Uso exclusivo de la **DESPENSA {{hab}}** (espacio asignado para alimentos y artículos personales).
3. Uso exclusivo de la **NEVERA {{hab}}** (espacio asignado para alimentos y artículos personales).
4. Uso exclusivo de un espacio asignado en la lavandería para almacenar sus productos personales de limpieza.
5. Uso compartido y condicionado de las áreas a las que el Ocupante tiene acceso:
{{areas}}
6. Tránsito por áreas comunes únicamente para acceso y uso autorizado, conforme a las reglas de este contrato.
No se concede ningún otro derecho distinto a los aquí expresamente descritos.

# IV. PROHIBICIÓN DE CESIÓN, SUBARRENDAMIENTO Y OCUPACIÓN POR TERCEROS
Queda estrictamente prohibido: ceder este contrato; subarrendar la habitación; prestar, compartir o permitir el uso de la habitación, despensa o nevera a terceros; permitir que otra persona resida, duerma o use la habitación aunque sea por una noche, incluso sin pago y aunque se trate de familiares. La habitación es para uso personal exclusivo del Ocupante. Cualquier infracción constituye incumplimiento grave y causal de terminación inmediata.

# VIGENCIA
El presente contrato tiene una duración de **{{duracion}}**, iniciando el **{{fecha_inicio}}** y terminando el **{{fecha_fin}}**.

<<<PAGE>>>
# V. INVENTARIO DE LA HABITACIÓN {{hab}} — CHECKLIST DE ENTREGA Y DEVOLUCIÓN
{{inventario_habitacion}}
Todos los bienes son propiedad exclusiva del Licensor. El Ocupante no puede retirar, reemplazar ni llevarse ningún bien del inventario. Daños, pérdidas o deterioros fuera del uso normal serán deducidos del depósito o cobrados por vía civil.

# VI. RENTA, DEPÓSITO Y PAGOS
**A. Renta.** Monto mensual: **USD {{renta}}**. La renta deberá pagarse entre el día {{ventana_pago}} de cada mes, sin excepción.
**B. Mora y penalidades.** Multa de USD $50.00 por cada día de mora. Las multas no se deducen del depósito y deben pagarse junto con la renta. Con cinco (5) días consecutivos de mora, el incumplimiento se considera grave y el Licensor podrá terminar el contrato de forma inmediata.
**C. Depósito de seguridad.** Monto total del depósito: **USD {{deposito_total}}**, pagado en dos partes:
· Depósito de reserva: **USD {{deposito_reserva}}**.
· Saldo del depósito: **USD {{deposito_saldo}}**, pagado el día de la mudanza junto con la renta.
El depósito NO constituye renta, NO puede usarse para pagar la renta y NO puede aplicarse a meses finales. Su único propósito es garantizar el cumplimiento del contrato y cubrir daños o reposiciones fuera del uso normal.

<<<PAGE>>>
# VIII. NORMAS DE USO DE COCINA
Horario de uso: la cocina solo podrá utilizarse hasta las 10:00 PM. Fuera de este horario no está permitido cocinar.
Utensilios personales asignados:
{{inventario_cocina}}
Normas: uso obligatorio del extractor al cocinar; uso exclusivo de sus utensilios; lavar, secar y guardar inmediatamente; no dejar objetos en el fregadero; dejar cocina, superficies y piso completamente limpios; prohibido almacenar alimentos fuera de su espacio asignado. El Ocupante usará exclusivamente su Despensa {{hab}} y su Nevera {{hab}}.

# IX. NORMAS DE USO DE BAÑO
El baño es compartido y debe dejarse limpio después de cada uso. Prohibido dejar ropa, artículos personales, residuos, cabellos o toallas mojadas. Los productos personales deben mantenerse ordenados en su área asignada.

# X. LAVANDERÍA
Uso permitido una (1) vez por semana. Prohibido dejar ropa dentro de la lavadora o secadora. El Ocupante tiene un espacio asignado para sus productos de limpieza, que debe mantener ordenado.

<<<PAGE>>>
# XI. ESTACIONAMIENTO
Se asigna un (1) espacio, si aplica. Prohibido bloquear accesos o dejar vehículos inoperantes. Cualquier derrame deberá limpiarse de inmediato.

# XII. SISTEMAS, MODIFICACIONES Y REPARACIONES
El Ocupante NO puede modificar la temperatura del aire/calefacción sin autorización, realizar reparaciones por su cuenta, taladrar o fijar objetos, instalar equipos sin autorización escrita, ni alterar cerraduras o dispositivos del inmueble.

# XIV. PROHIBICIÓN ABSOLUTA DE DROGAS Y ACTIVIDAD ILÍCITA
Queda estrictamente prohibido introducir, poseer, consumir, almacenar, distribuir o vender drogas o sustancias controladas, así como realizar cualquier actividad ilegal en la propiedad. El incumplimiento faculta al Licensor a terminar el contrato de inmediato, retener el depósito, notificar a las autoridades e iniciar acciones civiles, sin reembolso alguno.

# XV. VISITAS
Horario de visitas: 9:00 AM a 9:00 PM. Duración máxima: 5 horas. Pernoctación: máximo una (1) noche por mes calendario, con autorización previa.

<<<PAGE>>>
# XVI. CORRESPONDENCIA Y DIRECCIÓN
La dirección NO puede usarse para trámites migratorios, procesos judiciales, registros gubernamentales ni negocios. Solo para banco, teléfono y notificaciones personales básicas. La administración es la única responsable de retirar la correspondencia del mailbox principal.

# XVII. LIMPIEZA GENERAL
La administración realiza una limpieza general semanal de las áreas comunes y es responsable de mantenerlas limpias. El Ocupante mantiene su habitación y espacios exclusivos en orden y limpieza razonables.

# XIX. ACCESO, SEGURIDAD Y RESPONSABILIDAD
El Licensor podrá ingresar por emergencia, inspección razonable o mantenimiento. El Licensor no se responsabiliza por pertenencias personales del Ocupante. Existen cámaras solo en áreas comunes.

# XX. CONSENTIMIENTO DE CÁMARAS
El Ocupante consiente expresamente la existencia de cámaras de seguridad en áreas comunes (no en habitaciones ni baños), con fines de seguridad y soporte probatorio, y renuncia a reclamos de privacidad respecto de dichas áreas comunes.

<<<PAGE>>>
# XXVI. LEY APLICABLE
Este contrato se rige por las leyes del Estado de Tennessee, con jurisdicción en el Condado de Rutherford.

# XXVII. FIRMAS

**LICENSOR**
Nombre: Leonela Martínez
Firma: _______________________________
Fecha: {{fecha_contrato}}

**OCUPANTE**
Nombre: {{nombre}}
Firma electrónica: {{nombre}}
Fecha: {{fecha_contrato}}

El Ocupante declara haber leído y aceptado íntegramente este contrato, y firma electrónicamente con plena validez legal, equivalente a una firma manuscrita.`;

/** Fill {{placeholders}} in a template. Missing keys become an empty string. */
export function renderContract(template: string, data: ContractData): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, k) => {
    const v = (data as Record<string, string | undefined>)[k];
    return v == null || v === '' ? '—' : String(v);
  });
}

/** Render a checklist (from offer JSON) as markdown-ish checkbox lines. */
export function checklistText(items: { item: string; checked?: boolean; qty?: number | string }[]): string {
  if (!items || !items.length) return '—';
  return items.map(i => `${i.checked ? '☑' : '☐'} ${i.item}${i.qty ? ` (cantidad: ${i.qty})` : ''}`).join('\n');
}

/** Render an areas list (array of strings) as checkbox lines. */
export function areasText(areas: string[]): string {
  if (!areas || !areas.length) return '—';
  return areas.map(a => `☑ ${a}`).join('\n');
}

/** Split the merged contract into pages (by <<<PAGE>>>) → array of page strings. */
export function contractPages(merged: string): string[] {
  return merged.split('<<<PAGE>>>').map(p => p.trim()).filter(Boolean);
}

const CT = 'America/Chicago';
function fmtDate(d?: string | null): string {
  if (!d) return '—';
  const dt = new Date(typeof d === 'string' && d.length <= 10 ? d + 'T12:00:00Z' : d);
  if (isNaN(dt.getTime())) return String(d);
  return new Intl.DateTimeFormat('es-MX', { timeZone: CT, day: '2-digit', month: 'long', year: 'numeric' }).format(dt);
}
const money = (n: unknown) => (n == null || n === '' ? '—' : `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
const durLabel = (unit?: string | null, qty?: number | null) => {
  if (!qty) return '—';
  const u = unit === 'DAYS' ? (qty === 1 ? 'día' : 'días') : unit === 'YEARS' ? (qty === 1 ? 'año' : 'años') : (qty === 1 ? 'mes' : 'meses');
  return `${qty} ${u}`;
};

/** Build the merged contract HTML/markdown from a prospect row + the template. Used by admin (tenant) and public (system) contexts. */
export function generateContract(p: Record<string, unknown>, template: string, roomName?: string): string {
  const data: ContractData = {
    fecha_contrato: fmtDate(new Date().toISOString()),
    nombre: (p.legal_name as string) || `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim(),
    direccion: (p.legal_address as string) || (p.address as string) || '—',
    telefono: (p.phone as string) || '—',
    tipo_id: (p.id_type as string) || 'Identificación oficial',
    documento: (p.id_number as string) || '—',
    dob: fmtDate(p.dob as string),
    iss: fmtDate(p.id_iss_date as string),
    exp: fmtDate(p.id_exp_date as string),
    hab: (p.offer_room_letter as string) || (roomName as string) || 'asignada',
    renta: money(p.offer_rent),
    ventana_pago: (p.offer_payment_window as string) || (p.offer_payment_day ? `${p.offer_payment_day}` : '—'),
    deposito_total: money(p.offer_deposit),
    deposito_reserva: money(p.offer_deposit_reserva),
    deposito_saldo: money(p.offer_deposit_saldo),
    duracion: durLabel(p.offer_duration_unit as string, p.offer_duration_qty as number),
    fecha_inicio: fmtDate(p.offer_start_date as string),
    fecha_fin: fmtDate(p.offer_end_date as string),
    areas: areasText((p.offer_areas as string[]) || []),
    inventario_habitacion: checklistText((p.offer_room_inventory as { item: string; checked?: boolean; qty?: number }[]) || []),
    inventario_cocina: checklistText((p.offer_kitchen_inventory as { item: string; checked?: boolean; qty?: number }[]) || []),
  };
  return renderContract(template, data);
}
