/**
 * Shared email helpers for the application flow (cases A/A2/B/C/D,
 * cancellation, no-show rebooking, waitlist recontact).
 * All senders are fire-and-forget: a failed email never breaks the request.
 */

const FONT = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Arial,sans-serif`;

/** Plain-text alternative from HTML. A missing text/plain part is a strong spam signal. */
export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '$2 ($1)')
    .replace(/<\/(p|div|tr|h1|h2|h3|li)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&middot;/g, '·')
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    .split('\n').map(l => l.trim()).join('\n').trim();
}

export interface FlowSlot {
  id: string;
  slot_datetime: string;
  duration_min: number;
  notes?: string;
  room_name?: string;
}

export function formatSlotDate(datetimeStr: string): string {
  const date = new Date(datetimeStr);
  const tz = 'America/Chicago';
  const weekday = new Intl.DateTimeFormat('es-ES', { timeZone: tz, weekday: 'long' }).format(date);
  const day = new Intl.DateTimeFormat('es-ES', { timeZone: tz, day: 'numeric', month: 'long' }).format(date);
  const time = new Intl.DateTimeFormat('es-ES', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h12' }).format(date);
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} · ${time} · hora Central (CT)`;
}

const HEADER = `
<div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
  <img src="https://lolocoliving.com/images/lolo_logo_transparente.png" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
  <p style="font-family:${FONT};font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
</div>`;

export function wrapEmail(content: string): string {
  return `
<div style="font-family:${FONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);">
  ${HEADER}
  <div style="padding:28px 32px;">
    ${content}
  </div>
  <div style="background:#F5F5F7;padding:18px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
    <p style="font-size:12px;color:#AEAEB2;margin:0;">© 2026 LoLô Co-Living · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</div>`;
}

/** Public API base for one-click links in emails. */
export function apiBase(): string {
  return process.env.PUBLIC_API_URL ?? 'https://coliving-production.up.railway.app';
}

/** Public frontend base for prospect-facing pages (onboarding, etc.). */
export function appBase(): string {
  return process.env.PUBLIC_APP_URL ?? 'https://lolocoliving.com';
}

/** Onboarding URL for an approved prospect (token link in the approval email). */
export function onboardingUrl(token: string): string {
  return `${appBase()}/onboarding?token=${token}`;
}

/**
 * Approval email: tells the prospect their application was approved and links
 * them to the self-service onboarding page (create profile + pick move-in).
 */
export async function sendApprovalEmail(
  to: string,
  firstName: string,
  token: string,
  summary: { roomName?: string; rent?: number | null; paymentDay?: number | null; deposit?: number | null },
): Promise<void> {
  const url = onboardingUrl(token);
  const money = (n?: number | null) => (n == null ? null : `$${Number(n).toLocaleString('en-US')}`);
  const rows: string[] = [];
  if (summary.roomName) rows.push(`<tr><td style="padding:6px 0;color:#6E6E73;font-size:14px;">Habitación</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#1D1D1F;font-size:14px;">${summary.roomName}</td></tr>`);
  if (money(summary.rent)) rows.push(`<tr><td style="padding:6px 0;color:#6E6E73;font-size:14px;">Renta</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#1D1D1F;font-size:14px;">${money(summary.rent)}/mes</td></tr>`);
  if (summary.paymentDay) rows.push(`<tr><td style="padding:6px 0;color:#6E6E73;font-size:14px;">Día de pago</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#1D1D1F;font-size:14px;">día ${summary.paymentDay} de cada mes</td></tr>`);
  if (money(summary.deposit)) rows.push(`<tr><td style="padding:6px 0;color:#6E6E73;font-size:14px;">Depósito</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#1D1D1F;font-size:14px;">${money(summary.deposit)} · al mudarse (efectivo o transferencia)</td></tr>`);

  const html = wrapEmail(`
    <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">¡Felicidades, ${firstName}! 🎉</h1>
    <p style="font-size:15px;color:#1D1D1F;line-height:1.6;margin:0 0 16px;">Tu solicitud fue <strong>aprobada</strong>. Estás a un paso de mudarte a LoLô Co-Living.</p>
    ${rows.length ? `<table style="width:100%;border-collapse:collapse;margin:0 0 20px;border-top:1px solid rgba(0,0,0,0.06);border-bottom:1px solid rgba(0,0,0,0.06);">${rows.join('')}</table>` : ''}
    <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Para terminar, <strong style="color:#1D1D1F;">completa tu perfil y elige la fecha y hora de tu mudanza</strong> (hora Central):</p>
    <p style="text-align:center;margin:0 0 8px;"><a href="${url}" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;">Completar mi ingreso →</a></p>
    <p style="font-size:12px;color:#AEAEB2;margin:20px 0 0;text-align:center;">Si el botón no funciona, copia este enlace: ${url}</p>
    <p style="font-size:12px;color:#AEAEB2;margin:16px 0 0;">LoLô Co-Living · Smyrna, TN · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  `);
  await sendFlowEmail(to, '¡Aprobado! Completa tu ingreso a LoLô Co-Living', html);
}

