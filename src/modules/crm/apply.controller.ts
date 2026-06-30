import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/auth/roles.decorator';
import { SystemDatabaseService } from '../../common/database/system-database.service';
import { ApplyProspectDto } from './dto/apply-prospect.dto';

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

  const html = `
<div style="font-family:sans-serif;max-width:600px;margin:auto;background:#F7F3EF;border-radius:12px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:24px 32px;">
    <h1 style="color:#fff;margin:0;font-size:22px;">Nueva aplicación — LoLô Co-Living</h1>
    <p style="color:rgba(255,255,255,.6);margin:4px 0 0;font-size:13px;">116 Raspberry Lane · Smyrna, TN</p>
  </div>
  <div style="padding:28px 32px;">
    <table style="width:100%;border-collapse:collapse;">
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Nombre</td><td style="font-weight:600;font-size:13px;">${prospect.first_name} ${prospect.last_name}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Email</td><td style="font-size:13px;">${prospect.email ?? '—'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Teléfono</td><td style="font-size:13px;">${prospect.phone ?? '—'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Empleador</td><td style="font-size:13px;">${prospect.employer ?? '—'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Ingreso/mes</td><td style="font-size:13px;">$${prospect.monthly_income ?? '—'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Ocupación</td><td style="font-size:13px;">${prospect.occupancy_type ?? 'SINGLE'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Entrada deseada</td><td style="font-size:13px;">${prospect.desired_move_in ?? '—'}</td></tr>
      <tr><td style="padding:6px 0;color:#666;font-size:13px;">Estadía</td><td style="font-size:13px;">${prospect.stay_duration_months ?? '—'} meses</td></tr>
    </table>
    <div style="margin:20px 0;background:white;border-radius:10px;padding:16px 20px;border:1.5px solid rgba(31,58,95,.1);">
      <div style="font-size:12px;color:#666;margin-bottom:6px;">Score de compatibilidad</div>
      <div style="font-size:28px;font-weight:800;color:${scored.qualified ? '#5BAA9D' : scored.auto_discard ? '#E07A5F' : '#9FB0BF'};">${scored.score}<span style="font-size:14px;font-weight:400;color:#999;">/100</span></div>
      <div style="font-family:monospace;letter-spacing:2px;color:${scored.qualified ? '#5BAA9D' : '#E07A5F'};margin:4px 0;">${scoreBar}</div>
      <div style="font-size:12px;font-weight:700;color:${scored.qualified ? '#2a7a5a' : '#c05030'};margin-top:6px;">${statusLabel}</div>
    </div>
    <a href="https://lolocoliving.com/admin-V1F.html" style="display:inline-block;background:#1F3A5F;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:600;">Ver en CRM</a>
  </div>
  <div style="background:#1F3A5F;padding:12px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'LoLô Co-Living <admin@lolocoliving.com>',
        to: ['admin@lolocoliving.com'],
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
  const to = process.env.ADMIN_SMS_TO;
  if (!sid || !token || !from || !to) return; // silently skip until configured

  const statusLabel = scored.auto_discard
    ? `Descartado (${scored.discard_reason})`
    : scored.qualified ? 'CALIFICADO' : 'Lista de espera';

  const body = `LoLô Co-Living: Nueva aplicación de ${prospect.first_name} ${prospect.last_name}. Score: ${scored.score}/100 (${statusLabel}). Revisa el CRM en lolocoliving.com/admin-V1F.html`;

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
    });
  } catch (_) {
    // Non-blocking — SMS failure never breaks the application submission
  }
}

async function sendApplicantEmail(prospect: Record<string, unknown>, scored: ScoreResult): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !prospect.email) return;

  let subject: string;
  let bodyHtml: string;

  if (scored.auto_discard) {
    subject = 'Tu solicitud en LoLô Co-Living';
    bodyHtml = `
<div style="font-family:sans-serif;max-width:560px;margin:auto;">
  <div style="background:#1F3A5F;padding:24px 32px;border-radius:12px 12px 0 0;">
    <h2 style="color:#fff;margin:0;font-size:20px;">LoLô Co-Living</h2>
    <p style="color:rgba(255,255,255,.5);margin:4px 0 0;font-size:12px;">116 Raspberry Lane · Smyrna, TN</p>
  </div>
  <div style="background:#fff;padding:28px 32px;border-radius:0 0 12px 12px;">
    <p style="font-size:15px;color:#1F3A5F;">Hola ${prospect.first_name},</p>
    <p style="font-size:13px;color:#555;line-height:1.7;margin:12px 0;">Gracias por tu interés en LoLô Co-Living. Lamentablemente, en este momento nuestros espacios están diseñados para un perfil específico que no se ajusta a tu situación actual.</p>
    <p style="font-size:13px;color:#555;line-height:1.7;">Te deseamos mucho éxito en tu búsqueda de hogar.</p>
    <p style="margin-top:24px;font-size:12px;color:#999;">El equipo de LoLô Co-Living<br>info@lolocoliving.com</p>
  </div>
