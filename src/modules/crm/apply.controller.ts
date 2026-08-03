import { Body, Controller, Get, Ip, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/auth/roles.decorator';
import { SystemDatabaseService } from '../../common/database/system-database.service';
import { ApplyProspectDto } from './dto/apply-prospect.dto';
import { FraudService } from '../compliance/fraud.service';
import {
  sendAdminNoSlotsAlert,
  sendRebookEmail,
  sendAdminFlowEmail,
  sendFlowEmail,
  cancelResultPage,
  resultPage,
  reschedulePage,
  wrapEmail,
  confirmUrl,
  stripHtml,
  sendAdminContractReviewEmail,
  sendOtpEmail,
} from './flow-emails';
import { generateContract, DEFAULT_CONTRACT_TEMPLATE } from './contract';

/** Application flow scenario per the decision matrix. */
type FlowScenario = 'A' | 'A2' | 'B' | 'C' | 'D';

const MIN_RENT = 760;
const QUALIFY_THRESHOLD = 65;

interface ScoreResult {
  score: number;
  auto_discard: boolean;
  discard_reason: string | null;
  qualified: boolean;
  breakdown: Record<string, number>;
}

function computeScore(dto: ApplyProspectDto): ScoreResult {
  if (dto.children) return { score: 0, auto_discard: true, discard_reason: 'CHILDREN',  qualified: false, breakdown: {} };
  if (dto.pets)     return { score: 0, auto_discard: true, discard_reason: 'PETS',      qualified: false, breakdown: {} };
  if (dto.smoker)   return { score: 0, auto_discard: true, discard_reason: 'SMOKER',    qualified: false, breakdown: {} };

  const bk: Record<string, number> = {};

  bk.occupancy   = dto.occupancy_type === 'COUPLE' ? 10 : 20;
  const stable   = dto.employer && (dto.tenure_months ?? 0) >= 6;
  bk.employment  = stable ? 25 : dto.employer ? 15 : 5;
  const ratio    = dto.monthly_income ? dto.monthly_income / MIN_RENT : 0;
  bk.income      = ratio >= 3 ? 20 : ratio >= 2.5 ? 15 : ratio >= 2 ? 8 : 0;
  const dur      = dto.stay_duration_months ?? 0;
  bk.duration    = dur >= 12 ? 10 : dur >= 6 ? 7 : dur >= 3 ? 3 : 0;
  bk.arrival     = dto.visit_arrival_time === 'EVENING_REGULAR' ? 15 : dto.visit_arrival_time === 'VARIES' ? 5 : 0;
  bk.referral    = dto.referred_by_resident_id ? 10 : 0;

  const score = Math.min(100, Math.round(Object.values(bk).reduce((a, b) => a + b, 0)));
  return { score, auto_discard: false, discard_reason: null, qualified: score >= QUALIFY_THRESHOLD, breakdown: bk };
}

async function sendAdminEmail(prospect: Record<string, unknown>, scored: ScoreResult): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return; // silently skip until configured

  const scoreBar = '█'.repeat(Math.round((scored.score ?? 0) / 10)) + '░'.repeat(10 - Math.round((scored.score ?? 0) / 10));
  const statusLabel = scored.auto_discard
    ? `DESCARTADO (${scored.discard_reason})`
    : scored.qualified ? 'CALIFICADO — Ofrecer visita' : 'Lista de espera';

  const FONT = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Arial,sans-serif`;
  const scoreColor = scored.qualified ? '#3DAA6E' : scored.auto_discard ? '#FF3B30' : '#FF9500';
  const html = `
<div style="font-family:${FONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.06);">
  <div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
    <img src="https://lolocoliving.com/images/lolo_logo_transparente.png" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
    <p style="font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
  </div>
  <div style="padding:28px 32px;">
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Nueva aplicación</h1>
    <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;"><b style="color:#1D1D1F;">${prospect.first_name} ${prospect.last_name}</b> completó el formulario de aplicación.</p>
    <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;margin-bottom:16px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Email</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;">${prospect.email ?? '—'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Teléfono</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${prospect.phone ?? '—'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Empleador</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${prospect.employer ?? '—'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Ingreso/mes</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">$${prospect.monthly_income ?? '—'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Ocupación</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${prospect.occupancy_type ?? 'SINGLE'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Entrada deseada</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${prospect.desired_move_in ?? '—'}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Estadía</td><td style="padding:8px 0;font-size:14px;font-weight:500;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${prospect.stay_duration_months ?? '—'} meses</td></tr>
      </table>
    </div>
    <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;text-align:center;margin-bottom:8px;">
      <p style="font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">Score de compatibilidad</p>
      <p style="font-size:34px;font-weight:800;color:${scoreColor};margin:0;letter-spacing:-1px;">${scored.score}<span style="font-size:15px;font-weight:400;color:#AEAEB2;">/100</span></p>
      <p style="font-family:monospace;font-size:13px;letter-spacing:2px;color:${scoreColor};margin:6px 0 0;">${scoreBar}</p>
      <p style="font-size:13px;font-weight:700;color:${scoreColor};margin:8px 0 0;">${statusLabel}</p>
    </div>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="https://lolocoliving.com/admin/prospects" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;letter-spacing:-0.01em;">Ver en CRM →</a>
    </div>
  </div>
  <div style="background:#F5F5F7;padding:20px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
    <p style="font-size:12px;color:#AEAEB2;margin:0;line-height:1.6;">© 2026 LoLô Co-Living · 116 Raspberry Lane, Smyrna, TN 37167<br><a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</div>`;

  const adminTo = process.env.ADMIN_EMAIL ?? 'daniel.garrido.verde@gmail.com';
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
        to: [adminTo],
        subject: `Nueva aplicación: ${prospect.first_name} ${prospect.last_name} — Score ${scored.score}/100`,
        html,
        text: stripHtml(html),
        reply_to: 'info@lolocoliving.com',
      }),
    });
    if (resp.ok) {
      console.log(`[admin-email] sent to ${adminTo} — score ${scored.score}`);
    } else {
      console.error(`[admin-email] Resend rejected (HTTP ${resp.status}): ${await resp.text()}`);
    }
  } catch (err) {
    // Non-blocking — email failure never breaks the application submission
    console.error(`[admin-email] send failed: ${(err as Error).message}`);
  }
}

async function sendAdminSms(prospect: Record<string, unknown>, scored: ScoreResult): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_SMS_FROM;
  const toRaw = process.env.ADMIN_SMS_TO;
  if (!sid || !token || !from || !toRaw) return;

  const recipients = toRaw.split(',').map(n => n.trim()).filter(Boolean);
  const statusLabel = scored.auto_discard
    ? `Descartado (${scored.discard_reason})`
    : scored.qualified ? 'CALIFICADO' : 'Lista de espera';

  const body = `LoLô Co-Living: Nueva aplicación de ${prospect.first_name} ${prospect.last_name}. Score: ${scored.score}/100 (${statusLabel}). Revisa el CRM en lolocoliving.com/admin/prospects`;

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    await Promise.all(recipients.map(async to => {
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ From: from, To: to, Body: body }),
      });
      if (resp.ok) {
        console.log(`[admin-sms] queued to ${to} — score ${scored.score}`);
      } else {
        console.error(`[admin-sms] Twilio rejected ${to} (HTTP ${resp.status}): ${await resp.text()}`);
      }
    }));
  } catch (err) {
    // Non-blocking
    console.error(`[admin-sms] send failed: ${(err as Error).message}`);
  }
}

interface VisitSlot {
  id: string;
  slot_datetime: string;
  duration_min: number;
  notes?: string;
  room_name?: string;
}

function formatSlotDate(datetimeStr: string): string {
  const date = new Date(datetimeStr);
  const tz = 'America/Chicago';
  const weekday = new Intl.DateTimeFormat('es-ES', { timeZone: tz, weekday: 'long' }).format(date);
  const day = new Intl.DateTimeFormat('es-ES', { timeZone: tz, day: 'numeric', month: 'long' }).format(date);
  const time = new Intl.DateTimeFormat('es-ES', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h12' }).format(date);
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} · ${time} · hora Central (CT)`;
}

async function sendApplicantEmail(
  prospect: Record<string, unknown>,
  scored: ScoreResult,
  availableSlots: VisitSlot[] = [],
  scenario: FlowScenario = 'C',
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !prospect.email) return;

  const FONT = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Arial,sans-serif`;
  const HEADER = `
<div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
  <img src="https://lolocoliving.com/images/lolo_logo_transparente.png" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
  <p style="font-family:${FONT};font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
</div>`;

  const FOOTER = `<p style="margin-top:24px;font-size:12px;color:#AEAEB2;font-family:${FONT};">El equipo de LoLô Co-Living — <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>`;

  let subject: string;
  let bodyHtml: string;

  const WRAP = (content: string) => `
<div style="font-family:${FONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);">
  ${HEADER}
  <div style="padding:28px 32px;">
    ${content}
  </div>
  <div style="background:#F5F5F7;padding:18px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
    <p style="font-size:12px;color:#AEAEB2;margin:0;">© 2026 LoLô Co-Living · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</div>`;

  if (scenario === 'D' || scored.auto_discard) {
    // ── CASO D: auto-reject (niños/mascotas/fumador/fraude) ─────────────
    subject = 'Tu solicitud en LoLô Co-Living';
    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Hola ${prospect.first_name},</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">Gracias por tu interés en LoLô Co-Living. En este momento nuestros espacios están diseñados para un perfil específico que no se ajusta a tu situación actual.</p>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0;">Te deseamos mucho éxito en tu búsqueda de hogar.</p>
      ${FOOTER}
    `);

  } else if (scenario === 'A' && availableSlots.length > 0) {
    // ── CASO A: calificado + rooms + horarios ────────────────────────────
    subject = '¡Tu perfil encaja con LoLô! — Agenda tu visita';
    const slotRows = availableSlots.map(s => {
      const label = formatSlotDate(s.slot_datetime);
      const dur = s.duration_min ? ` · ${s.duration_min} min` : '';
      const room = s.room_name ? ` · ${s.room_name}` : '';
      const link = confirmUrl(s.id, String(prospect.id));
      return `<div style="padding:12px 16px;border-bottom:1px solid rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <p style="font-size:14px;font-weight:600;color:#1D1D1F;margin:0;">📅 ${label}${dur}${room}</p>
        <a href="${link}" style="display:inline-block;background:#0071E3;color:#fff;padding:8px 18px;border-radius:980px;font-size:13px;font-weight:600;text-decoration:none;white-space:nowrap;">Agendar</a>
      </div>`;
    }).join('');

    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">¡Hola ${prospect.first_name}!</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 4px;">Tu perfil encaja con LoLô Co-Living. Nos gustaría mostrarte la propiedad en persona.</p>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 12px;">Estos son los horarios disponibles para visitar el espacio. <strong style="color:#1D1D1F;">Toca "Agendar" en el horario que prefieres</strong> y tu visita queda confirmada:</p>
      <div style="border:1px solid rgba(0,0,0,0.08);border-radius:12px;overflow:hidden;margin:0 0 16px;">${slotRows}</div>
      <p style="font-size:12px;color:#AEAEB2;margin:0 0 16px;">Si ningún horario te conviene, escríbenos y buscamos una alternativa.</p>
      ${FOOTER}
    `);

  } else if (scenario === 'A2') {
    // ── CASO A2: calificado + rooms, pero SIN horarios creados ───────────
    subject = '¡Tu perfil encaja con LoLô! — Te contactamos para tu visita';
    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">¡Hola ${prospect.first_name}!</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">Tu perfil encaja con LoLô Co-Living y tenemos disponibilidad. Estamos coordinando los horarios de visita y <strong style="color:#1D1D1F;">te escribiremos muy pronto</strong> para agendar la tuya.</p>
      <div style="background:#E8F8EC;border-radius:10px;padding:14px 20px;border:1.5px solid rgba(52,199,89,0.2);text-align:center;">
        <p style="margin:0;font-size:14px;font-weight:600;color:#1A7A35;">✓ Perfil aprobado — visita en coordinación</p>
      </div>
      ${FOOTER}
    `);

  } else if (scenario === 'B') {
    // ── CASO B: calificado pero SIN habitaciones — waitlist prioritaria ──
    subject = 'Tu perfil encaja con LoLô — Lista prioritaria';
    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">¡Hola ${prospect.first_name}!</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">Tu perfil encaja con LoLô Co-Living. En este momento no tenemos habitaciones disponibles, pero <strong style="color:#1D1D1F;">quedaste en nuestra lista prioritaria</strong>.</p>
      <div style="background:#F5F5F7;border-radius:12px;padding:16px 20px;margin:0 0 12px;border-left:4px solid #0071E3;">
        <p style="font-size:13px;color:#6E6E73;margin:0;line-height:1.6;">En cuanto se libere una habitación te contactaremos de inmediato para agendar tu visita — antes que a nadie.</p>
      </div>
      ${FOOTER}
    `);

  } else {
    // ── CASO C: no califica — waitlist general (mensaje suave) ───────────
    subject = 'Recibimos tu solicitud — LoLô Co-Living';
    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Hola ${prospect.first_name},</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">Recibimos tu solicitud y la estamos revisando. Te contactaremos en cuanto tengamos disponibilidad que se ajuste a tu perfil.</p>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0;">Si tienes alguna pregunta, escríbenos a <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a>.</p>
      ${FOOTER}
    `);
  }

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
        to: [prospect.email as string],
        subject,
        html: bodyHtml,
      }),
    });
  } catch { /* non-blocking */ }
}