/** Resident: their contract passed admin review and is ready to sign. */
export async function sendContractReadyEmail(to: string, firstName: string, token: string): Promise<void> {
  const url = onboardingUrl(token);
  const html = wrapEmail(`
    <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Tu contrato está listo, ${firstName}</h1>
    <p style="font-size:15px;color:#1D1D1F;line-height:1.6;margin:0 0 16px;">Revisamos tu información y tu contrato ya está aprobado. Solo falta que lo <strong>leas y lo firmes</strong> para completar tu ingreso.</p>
    <p style="text-align:center;margin:0 0 8px;"><a href="${url}" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;">Leer y firmar mi contrato →</a></p>
    <p style="font-size:12px;color:#AEAEB2;margin:20px 0 0;">LoLô Co-Living · Smyrna, TN · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  `);
  await sendFlowEmail(to, 'Tu contrato de LoLô está listo para firmar', html);
}

/** Admin: a prospect finished onboarding and their contract needs review. */
export async function sendAdminContractReviewEmail(prospectName: string): Promise<void> {
  const html = wrapEmail(`
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Contrato por revisar</h1>
    <p style="font-size:14px;color:#1D1D1F;line-height:1.6;margin:0 0 16px;"><strong>${prospectName}</strong> completó su información y documento. Su contrato está generado y espera tu revisión y aprobación.</p>
    <p style="text-align:center;margin:0 0 8px;"><a href="https://lolocoliving.com/admin/prospects" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;">Revisar contrato →</a></p>
  `);
  await sendAdminFlowEmail('Contrato por revisar: ' + prospectName, html);
}

/** Resident: OTP code to verify identity before signing. */
export async function sendOtpEmail(to: string, firstName: string, code: string): Promise<void> {
  const html = wrapEmail(`
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Tu código de verificación</h1>
    <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 12px;">Hola ${firstName}, usa este código para firmar tu contrato. Vence en 10 minutos.</p>
    <p style="text-align:center;font-size:38px;font-weight:800;letter-spacing:8px;color:#0071E3;margin:8px 0 16px;">${code}</p>
    <p style="font-size:12px;color:#AEAEB2;margin:16px 0 0;">Si no solicitaste esto, ignora este correo.</p>
  `);
  await sendFlowEmail(to, `Tu código LoLô: ${code}`, html);
}

/** One-click booking URL for a slot + prospect (used by email "Agendar" buttons). */
export function confirmUrl(slotId: string, prospectId: string): string {
  return `${apiBase()}/api/v1/visit-bookings/confirm?slot=${slotId}&prospect=${prospectId}`;
}

/**
 * Renders the slot list. When prospectId is given, each slot becomes a
 * one-click "Agendar" button; otherwise it's a plain list (reply-to-email).
 */
