import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/auth/roles.decorator';
import { SystemDatabaseService } from '../../common/database/system-database.service';
import { ApplyProspectDto } from './dto/apply-prospect.dto';
import { FraudService } from '../compliance/fraud.service';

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

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'LoLô Co-Living <info@lolocoliving.com>',
        to: [process.env.ADMIN_EMAIL ?? 'daniel.garrido.verde@gmail.com'],
        subject: `Nueva aplicación: ${prospect.first_name} ${prospect.last_name} — Score ${scored.score}/100`,
        html,
      }),
    });
  } catch (_) {
    // Non-blocking — email failure never breaks the application submission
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

  const body = `LoLô Co-Living: Nueva aplicación de ${prospect.first_name} ${prospect.last_name}. Score: ${scored.score}/100 (${statusLabel}). Revisa el CRM en lolocoliving.com/admin-V1F.html`;

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    await Promise.all(recipients.map(to =>
      fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ From: from, To: to, Body: body }),
      })
    ));
  } catch (_) {
    // Non-blocking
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
  const time = new Intl.DateTimeFormat('es-ES', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} · ${time}`;
}

async function sendApplicantEmail(
  prospect: Record<string, unknown>,
  scored: ScoreResult,
  availableSlots: VisitSlot[] = [],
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

  if (scored.auto_discard) {
    subject = 'Tu solicitud en LoLô Co-Living';
    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Hola ${prospect.first_name},</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 12px;">Gracias por tu interés en LoLô Co-Living. En este momento nuestros espacios están diseñados para un perfil específico que no se ajusta a tu situación actual.</p>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0;">Te deseamos mucho éxito en tu búsqueda de hogar.</p>
      ${FOOTER}
    `);

  } else if (scored.qualified) {
    subject = '¡Tu perfil encaja con LoLô! — Agenda tu visita';

    let slotsSection: string;
    if (availableSlots.length > 0) {
      const slotRows = availableSlots.map(s => {
        const label = formatSlotDate(s.slot_datetime);
        const dur = s.duration_min ? ` · ${s.duration_min} min` : '';
        const room = s.room_name ? ` · ${s.room_name}` : '';
        const note = s.notes ? `<p style="font-size:12px;color:#AEAEB2;margin:2px 0 0;">${s.notes}</p>` : '';
        return `<div style="padding:12px 16px;border-bottom:1px solid rgba(0,0,0,0.06);last-child:border-none;">
          <p style="font-size:14px;font-weight:600;color:#1D1D1F;margin:0;">📅 ${label}${dur}${room}</p>${note}
        </div>`;
      }).join('');

      slotsSection = `
    <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:16px 0 12px;">Estos son los horarios disponibles para visitar el espacio. <strong style="color:#1D1D1F;">Responde a este email indicando cuál prefieres</strong> y confirmaremos tu visita:</p>
    <div style="border:1px solid rgba(0,0,0,0.08);border-radius:12px;overflow:hidden;margin:0 0 16px;">${slotRows}</div>
    <p style="font-size:12px;color:#AEAEB2;margin:0 0 16px;">Si ningún horario te conviene, escríbenos y buscamos una alternativa.</p>`;
    } else {
      slotsSection = `
    <div style="background:#F5F5F7;border-radius:12px;padding:16px 20px;margin:16px 0;border-left:4px solid #0071E3;">
      <p style="font-size:14px;font-weight:600;color:#1D1D1F;margin:0 0 4px;">Gracias por tu interés en LoLô Co-Living</p>
      <p style="font-size:13px;color:#6E6E73;margin:0;line-height:1.6;">En este momento no tenemos habitaciones disponibles para visita. Hemos registrado tu perfil y te contactaremos en cuanto tengamos disponibilidad.</p>
    </div>`;
    }

    bodyHtml = WRAP(`
      <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">¡Hola ${prospect.first_name}!</h2>
      <p style="font-size:14px;color:#6E6E73;line-height:1.7;margin:0 0 4px;">Tu perfil encaja con LoLô Co-Living. Nos gustaría mostrarte la propiedad en persona.</p>
      ${slotsSection}
      ${FOOTER}
    `);

  } else {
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
  } catch (_) { /* non-blocking */ }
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
    let status = scored.auto_discard ? 'REJECTED' : 'NEW';
    let discard_reason: string | null = scored.discard_reason;
    if (!fraudCheck.passed) {
      status = 'REJECTED';
      discard_reason = fraudCheck.reason ?? null;
      scored.auto_discard = true;
    }

    const { prospect, availableSlots } = await this.sys.withSystemClient(async (client) => {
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

      // Fetch available visit slots for qualified applicants in the same DB round-trip
      let slotRows: VisitSlot[] = [];
      if (scored.qualified) {
        const slotResult = await client.query(
          `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
             FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
            WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.slot_datetime >= now()
              AND (s.room_id IS NULL OR r.status = 'AVAILABLE')
            ORDER BY s.slot_datetime ASC LIMIT 5`,
          [dto.company_id],
        );
        slotRows = slotResult.rows;
      }

      return { prospect: prospectRow, availableSlots: slotRows };
    });

    // Non-blocking notifications — email + SMS to admin, email to applicant
    sendAdminEmail(prospect, scored).catch(() => {});
    sendAdminSms(prospect, scored).catch(() => {});
    sendApplicantEmail(prospect, scored, availableSlots).catch(() => {});

    return {
      id: prospect.id,
      status: prospect.status,
      score: prospect.score,
      qualified: scored.qualified,
      auto_discard: scored.auto_discard,
      discard_reason: scored.discard_reason,
      message: scored.auto_discard
        ? 'Gracias por tu interés. En este momento no contamos con espacios que se ajusten a tu perfil.'
        : scored.qualified
          ? 'Tu perfil encaja con LoLô. Pronto recibirás opciones para agendar una visita.'
          : 'Hemos recibido tu solicitud. Te contactaremos cuando tengamos disponibilidad.',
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
         ON CONFLICT (slot_id, prospect_id) DO UPDATE SET status='CONFIRMED', confirmed_at=now()
         RETURNING id, confirmed_at`,
        [slotId, body.prospect_id],
      );

      return { slot, booking: bRows[0] };
    });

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
    <p style="font-size:13px;color:#AEAEB2;line-height:1.6;margin:16px 0 0;">Si necesitas cambiar tu cita, escríbenos a <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a>.</p>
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
      let where = `s.company_id=$1 AND s.status='AVAILABLE' AND s.slot_datetime >= now()`;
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
}