@Controller('api/v1')
export class ApplyController {
  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly fraud: FraudService,
  ) {}

  /** Public endpoint — no auth required. Rate-limited to 3 req/min per IP. */
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60_000 } })
  @Post('apply')
  async apply(@Body() dto: ApplyProspectDto) {
    const scored = computeScore(dto);

    // FRAUD CHECK: Detect re-applications with altered data
    const fraudCheck = await this.fraud.checkFraud(
      null,  // prospectId unknown yet
      dto.email ?? '',
      dto.phone ?? '',
      undefined,  // idNumber
      dto.company_id,  // Pass company_id for public endpoint
    );

    // If fraud detected, auto-reject
    let discard_reason: string | null = scored.discard_reason;
    if (!fraudCheck.passed) {
      discard_reason = fraudCheck.reason ?? null;
      scored.auto_discard = true;
    }

    const { prospect, availableSlots, scenario } = await this.sys.withSystemClient(async (client) => {
      // Condicionantes de la matriz: ¿hay habitaciones? ¿hay horarios?
      let roomsAvailable = 0;
      let slotRows: VisitSlot[] = [];
      if (!scored.auto_discard && scored.qualified) {
        const { rows: roomCount } = await client.query(
          `SELECT COUNT(*)::int AS n FROM rooms r
             JOIN properties p ON p.id = r.property_id
            WHERE p.company_id = $1 AND r.status = 'AVAILABLE'`,
          [dto.company_id],
        );
        roomsAvailable = roomCount[0]?.n ?? 0;

        if (roomsAvailable > 0) {
          const slotResult = await client.query(
            `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
               FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
              WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
              ORDER BY s.slot_datetime ASC LIMIT 5`,
            [dto.company_id],
          );
          slotRows = slotResult.rows;
        }
      }

      // Escenario según matriz: D > C > B > A2 > A
      const flowScenario: FlowScenario = scored.auto_discard ? 'D'
        : !scored.qualified ? 'C'
        : roomsAvailable === 0 ? 'B'
        : slotRows.length === 0 ? 'A2'
        : 'A';

      // Status en BD: D=REJECTED · B/C=WAITLIST · A/A2=NEW
      const status = flowScenario === 'D' ? 'REJECTED'
        : (flowScenario === 'B' || flowScenario === 'C') ? 'WAITLIST'
        : 'NEW';

      const { rows } = await client.query(
        `INSERT INTO prospects
           (company_id, first_name, last_name, email, phone, dob, address,
            employer, job_title, tenure_months, monthly_income,
            desired_move_in, stay_duration_months, move_reason,
            vehicle, plate, pets, smoker, source,
            children, occupancy_type, partner_name, partner_employer,
            income_type, visit_arrival_time, referred_by_resident_id,
            score, auto_discard, discard_reason, score_breakdown, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,
                 $20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31)
         RETURNING id, first_name, last_name, email, phone, employer,
                   monthly_income, occupancy_type, desired_move_in,
                   stay_duration_months, score, auto_discard, discard_reason, status, created_at`,
        [
          dto.company_id, dto.first_name, dto.last_name,
          dto.email ?? null, dto.phone ?? null, dto.dob ?? null,
          dto.address ?? null, dto.employer ?? null, dto.job_title ?? null,
          dto.tenure_months ?? null, dto.monthly_income ?? null,
          dto.desired_move_in ?? null, dto.stay_duration_months ?? null,
          dto.move_reason ?? null, dto.vehicle ?? null, dto.plate ?? null,
          dto.pets ?? false, dto.smoker ?? false, dto.source ?? 'ONLINE_FORM',
          dto.children ?? false, dto.occupancy_type ?? 'SINGLE',
          dto.partner_name ?? null, dto.partner_employer ?? null,
          dto.income_type ?? null, dto.visit_arrival_time ?? null,
          dto.referred_by_resident_id ?? null,
          scored.score, scored.auto_discard, discard_reason,
          JSON.stringify(scored.breakdown), status,
        ],
      );
      const prospectRow = rows[0];
      return { prospect: prospectRow, availableSlots: slotRows, scenario: flowScenario };
    });

    // Non-blocking notifications — email + SMS to admin, email to applicant
    sendAdminEmail(prospect, scored).catch(() => {});
    sendAdminSms(prospect, scored).catch(() => {});
    sendApplicantEmail(prospect, scored, availableSlots, scenario).catch(() => {});
    if (scenario === 'A2') {
      // Calificado + rooms pero SIN horarios → alerta urgente al admin
      sendAdminNoSlotsAlert(`${prospect.first_name} ${prospect.last_name}`, Number(prospect.score)).catch(() => {});
    }

    const MESSAGES: Record<FlowScenario, string> = {
      A:  'Tu perfil encaja con LoLô. Revisa tu email — te enviamos los horarios disponibles para tu visita.',
      A2: 'Tu perfil encaja con LoLô. Te contactaremos muy pronto para coordinar tu visita.',
      B:  'Tu perfil encaja con LoLô. No hay habitaciones disponibles ahora, pero estás en nuestra lista prioritaria.',
      C:  'Hemos recibido tu solicitud. Te contactaremos cuando tengamos disponibilidad.',
      D:  'Gracias por tu interés. En este momento no contamos con espacios que se ajusten a tu perfil.',
    };

    return {
      id: prospect.id,
      status: prospect.status,
      score: prospect.score,
      qualified: scored.qualified,
      auto_discard: scored.auto_discard,
      discard_reason: scored.discard_reason,
      scenario,
      message: MESSAGES[scenario],
      created_at: prospect.created_at,
    };
  }

  /** Public endpoint — returns the default company id for the apply form */
  @Public()
  @Get('company/default')
  async defaultCompany() {
    return this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, name FROM companies ORDER BY created_at ASC LIMIT 1`,
      );
      return rows[0] ?? null;
    });
  }

  /** Public endpoint — applicant confirms a specific visit slot */
  @Public()
  @Throttle({ short: { limit: 5, ttl: 60_000 } })
  @Post('visit-slots/:slotId/confirm')
  async confirmSlot(
    @Param('slotId') slotId: string,
    @Body() body: { prospect_id: string; prospect_name: string; prospect_email: string },
  ) {
    const { slot, booking } = await this.sys.withSystemClient(async (client) => {
      // Get slot details first
      const { rows: slotRows } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, s.status,
                r.name AS room_name, s.company_id
           FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
          WHERE s.id = $1`,
        [slotId],
      );
      if (!slotRows.length) throw new Error('Slot not found');
      const slot = slotRows[0];
      if (slot.status !== 'AVAILABLE') throw new Error('Slot no longer available');

      // Insert booking
      const { rows: bRows } = await client.query(
        `INSERT INTO slot_bookings (slot_id, prospect_id, status, confirmed_at)
         VALUES ($1, $2, 'CONFIRMED', now())
         ON CONFLICT (slot_id, prospect_id) DO UPDATE SET status='CONFIRMED', confirmed_at=now(), cancelled_at=NULL
         RETURNING id, confirmed_at, cancel_token`,
        [slotId, body.prospect_id],
      );

      // Prospect avanza en el pipeline: visita agendada
      await client.query(
        `UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1 AND status IN ('NEW','WAITLIST')`,
        [body.prospect_id],
      );

      return { slot, booking: bRows[0] };
    });

    const apiBase = process.env.PUBLIC_API_URL ?? 'https://coliving-production.up.railway.app';
    const cancelUrl = `${apiBase}/api/v1/visit-bookings/cancel?token=${booking.cancel_token}`;
    const rescheduleUrl = `${apiBase}/api/v1/visit-bookings/reschedule?token=${booking.cancel_token}`;

    const slotLabel = formatSlotDate(slot.slot_datetime);

    // Email to admin
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      const EFONT = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Arial,sans-serif`;
      const adminHtml = `