export function slotListHtml(slots: FlowSlot[], prospectId?: string): string {
  const rows = slots.map(s => {
    const label = formatSlotDate(s.slot_datetime);
    const dur = s.duration_min ? ` · ${s.duration_min} min` : '';
    const room = s.room_name ? ` · ${s.room_name}` : '';
    if (prospectId) {
      return `<div style="padding:12px 16px;border-bottom:1px solid rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <p style="font-size:14px;font-weight:600;color:#1D1D1F;margin:0;">📅 ${label}${dur}${room}</p>
        <a href="${confirmUrl(s.id, prospectId)}" style="display:inline-block;background:#0071E3;color:#fff;padding:8px 18px;border-radius:980px;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap;">Agendar</a>
      </div>`;
    }
    return `<div style="padding:12px 16px;border-bottom:1px solid rgba(0,0,0,0.06);">
      <p style="font-size:14px;font-weight:600;color:#1D1D1F;margin:0;">📅 ${label}${dur}${room}</p>
    </div>`;
  }).join('');
  return `<div style="border:1px solid rgba(0,0,0,0.08);border-radius:12px;overflow:hidden;margin:0 0 16px;">${rows}</div>`;
}

/** Send via Resend. Silently no-ops when RESEND_API_KEY is not configured. */
export async function sendFlowEmail(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) { console.error(`[flow-email] skipped "${subject}" — RESEND_API_KEY not set`); return; }
  if (!to)     { console.error(`[flow-email] skipped "${subject}" — no recipient`); return; }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
        to: [to],
        subject,
        html,
        text: stripHtml(html),
        reply_to: 'info@lolocoliving.com',
      }),
    });
    if (resp.ok) {
      console.log(`[flow-email] sent to ${to} — "${subject}"`);
    } else {
      console.error(`[flow-email] Resend rejected ${to} "${subject}" (HTTP ${resp.status}): ${await resp.text()}`);
    }
  } catch (err) {
    console.error(`[flow-email] send failed to ${to} "${subject}": ${(err as Error).message}`);
  }
}

export async function sendAdminFlowEmail(subject: string, html: string): Promise<void> {
  await sendFlowEmail(process.env.ADMIN_EMAIL ?? 'daniel.garrido.verde@gmail.com', subject, html);
}

/** Admin alert: qualified applicant arrived but there are no visit slots (case A2). */
export async function sendAdminNoSlotsAlert(prospectName: string, score: number): Promise<void> {
  const html = wrapEmail(`
    <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">⚠️ Sin horarios de visita</h2>
    <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">
      <b style="color:#1D1D1F;">${prospectName}</b> calificó (score ${score}/100) y hay habitaciones disponibles,
      pero <b style="color:#FF3B30;">no hay horarios de visita creados</b>. El aplicante quedó esperando.
    </p>
    <div style="text-align:center;margin:20px 0 4px;">
      <a href="https://lolocoliving.com/admin/prospects" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;">Crear horarios ahora →</a>
    </div>
  `);
  await sendAdminFlowEmail(`⚠️ Crea horarios: ${prospectName} calificó y espera visita`, html);
}

/** Rebooking email after a cancellation or no-show — includes remaining slots. */
export async function sendRebookEmail(
  email: string,
  firstName: string,
  slots: FlowSlot[],
  reason: 'CANCELLED' | 'NO_SHOW',
  prospectId?: string,
): Promise<void> {
  const intro = reason === 'CANCELLED'
    ? 'Tu visita fue cancelada. Si quieres, puedes elegir otro horario:'
    : 'No pudimos verte en tu visita agendada. Te ofrecemos una nueva oportunidad — elige otro horario:';
  const slotsSection = slots.length > 0
    ? `<p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 12px;">${intro} <strong style="color:#1D1D1F;">Toca "Agendar" en el horario que prefieres.</strong></p>${slotListHtml(slots, prospectId)}`
    : `<p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 0;">${intro.split('.')[0]}. En este momento no hay horarios disponibles — te contactaremos en cuanto abramos nuevos.</p>`;
  const html = wrapEmail(`
    <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">Hola ${firstName},</h2>
    ${slotsSection}
    <p style="margin-top:24px;font-size:12px;color:#AEAEB2;">El equipo de LoLô Co-Living — <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  `);
  await sendFlowEmail(email, reason === 'CANCELLED' ? 'Elige un nuevo horario — LoLô Co-Living' : 'Reagenda tu visita — LoLô Co-Living', html);
}