</div>`;
  } else if (scored.qualified) {
    subject = '¡Tu perfil encaja con LoLô! — Agenda tu visita';
    bodyHtml = `
<div style="font-family:sans-serif;max-width:560px;margin:auto;">
  <div style="background:#1F3A5F;padding:24px 32px;border-radius:12px 12px 0 0;">
    <h2 style="color:#fff;margin:0;font-size:20px;">LoLô Co-Living</h2>
    <p style="color:rgba(255,255,255,.5);margin:4px 0 0;font-size:12px;">116 Raspberry Lane · Smyrna, TN</p>
  </div>
  <div style="background:#fff;padding:28px 32px;border-radius:0 0 12px 12px;">
    <p style="font-size:15px;color:#1F3A5F;font-weight:600;">¡Hola ${prospect.first_name}! 🎉</p>
    <p style="font-size:13px;color:#555;line-height:1.7;margin:12px 0;">Tu perfil es exactamente lo que buscamos en LoLô. Nos gustaría mostrarte la propiedad en persona.</p>
    <div style="background:#F7F3EF;border-radius:10px;padding:16px 20px;margin:16px 0;border-left:4px solid #5BAA9D;">
      <p style="font-size:13px;font-weight:600;color:#1F3A5F;margin:0 0 4px;">Próximo paso: agendar tu visita</p>
      <p style="font-size:12px;color:#666;margin:0;">Visita nuestro sitio y elige la fecha que más te convenga.</p>
    </div>
    <a href="https://lolocoliving.com" style="display:inline-block;background:#1F3A5F;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:600;margin-top:8px;">Agendar visita →</a>
    <p style="margin-top:24px;font-size:12px;color:#999;">También puedes escribirnos a info@lolocoliving.com</p>
  </div>
</div>`;
  } else {
    subject = 'Recibimos tu solicitud — LoLô Co-Living';
    bodyHtml = `
<div style="font-family:sans-serif;max-width:560px;margin:auto;">
  <div style="background:#1F3A5F;padding:24px 32px;border-radius:12px 12px 0 0;">
    <h2 style="color:#fff;margin:0;font-size:20px;">LoLô Co-Living</h2>
    <p style="color:rgba(255,255,255,.5);margin:4px 0 0;font-size:12px;">116 Raspberry Lane · Smyrna, TN</p>
  </div>
  <div style="background:#fff;padding:28px 32px;border-radius:0 0 12px 12px;">
    <p style="font-size:15px;color:#1F3A5F;">Hola ${prospect.first_name},</p>
    <p style="font-size:13px;color:#555;line-height:1.7;margin:12px 0;">Recibimos tu solicitud y la estamos revisando. Te contactaremos en cuanto tengamos disponibilidad que se ajuste a tu perfil.</p>
    <p style="font-size:13px;color:#555;line-height:1.7;">Si tienes alguna pregunta, escríbenos a <a href="mailto:info@lolocoliving.com" style="color:#5BAA9D;">info@lolocoliving.com</a>.</p>
    <p style="margin-top:24px;font-size:12px;color:#999;">El equipo de LoLô Co-Living</p>
  </div>
</div>`;
  }

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'LoLô Co-Living <info@lolocoliving.com>',
        to: [prospect.email as string],
        subject,
        html: bodyHtml,
      }),
    });
  } catch (_) { /* non-blocking */ }
}

@Controller('api/v1')
export class ApplyController {
  constructor(private readonly sys: SystemDatabaseService) {}

  /** Public endpoint — no auth required. Rate-limited to 3 req/min per IP. */
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60_000 } })
  @Post('apply')
  async apply(@Body() dto: ApplyProspectDto) {
    const scored = computeScore(dto);
    const status = scored.auto_discard ? 'REJECTED' : 'NEW';

    const prospect = await this.sys.withSystemClient(async (client) => {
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
          scored.score, scored.auto_discard, scored.discard_reason,
          JSON.stringify(scored.breakdown), status,
        ],
      );
      return rows[0];
    });

    // Non-blocking notifications — email + SMS to admin, email to applicant
    sendAdminEmail(prospect, scored).catch(() => {});
    sendAdminSms(prospect, scored).catch(() => {});
    sendApplicantEmail(prospect, scored).catch(() => {});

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