<div style="font-family:${EFONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.06);">
  <div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
    <img src="https://lolocoliving.com/images/lolo_logo_transparente.png" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
    <p style="font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
  </div>
  <div style="padding:28px 32px;">
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Visita confirmada</h1>
    <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;"><b style="color:#1D1D1F;">${body.prospect_name}</b> ha confirmado su visita.</p>
    <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;margin-bottom:16px;">
      <p style="font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">Detalle de la visita</p>
      <p style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">${slotLabel}</p>
      <p style="font-size:14px;color:#6E6E73;margin:0;">${slot.duration_min} min${slot.room_name ? ` · ${slot.room_name}` : ''}</p>
      <p style="font-size:13px;color:#6E6E73;margin:12px 0 0;">Solicitante: <b style="color:#1D1D1F;">${body.prospect_email}</b></p>
    </div>
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="https://lolocoliving.com/admin/prospects" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;letter-spacing:-0.01em;">Ver en CRM →</a>
    </div>
  </div>
  <div style="background:#F5F5F7;padding:20px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
    <p style="font-size:12px;color:#AEAEB2;margin:0;line-height:1.6;">© 2026 LoLô Co-Living · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</div>`;
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
          to: [process.env.ADMIN_EMAIL ?? 'daniel.garrido.verde@gmail.com'],
          subject: `✅ Visita confirmada: ${body.prospect_name} — ${slotLabel}`,
          html: adminHtml,
        }),
      }).catch(() => {});

      // Confirmation email to applicant
      if (body.prospect_email) {
        const applicantHtml = `