/** Waitlist recontact: a room opened up — invite prospect to book a visit. */
export async function sendWaitlistRecontactEmail(
  email: string,
  firstName: string,
  slots: FlowSlot[],
  prospectId?: string,
): Promise<void> {
  const slotsSection = slots.length > 0
    ? `<p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 12px;">Estos son los horarios disponibles para conocer el espacio. <strong style="color:#1D1D1F;">Toca "Agendar" en el que prefieres:</strong></p>${slotListHtml(slots, prospectId)}`
    : `<p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 0;">Escríbenos para coordinar tu visita.</p>`;
  const html = wrapEmail(`
    <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">¡Buenas noticias, ${firstName}!</h2>
    <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 4px;">Se liberó una habitación en LoLô Co-Living y tu perfil está en nuestra lista prioritaria. Nos encantaría mostrarte el espacio.</p>
    ${slotsSection}
    <p style="margin-top:24px;font-size:12px;color:#AEAEB2;">El equipo de LoLô Co-Living — <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  `);
  await sendFlowEmail(email, '¡Hay habitación disponible en LoLô! — Agenda tu visita', html);
}

/** New slots created: notify qualified applicants who never got to book (case A2 recovery). */
export async function sendNewSlotsEmail(
  email: string,
  firstName: string,
  slots: FlowSlot[],
  prospectId?: string,
): Promise<void> {
  if (slots.length === 0) return;
  const html = wrapEmail(`
    <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">Hola ${firstName},</h2>
    <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 4px;">Ya tenemos horarios disponibles para tu visita a LoLô Co-Living. <strong style="color:#1D1D1F;">Toca "Agendar" en el que prefieres:</strong></p>
    ${slotListHtml(slots, prospectId)}
    <p style="margin-top:24px;font-size:12px;color:#AEAEB2;">El equipo de LoLô Co-Living — <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  `);
  await sendFlowEmail(email, 'Ya puedes agendar tu visita — LoLô Co-Living', html);
}

/** Minimal standalone HTML result page (booking confirm / cancel links). */
export function resultPage(emoji: string, title: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LoLô Co-Living</title></head>
<body style="font-family:${FONT};background:#F5F5F7;margin:0;padding:40px 16px;">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:40px 32px;text-align:center;border:1px solid rgba(0,0,0,0.08);">
    <p style="font-size:44px;margin:0 0 12px;">${emoji}</p>
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">${title}</h1>
    <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0;">${message}</p>
    <p style="font-size:12px;color:#AEAEB2;margin:24px 0 0;">LoLô Co-Living · Smyrna, TN · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</body></html>`;
}

/** Minimal standalone HTML page returned by the public cancel-visit link. */
export function cancelResultPage(ok: boolean, message: string): string {
  return resultPage(ok ? '✅' : 'ℹ️', ok ? 'Visita cancelada' : 'Aviso', message);
}

/** Page shown after "Cambiar fecha" — the freed slot + a pick-a-new-time list. */
export function reschedulePage(firstName: string, slots: FlowSlot[], prospectId: string): string {
  const body = slots.length > 0
    ? `<p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 16px;">Tu hora anterior quedó liberada. Elige un nuevo horario:</p>${slotListHtml(slots, prospectId)}`
    : `<p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0;">Tu hora anterior quedó liberada. En este momento no hay otros horarios disponibles — te contactaremos apenas abramos nuevos.</p>`;
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LoLô Co-Living</title></head>
<body style="font-family:${FONT};background:#F5F5F7;margin:0;padding:40px 16px;">
  <div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:32px;border:1px solid rgba(0,0,0,0.08);">
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 6px;">Cambia tu horario, ${firstName}</h1>
    ${body}
    <p style="font-size:12px;color:#AEAEB2;margin:20px 0 0;text-align:center;">LoLô Co-Living · Smyrna, TN · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</body></html>`;
}