<div style="font-family:${EFONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.06);">
  <div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
    <img src="https://lolocoliving.com/images/lolo_logo_transparente.png" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
    <p style="font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
  </div>
  <div style="padding:28px 32px;">
    <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">¡Tu visita está confirmada!</h1>
    <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 20px;">Hola ${body.prospect_name.split(' ')[0]}, nos vemos pronto. Aquí están los detalles:</p>
    <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;margin-bottom:16px;">
      <p style="font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 8px;">Tu visita</p>
      <p style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">${slotLabel}</p>
      <p style="font-size:14px;color:#6E6E73;margin:0;">${slot.duration_min} minutos${slot.room_name ? ` · ${slot.room_name}` : ''}</p>
      <p style="font-size:13px;color:#1D1D1F;margin:12px 0 0;font-weight:500;">116 Raspberry Lane, Smyrna, TN 37167</p>
    </div>
    <div style="background:#E8F8EC;border-radius:10px;padding:14px 20px;border:1.5px solid rgba(52,199,89,0.2);text-align:center;">
      <p style="margin:0;font-size:14px;font-weight:600;color:#1A7A35;">✓ Reserva activa — te esperamos</p>
    </div>
    <div style="text-align:center;margin:16px 0 4px;">
      <a href="${rescheduleUrl}" style="display:inline-block;background:#0071E3;color:#fff;padding:11px 26px;border-radius:980px;font-size:14px;font-weight:600;text-decoration:none;margin:0 4px 8px;">Cambiar fecha</a>
      <a href="${cancelUrl}" style="display:inline-block;background:#F5F5F7;color:#6E6E73;padding:11px 26px;border-radius:980px;font-size:14px;font-weight:600;text-decoration:none;margin:0 4px 8px;">Cancelar visita</a>
    </div>
  </div>
  <div style="background:#F5F5F7;padding:20px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
    <p style="font-size:12px;color:#AEAEB2;margin:0;line-height:1.6;">© 2026 LoLô Co-Living · <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a></p>
  </div>
</div>`;
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
            to: [body.prospect_email],
            subject: `✅ Tu visita en LoLô está confirmada — ${slotLabel}`,
            html: applicantHtml,
          }),
        }).catch(() => {});
      }
    }

    return {
      booking_id: booking.id,
      confirmed_at: booking.confirmed_at,
      slot_datetime: slot.slot_datetime,
      slot_label: slotLabel,
      duration_min: slot.duration_min,
      room_name: slot.room_name,
    };
  }

  /**
   * Public endpoint — applicant cancels their visit via the email link.
   * Frees the slot (trigger recounts), returns prospect to NEW, and emails
   * remaining slots so they can rebook. Idempotent.
   */
  @Public()
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @Get('visit-bookings/cancel')
  async cancelBooking(@Query('token') token: string, @Res() res: Response) {
    if (!token) {
      res.status(400).type('html').send(cancelResultPage(false, 'Enlace inválido. Escríbenos a info@lolocoliving.com para cancelar tu visita.'));
      return;
    }

    let outcome: { ok: boolean; message: string };
    let notify: { email: string; firstName: string; fullName: string; slotLabel: string; slots: VisitSlot[]; prospectId: string } | null = null;

    try {
      const result = await this.sys.withSystemClient(async (client) => {
        const { rows } = await client.query(
          `SELECT sb.id, sb.status, sb.prospect_id, s.slot_datetime, s.company_id,
                  p.first_name, p.last_name, p.email
             FROM slot_bookings sb
             JOIN visit_slots s ON s.id = sb.slot_id
             JOIN prospects p   ON p.id = sb.prospect_id
            WHERE sb.cancel_token = $1`,
          [token],
        );
        if (!rows.length) return { ok: false as const, message: 'Este enlace no corresponde a ninguna reserva. Escríbenos a info@lolocoliving.com.' };
        const bk = rows[0];
        if (bk.status === 'CANCELLED') return { ok: true as const, message: 'Tu visita ya estaba cancelada. Revisa tu email — te enviamos los horarios disponibles para reagendar.' };
        if (bk.status === 'COMPLETED') return { ok: false as const, message: 'Esta visita ya fue realizada, no es posible cancelarla.' };

        await client.query(
          `UPDATE slot_bookings SET status='CANCELLED', cancelled_at=now() WHERE id=$1`,
          [bk.id],
        );
        // Vuelve al pipeline para poder reagendar
        await client.query(
          `UPDATE prospects SET status='NEW' WHERE id=$1 AND status='APPROVED_FOR_VISIT'`,
          [bk.prospect_id],
        );
        // Horarios restantes para el email de reagenda
        const { rows: slots } = await client.query(
          `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
             FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
            WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
            ORDER BY s.slot_datetime ASC LIMIT 5`,
          [bk.company_id],
        );
        return {
          ok: true as const,
          message: 'Tu visita fue cancelada y el horario quedó liberado. Te enviamos un email con los horarios disponibles para reagendar.',
          bk, slots,
        };
      });

      outcome = { ok: result.ok, message: result.message };
      if (result.ok && 'bk' in result && result.bk) {
        notify = {
          email: result.bk.email,
          firstName: result.bk.first_name,
          fullName: `${result.bk.first_name} ${result.bk.last_name}`,
          slotLabel: formatSlotDate(result.bk.slot_datetime),
          slots: result.slots ?? [],
          prospectId: result.bk.prospect_id,
        };
      }
    } catch {
      outcome = { ok: false, message: 'Ocurrió un error al cancelar. Escríbenos a info@lolocoliving.com y lo resolvemos.' };
    }

    // Non-blocking: rebook email al prospect + aviso al admin
    if (notify) {
      sendRebookEmail(notify.email, notify.firstName, notify.slots, 'CANCELLED', notify.prospectId).catch(() => {});
      sendAdminFlowEmail(
        `Visita cancelada: ${notify.fullName} — ${notify.slotLabel}`,
        wrapEmail(`
          <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Visita cancelada</h2>
          <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0;"><b style="color:#1D1D1F;">${notify.fullName}</b> canceló su visita del <b style="color:#1D1D1F;">${notify.slotLabel}</b>. El horario quedó liberado y se le ofrecieron los horarios restantes.</p>
        `),
      ).catch(() => {});
    }

    res.status(outcome.ok ? 200 : 404).type('html').send(cancelResultPage(outcome.ok, outcome.message));
  }

  /**
   * Public endpoint — "Cambiar fecha" from the confirmation email.
   * GET /visit-bookings/reschedule?token=<cancel_token>
   * Frees the current booking and shows a page to pick a new time in one step.
   */
  @Public()
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @Get('visit-bookings/reschedule')
  async reschedule(@Query('token') token: string, @Res() res: Response) {
    if (!token) {
      res.status(400).type('html').send(resultPage('ℹ️', 'Enlace inválido', 'Escríbenos a info@lolocoliving.com para cambiar tu visita.'));
      return;
    }
    try {
      const result = await this.sys.withSystemClient(async (client) => {
        const { rows } = await client.query(
          `SELECT sb.id, sb.status, sb.prospect_id, s.company_id, p.first_name
             FROM slot_bookings sb
             JOIN visit_slots s ON s.id = sb.slot_id
             JOIN prospects p   ON p.id = sb.prospect_id
            WHERE sb.cancel_token = $1`,
          [token],
        );
        if (!rows.length) return { firstName: '', slots: [] as VisitSlot[], prospectId: '', ok: false, done: false };
        const bk = rows[0];
        // A completed visit can't be rescheduled.
        if (bk.status === 'COMPLETED') {
          return { firstName: bk.first_name, slots: [] as VisitSlot[], prospectId: bk.prospect_id, ok: true, done: true };
        }
        // Free the current booking (self-reschedule → the old time is released)
        if (bk.status === 'CONFIRMED') {
          await client.query(`UPDATE slot_bookings SET status='CANCELLED', cancelled_at=now() WHERE id=$1`, [bk.id]);
          await client.query(`UPDATE prospects SET status='NEW' WHERE id=$1 AND status='APPROVED_FOR_VISIT'`, [bk.prospect_id]);
        }
        const { rows: slots } = await client.query(
          `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
             FROM visit_slots s JOIN rooms r ON r.id = s.room_id
            WHERE s.company_id=$1 AND s.status='AVAILABLE' AND r.status='AVAILABLE' AND s.slot_datetime >= now()
            ORDER BY s.slot_datetime ASC LIMIT 8`,
          [bk.company_id],
        );
        return { firstName: bk.first_name, slots, prospectId: bk.prospect_id, ok: true, done: false };
      });
      if (!result.ok) {
        res.status(404).type('html').send(resultPage('ℹ️', 'No encontrado', 'Este enlace no corresponde a ninguna reserva. Escríbenos a info@lolocoliving.com.'));
        return;
      }
      if (result.done) {
        res.status(200).type('html').send(resultPage('✅', 'Visita ya realizada', 'Esta visita ya fue realizada, no es posible cambiarla. Si necesitas algo, escríbenos a info@lolocoliving.com.'));
        return;
      }
      res.status(200).type('html').send(reschedulePage(result.firstName, result.slots as unknown as import('./flow-emails').FlowSlot[], result.prospectId));
    } catch {
      res.status(500).type('html').send(resultPage('ℹ️', 'Error', 'Ocurrió un error. Escríbenos a info@lolocoliving.com y lo resolvemos.'));
    }
  }

  /**
   * Public endpoint — one-click booking from an email "Agendar" button.
   * GET /visit-bookings/confirm?slot=<slotId>&prospect=<prospectId>
   * Books the slot for the prospect and returns a confirmation HTML page.
   */
  @Public()
  @Throttle({ short: { limit: 10, ttl: 60_000 } })
  @Get('visit-bookings/confirm')
  async confirmFromEmail(
    @Query('slot') slotId: string,
    @Query('prospect') prospectId: string,
    @Res() res: Response,
  ) {
    if (!slotId || !prospectId) {
      res.status(400).type('html').send(resultPage('ℹ️', 'Enlace inválido', 'No pudimos procesar tu solicitud. Escríbenos a info@lolocoliving.com.'));
      return;
    }

    let page: { code: number; emoji: string; title: string; message: string };
    let confirmed: { email: string; firstName: string; fullName: string; slotLabel: string; roomName?: string; durationMin: number; cancelToken: string } | null = null;

    try {
      const result = await this.sys.withSystemClient(async (client) => {
        // Validate the prospect exists in a company.
        const { rows: pRows } = await client.query(
          `SELECT id, company_id, first_name, last_name, email FROM prospects WHERE id=$1 AND deleted_at IS NULL`,
          [prospectId],
        );
        if (!pRows.length) {
          return { code: 404, emoji: 'ℹ️', title: 'No encontrado', message: 'No pudimos identificar tu solicitud. Escríbenos a info@lolocoliving.com.' };
        }
        const prospect = pRows[0];

        // Lock the slot row so two people can't grab the same time at once.
        const { rows } = await client.query(
          `SELECT s.id AS slot_id, s.slot_datetime, s.duration_min, s.status AS slot_status,
                  s.company_id, s.max_bookings, r.name AS room_name, r.status AS room_status
             FROM visit_slots s
             JOIN rooms r ON r.id = s.room_id
            WHERE s.id = $1
            FOR UPDATE OF s`,
          [slotId],
        );
        if (!rows.length || rows[0].company_id !== prospect.company_id) {
          return { code: 404, emoji: 'ℹ️', title: 'No encontrado', message: 'Este horario ya no existe. Revisa tu email por si te enviamos nuevas opciones.' };
        }
        const row = rows[0];

        // Already CONFIRMED by this prospect on this slot? Idempotent success.
        const { rows: mine } = await client.query(
          `SELECT status FROM slot_bookings WHERE slot_id=$1 AND prospect_id=$2`,
          [slotId, prospectId],
        );
        if (mine[0]?.status === 'CONFIRMED') {
          return { code: 200, emoji: '✅', title: '¡Visita ya confirmada!', message: `Tu visita para el ${formatSlotDate(row.slot_datetime)} ya estaba agendada. Te esperamos.` };
        }

        // Slot must be available, room available, and in the future.
        if (row.room_status !== 'AVAILABLE' || new Date(row.slot_datetime) < new Date()) {
          return { code: 409, emoji: 'ℹ️', title: 'Horario no disponible', message: 'Ese horario ya no está disponible o ya pasó. Revisa tu email — te enviamos las opciones actualizadas.' };
        }
        // Capacity check (fresh count of confirmed bookings under the lock).
        const { rows: cnt } = await client.query(
          `SELECT COUNT(*)::int AS n FROM slot_bookings WHERE slot_id=$1 AND status='CONFIRMED'`,
          [slotId],
        );
        if (cnt[0].n >= (row.max_bookings ?? 1)) {
          return { code: 409, emoji: 'ℹ️', title: 'Horario ocupado', message: 'Ese horario acaba de ocuparse. Revisa tu email — te enviamos las opciones actualizadas.' };
        }

        // One active visit per prospect: release any OTHER confirmed booking.
        await client.query(
          `UPDATE slot_bookings SET status='CANCELLED', cancelled_at=now()
            WHERE prospect_id=$1 AND slot_id <> $2 AND status='CONFIRMED'`,
          [prospectId, slotId],
        );

        // Book it.
        const { rows: bRows } = await client.query(
          `INSERT INTO slot_bookings (slot_id, prospect_id, status, confirmed_at)
           VALUES ($1, $2, 'CONFIRMED', now())
           ON CONFLICT (slot_id, prospect_id) DO UPDATE SET status='CONFIRMED', confirmed_at=now(), cancelled_at=NULL
           RETURNING cancel_token`,
          [slotId, prospectId],
        );
        await client.query(
          `UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1 AND status IN ('NEW','WAITLIST')`,
          [prospectId],
        );
        row.email = prospect.email; row.first_name = prospect.first_name; row.last_name = prospect.last_name;
        return {
          code: 200, emoji: '✅', title: '¡Visita confirmada!',
          message: `Te esperamos el ${formatSlotDate(row.slot_datetime)}. Te enviamos los detalles por email.`,
          booked: {
            email: row.email, firstName: row.first_name, fullName: `${row.first_name} ${row.last_name}`,
            slotLabel: formatSlotDate(row.slot_datetime), roomName: row.room_name, durationMin: row.duration_min,
            cancelToken: bRows[0].cancel_token,
          },
        };
      });

      page = { code: result.code, emoji: result.emoji, title: result.title, message: result.message };
      if ('booked' in result && result.booked) confirmed = result.booked;
    } catch {
      page = { code: 500, emoji: 'ℹ️', title: 'Error', message: 'Ocurrió un error al agendar. Escríbenos a info@lolocoliving.com y lo resolvemos.' };
    }

    // Non-blocking: confirmation email to applicant + notice to admin
    if (confirmed) {
      const base = process.env.PUBLIC_API_URL ?? 'https://coliving-production.up.railway.app';
      const cancelLink = `${base}/api/v1/visit-bookings/cancel?token=${confirmed.cancelToken}`;
      const rescheduleLink = `${base}/api/v1/visit-bookings/reschedule?token=${confirmed.cancelToken}`;
      sendFlowEmail(
        confirmed.email,
        `✅ Tu visita en LoLô está confirmada — ${confirmed.slotLabel}`,
        wrapEmail(`
          <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">¡Tu visita está confirmada!</h2>
          <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 16px;">Hola ${confirmed.firstName}, nos vemos pronto. Aquí están los detalles:</p>
          <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;margin-bottom:16px;">
            <p style="font-size:18px;font-weight:700;color:#1D1D1F;margin:0 0 4px;">${confirmed.slotLabel}</p>
            <p style="font-size:14px;color:#6E6E73;margin:0;">${confirmed.durationMin} minutos${confirmed.roomName ? ` · Hab. ${confirmed.roomName}` : ''}</p>
            <p style="font-size:13px;color:#1D1D1F;margin:12px 0 0;font-weight:500;">116 Raspberry Lane, Smyrna, TN 37167</p>
          </div>
          <div style="text-align:center;margin:4px 0 4px;">
            <a href="${rescheduleLink}" style="display:inline-block;background:#0071E3;color:#fff;padding:11px 26px;border-radius:980px;font-size:14px;font-weight:600;text-decoration:none;margin:0 4px 8px;">Cambiar fecha</a>
            <a href="${cancelLink}" style="display:inline-block;background:#F5F5F7;color:#6E6E73;padding:11px 26px;border-radius:980px;font-size:14px;font-weight:600;text-decoration:none;margin:0 4px 8px;">Cancelar visita</a>
          </div>
        `),
      ).catch(() => {});
      sendAdminFlowEmail(
        `✅ Visita agendada: ${confirmed.fullName} — ${confirmed.slotLabel}`,
        wrapEmail(`
          <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Visita agendada</h2>
          <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0;"><b style="color:#1D1D1F;">${confirmed.fullName}</b> agendó su visita: <b style="color:#1D1D1F;">${confirmed.slotLabel}</b>${confirmed.roomName ? ` · Hab. ${confirmed.roomName}` : ''}.</p>
        `),
      ).catch(() => {});
    }

    res.status(page.code).type('html').send(resultPage(page.emoji, page.title, page.message));
  }

  /** Public endpoint — returns available visit slots for a company */
  @Public()
  @Get('visit-slots/public')
  async publicSlots(
    @Query('company_id') companyId: string,
    @Query('room_id') roomId?: string,
  ) {
    if (!companyId) return [];
    return this.sys.withSystemClient(async (client) => {
      const params: unknown[] = [companyId];
      let where = `s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()`;
      if (roomId) { params.push(roomId); where += ` AND s.room_id=$${params.length}`; }
      const { rows } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, r.name AS room_name
           FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
          WHERE ${where} ORDER BY s.slot_datetime ASC LIMIT 20`,
        params,
      );
      return rows;
    });
  }

  // ── Onboarding (public, token-based) ────────────────────────────────

  /** Public: fetch the offer + contract state for the onboarding page. */
  @Public()
  @Get('onboarding/offer')
  async onboardingOffer(@Query('token') token: string) {
    if (!token) return { error: 'invalid' };
    return this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT p.*, r.name AS room_name FROM prospects p
           LEFT JOIN rooms r ON r.id = p.offer_room_id
          WHERE p.onboarding_token=$1 AND p.deleted_at IS NULL`,
        [token],
      );
      if (!rows.length) return { error: 'not_found' };
      const p = rows[0];
      const { rows: slots } = await client.query(
        `SELECT id, slot_datetime FROM move_in_slots
          WHERE prospect_id=$1 AND status IN ('AVAILABLE','CHOSEN') ORDER BY slot_datetime ASC`,
        [p.id],
      );
      return {
        firstName: p.first_name, lastName: p.last_name, email: p.email, phone: p.phone, status: p.status,
        offer: {
          roomName: p.room_name, roomLetter: p.offer_room_letter,
          rent: p.offer_rent, paymentDay: p.offer_payment_day, paymentWindow: p.offer_payment_window,
          deposit: p.offer_deposit, depositReserva: p.offer_deposit_reserva, depositSaldo: p.offer_deposit_saldo,
          durationUnit: p.offer_duration_unit, durationQty: p.offer_duration_qty,
          startDate: p.offer_start_date, endDate: p.offer_end_date,
          areas: p.offer_areas, notes: p.offer_notes,
        },
        slots,
        alreadySubmitted: !!p.onboarding_submitted_at,
        contractStatus: p.contract_status,          // null | PENDING_REVIEW | APPROVED | SIGNED
        contractHtml: p.contract_status === 'APPROVED' || p.contract_status === 'SIGNED' ? p.contract_html : null,
        emailMasked: p.email ? p.email.replace(/(.).*(@.*)/, '$1***$2') : null,
        chosenMoveIn: p.move_in_datetime,
      };
    });
  }

  /** Public STEP A: resident submits personal data + document → contract generated → admin review. */
  @Public()
  @Post('onboarding/submit')
  async onboardingSubmit(
    @Query('token') token: string,
    @Body() dto: {
      pin?: string; dob?: string; phone?: string;
      legal_name?: string; legal_address?: string; id_type?: string; id_number?: string;
      id_iss_date?: string; id_exp_date?: string;
      vehicle?: string; plate?: string; vehicle_color?: string;
      photo_url?: string; id_document_url?: string;
      emergency_name?: string; emergency_phone?: string;
      move_in_slot_id?: string;
    },
  ) {
    if (!token) return { ok: false, error: 'invalid' };

    // Validaciones de formato: cortan la aceptación silenciosa de datos vacíos o
    // basura. No verifican identidad real (eso es el candado manual del admin),
    // pero obligan a que los campos mínimos vengan completos y con sentido.
    const invalidFields: string[] = [];
    const clean = (v?: string) => (v ?? '').trim();
    if (clean(dto.legal_name).length < 3) invalidFields.push('legal_name');
    if (clean(dto.legal_address).length < 8) invalidFields.push('legal_address');
    if (clean(dto.id_number).replace(/[\s-]/g, '').length < 5) invalidFields.push('id_number');
    if (!clean(dto.id_document_url)) invalidFields.push('id_document_url');
    // El documento subido debe ser una imagen o PDF (no un enlace cualquiera).
    if (clean(dto.id_document_url) && !/\.(jpe?g|png|heic|webp|pdf)(\?|$)/i.test(clean(dto.id_document_url)) && !clean(dto.id_document_url).startsWith('data:image/') && !clean(dto.id_document_url).startsWith('data:application/pdf')) {
      invalidFields.push('id_document_format');
    }
    if (invalidFields.length) {
      return { ok: false, error: 'validation', fields: invalidFields };
    }

    return this.sys.withSystemClient(async (client) => {
      const { rows: pr } = await client.query(
        `SELECT id, company_id FROM prospects WHERE onboarding_token=$1 AND deleted_at IS NULL`, [token]);
      if (!pr.length) return { ok: false, error: 'not_found' };
      const pid = pr[0].id, companyId = pr[0].company_id;

      let moveInDatetime: string | null = null;
      if (dto.move_in_slot_id) {
        const { rows: s } = await client.query(
          `SELECT slot_datetime FROM move_in_slots WHERE id=$1 AND prospect_id=$2`, [dto.move_in_slot_id, pid]);
        if (s.length) {
          moveInDatetime = s[0].slot_datetime;
          await client.query(`UPDATE move_in_slots SET status='AVAILABLE' WHERE prospect_id=$1`, [pid]);
          await client.query(`UPDATE move_in_slots SET status='CHOSEN' WHERE id=$1`, [dto.move_in_slot_id]);
        }
      }

      const { rows: updated } = await client.query(
        `UPDATE prospects SET
           onboarding_pin=COALESCE($2,onboarding_pin), dob=COALESCE($3,dob), phone=COALESCE($4,phone),
           legal_name=COALESCE($5,legal_name), legal_address=COALESCE($6,legal_address),
           id_type=COALESCE($7,id_type), id_number=COALESCE($8,id_number),
           id_iss_date=COALESCE($9,id_iss_date), id_exp_date=COALESCE($10,id_exp_date),
           vehicle=COALESCE($11,vehicle), plate=COALESCE($12,plate), vehicle_color=COALESCE($13,vehicle_color),
           photo_url=COALESCE($14,photo_url), id_document_url=COALESCE($15,id_document_url),
           emergency_name=COALESCE($16,emergency_name), emergency_phone=COALESCE($17,emergency_phone),
           move_in_slot_id=COALESCE($18,move_in_slot_id), move_in_datetime=COALESCE($19,move_in_datetime),
           onboarding_submitted_at=now(), contract_status='PENDING_REVIEW'
         WHERE id=$1
         RETURNING *`,
        [pid, dto.pin ?? null, dto.dob ?? null, dto.phone ?? null,
         dto.legal_name ?? null, dto.legal_address ?? null, dto.id_type ?? null, dto.id_number ?? null,
         dto.id_iss_date ?? null, dto.id_exp_date ?? null,
         dto.vehicle ?? null, dto.plate ?? null, dto.vehicle_color ?? null,
         dto.photo_url ?? null, dto.id_document_url ?? null,
         dto.emergency_name ?? null, dto.emergency_phone ?? null,
         dto.move_in_slot_id ?? null, moveInDatetime],
      );
      const p = updated[0];

      // Generate the contract from the company's template + this prospect's data.
      const { rows: tpl } = await client.query(`SELECT body FROM contract_templates WHERE company_id=$1`, [companyId]);
      const template = tpl[0]?.body || DEFAULT_CONTRACT_TEMPLATE;
      let roomName: string | undefined;
      if (p.offer_room_id) {
        const { rows: rr } = await client.query(`SELECT name FROM rooms WHERE id=$1`, [p.offer_room_id]);
        roomName = rr[0]?.name;
      }
      const html = generateContract(p, template, roomName);
      await client.query(`UPDATE prospects SET contract_html=$2 WHERE id=$1`, [pid, html]);

      sendAdminContractReviewEmail(`${p.first_name ?? ''} ${p.last_name ?? ''}`.trim()).catch(() => {});
      return { ok: true, status: 'PENDING_REVIEW' };
    });
  }

  /** Public: request an email OTP to sign (only when the contract was approved). */
  @Public()
  @Post('onboarding/request-otp')
  async onboardingRequestOtp(@Query('token') token: string) {
    if (!token) return { ok: false, error: 'invalid' };
    return this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, email, first_name, contract_status FROM prospects WHERE onboarding_token=$1 AND deleted_at IS NULL`, [token]);
      if (!rows.length) return { ok: false, error: 'not_found' };
      const p = rows[0];
      if (p.contract_status !== 'APPROVED') return { ok: false, error: 'not_ready' };
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await client.query(
        `UPDATE prospects SET onboarding_otp=$2, onboarding_otp_expires=now()+interval '10 minutes' WHERE id=$1`,
        [p.id, code]);
      if (p.email) sendOtpEmail(p.email, p.first_name ?? '', code).catch(() => {});
      return { ok: true };
    });
  }

  /** Public STEP B: verify OTP + sign → auto-create resident. */
  @Public()
  @Post('onboarding/sign')
  async onboardingSign(
    @Query('token') token: string,
    @Ip() ip: string,
    @Body() dto: { code?: string; signature?: string; pin?: string },
  ) {
    if (!token) return { ok: false, error: 'invalid' };
    return this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM prospects WHERE onboarding_token=$1 AND deleted_at IS NULL`, [token]);
      if (!rows.length) return { ok: false, error: 'not_found' };
      const p = rows[0];
      if (p.contract_status === 'SIGNED') return { ok: true, status: 'SIGNED' };
      if (p.contract_status !== 'APPROVED') return { ok: false, error: 'not_ready' };
      if (!dto.code || dto.code !== p.onboarding_otp) return { ok: false, error: 'bad_code' };
      if (!p.onboarding_otp_expires || new Date(p.onboarding_otp_expires) < new Date()) return { ok: false, error: 'expired' };
      if (!dto.signature || dto.signature.trim().toLowerCase() !== (p.legal_name ?? '').trim().toLowerCase())
        return { ok: false, error: 'bad_signature' };

      // Si el residente eligió su PIN al firmar (flujo de residente actual), úsalo.
      if (dto.pin && /^\d{4,6}$/.test(dto.pin)) {
        p.onboarding_pin = dto.pin;
        await client.query(`UPDATE prospects SET onboarding_pin=$2 WHERE id=$1`, [p.id, dto.pin]);
      }

      // Mark signed.
      await client.query(
        `UPDATE prospects SET contract_status='SIGNED', contract_signature=$2, contract_signed_at=now(), contract_signed_ip=$3, onboarding_otp=NULL WHERE id=$1`,
        [p.id, dto.signature, ip ?? null]);

      // Auto-crea (o reactiva) al residente. IDEMPOTENTE: tolera un usuario y/o
      // un residente ya existente con ese email — si ya hay residente lo reactiva
      // y lo coloca en la habitación en vez de intentar duplicarlo (lo que antes
      // fallaba por la restricción única y dejaba SIGNED sin residente).
      let residentId: string | null = null;
      let residentError: string | null = null;
      try {
        const { rows: existing } = await client.query(`SELECT id FROM users WHERE lower(email)=lower($1) AND company_id=$2`, [p.email, p.company_id]);
        let userId: string;
        if (existing.length) {
          userId = existing[0].id;
          // Reingreso: refrescar el PIN elegido en onboarding + dejar la cuenta
          // ACTIVE y como RESIDENT para que el login (email+PIN) funcione.
          await client.query(
            `UPDATE users
                SET status='ACTIVE', role='RESIDENT', deleted_at=NULL,
                    pin_hash = CASE WHEN $2::text IS NOT NULL AND $2 <> '' THEN crypt($2, gen_salt('bf')) ELSE pin_hash END,
                    phone = COALESCE($3, phone), first_name = COALESCE($4, first_name), last_name = COALESCE($5, last_name)
              WHERE id=$1`,
            [userId, p.onboarding_pin ?? null, p.phone ?? null, p.first_name ?? null, p.last_name ?? null]);
        } else {
          const { rows: u } = await client.query(
            `INSERT INTO users (company_id, username, email, phone, first_name, last_name, role, pin_hash)
             VALUES ($1,$2,$3,$4,$5,$6,'RESIDENT', crypt($7, gen_salt('bf'))) RETURNING id`,
            [p.company_id, p.email, p.email, p.phone, p.first_name, p.last_name, p.onboarding_pin ?? '000000']);
          userId = u[0].id;
        }

        const { rows: existRes } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [userId]);
        if (existRes.length) {
          // Ya tenía ficha de residente (p. ej. reingreso): reactivar + colocar.
          await client.query(
            `UPDATE residents
                SET status='ACTIVE', deleted_at=NULL,
                    birthday=COALESCE($2,birthday),
                    room_id=$3, move_in_date=$4
              WHERE id=$1`,
            [existRes[0].id, p.dob ?? null, p.offer_room_id ?? null, p.move_in_datetime ?? null]);
          residentId = existRes[0].id;
        } else {
          const { rows: rres } = await client.query(
            `INSERT INTO residents (company_id, user_id, status, birthday, room_id, move_in_date)
             VALUES ($1,$2,'ACTIVE',$3,$4,$5) RETURNING id`,
            [p.company_id, userId, p.dob ?? null, p.offer_room_id ?? null, p.move_in_datetime ?? null]);
          residentId = rres[0].id;
        }

        // Si el residente entra con habitación, márcala OCCUPIED para no re-ofertarla.
        if (p.offer_room_id) {
          await client.query(`UPDATE rooms SET status='OCCUPIED' WHERE id=$1`, [p.offer_room_id]);
        }
      } catch (err) {
        residentError = (err as Error).message;
        console.error(`[onboarding-sign] resident auto-create failed for ${p.email}: ${residentError}`);
      }
      return { ok: true, status: 'SIGNED', residentCreated: !!residentId, residentError };
    });
  }
}
