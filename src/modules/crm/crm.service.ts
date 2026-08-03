import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { EmailService } from '../../common/email/email.service';
import { CreateProspectDto } from './dto/create-prospect.dto';
import { ScheduleVisitDto, CompleteVisitDto } from './dto/schedule-visit.dto';
import {
  FlowSlot,
  sendRebookEmail,
  sendWaitlistRecontactEmail,
  sendNewSlotsEmail,
  sendApprovalEmail,
  sendContractReadyEmail,
  sendAdminContractReviewEmail,
} from './flow-emails';
import { DEFAULT_CONTRACT_TEMPLATE, generateContract } from './contract';

const MIN_RENT = 760; // USD — minimum monthly rent at LoLô
const QUALIFY_THRESHOLD = 65;

interface ScoreResult {
  score: number;
  auto_discard: boolean;
  discard_reason: string | null;
  qualified: boolean;
  breakdown: Record<string, number>;
}

/**
 * Scoring v2 — calibrated for LoLô coliving profile:
 * Young working professional, no kids, no pets, no smoking, stable income.
 *
 * Auto-discard (score = 0, qualified = false):
 *   children, pets, smoker
 *
 * Points (max 100):
 *   Occupancy type  : SINGLE +20  | COUPLE +10
 *   Employment      : Stable (+25) | Employed (+15) | Other (+5)
 *   Income ratio    : ≥3x rent +20 | ≥2.5x +15 | ≥2x +8 | <2x +0
 *   Stay duration   : ≥12m +10 | ≥6m +7 | ≥3m +3
 *   Arrival pattern : EVENING_REGULAR +15 | VARIES +5 | DAYTIME +0
 *   Referral        : +10
 */
function scoreProspect(p: CreateProspectDto): ScoreResult {
  // ── Auto-discard ──────────────────────────────────────────────
  if (p.children) return { score: 0, auto_discard: true, discard_reason: 'CHILDREN', qualified: false, breakdown: {} };
  if (p.pets)     return { score: 0, auto_discard: true, discard_reason: 'PETS',     qualified: false, breakdown: {} };
  if (p.smoker)   return { score: 0, auto_discard: true, discard_reason: 'SMOKER',   qualified: false, breakdown: {} };

  const bk: Record<string, number> = {};

  // Occupancy
  const occ = (p as any).occupancy_type ?? 'SINGLE';
  bk.occupancy = occ === 'SINGLE' ? 20 : 10;

  // Employment stability
  const stableEmployed = p.employer && (p.tenure_months ?? 0) >= 6;
  const hasEmployer    = !!p.employer;
  bk.employment = stableEmployed ? 25 : hasEmployer ? 15 : 5;

  // Income ratio
  const ratio = p.monthly_income ? p.monthly_income / MIN_RENT : 0;
  bk.income = ratio >= 3 ? 20 : ratio >= 2.5 ? 15 : ratio >= 2 ? 8 : 0;

  // Stay duration
  const dur = p.stay_duration_months ?? 0;
  bk.duration = dur >= 12 ? 10 : dur >= 6 ? 7 : dur >= 3 ? 3 : 0;

  // Arrival pattern (proxy for "not home all day")
  const arr = (p as any).visit_arrival_time ?? 'VARIES';
  bk.arrival = arr === 'EVENING_REGULAR' ? 15 : arr === 'VARIES' ? 5 : 0;

  // Referral
  bk.referral = p.referred_by_resident_id ? 10 : 0;

  const score = Math.min(100, Math.round(Object.values(bk).reduce((a, b) => a + b, 0)));
  return {
    score,
    auto_discard: false,
    discard_reason: null,
    qualified: score >= QUALIFY_THRESHOLD,
    breakdown: bk,
  };
}

/** Compute contract end date from start + duration (unit + quantity). Admin never types an end date. */
export function computeEndDate(start: string | null, unit: string, qty: number | null): string | null {
  if (!start || !qty) return null;
  const d = new Date(start + 'T00:00:00Z');
  if (isNaN(d.getTime())) return null;
  if (unit === 'DAYS') d.setUTCDate(d.getUTCDate() + qty);
  else if (unit === 'YEARS') d.setUTCFullYear(d.getUTCFullYear() + qty);
  else d.setUTCMonth(d.getUTCMonth() + qty); // MONTHS default
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class CrmService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
  ) {}

  private actor() {
    return { user_id: this.tenant.userId, role: this.tenant.role };
  }

  // ---------------------------------------------------------------------
  // Prospects
  // ---------------------------------------------------------------------

  async createProspect(dto: CreateProspectDto) {
    const result = scoreProspect(dto);
    const { score, auto_discard, discard_reason, breakdown } = result;
    const status = auto_discard ? 'REJECTED' : 'NEW';

    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO prospects
           (company_id, first_name, last_name, phone, email, dob, address, employer, job_title,
            tenure_months, monthly_income, desired_move_in, stay_duration_months, move_reason,
            vehicle, plate, pets, smoker, source, referred_by_resident_id, score,
            children, occupancy_type, partner_name, partner_employer,
            income_type, visit_arrival_time, auto_discard, discard_reason, score_breakdown, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,
                 $22,$23,$24,$25,$26,$27,$28,$29,$30,$31)
         RETURNING *`,
        [
          this.tenant.companyId, dto.first_name, dto.last_name, dto.phone, dto.email, dto.dob,
          dto.address, dto.employer, dto.job_title, dto.tenure_months, dto.monthly_income,
          dto.desired_move_in, dto.stay_duration_months, dto.move_reason, dto.vehicle, dto.plate,
          dto.pets ?? false, dto.smoker ?? false, dto.source, dto.referred_by_resident_id, score,
          dto.children ?? false, (dto as any).occupancy_type ?? 'SINGLE',
          (dto as any).partner_name ?? null, (dto as any).partner_employer ?? null,
          (dto as any).income_type ?? null, (dto as any).visit_arrival_time ?? null,
          auto_discard, discard_reason, JSON.stringify(breakdown), status,
        ],
      );
      const prospect = rows[0];

      await this.bus.publish(
        DomainEvent.PROSPECT_CREATED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: prospect.id },
        { source: prospect.source, score, auto_discard, discard_reason },
      );
      await this.bus.publish(
        DomainEvent.PROSPECT_SCORED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: prospect.id },
        { score, factors: breakdown },
      );

      if (prospect.referred_by_resident_id) {
        await client.query(
          `INSERT INTO referrals (resident_id, prospect_id, status) VALUES ($1,$2,'PENDING')
           ON CONFLICT (resident_id, prospect_id) DO NOTHING`,
          [prospect.referred_by_resident_id, prospect.id],
        );
        await this.bus.publish(
          DomainEvent.REFERRAL_CREATED,
          this.tenant.companyId,
          this.actor(),
          { prospect_id: prospect.id, resident_id: prospect.referred_by_resident_id },
          {},
        );
      }

      return prospect;
    });
  }

  async findProspect(id: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM prospects WHERE id=$1 AND company_id=$2`, [id, this.tenant.companyId]);
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      return rows[0];
    });
  }

  async listProspects(status?: string, includeDeleted = false) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions = ['company_id=$1'];
      if (!includeDeleted) conditions.push('deleted_at IS NULL');
      else conditions.push('deleted_at IS NOT NULL');
      if (status) { params.push(status); conditions.push(`status=$${params.length}`); }
      const { rows } = await client.query(
        `SELECT * FROM prospects WHERE ${conditions.join(' AND ')} ORDER BY score DESC, created_at ASC LIMIT 100`,
        params,
      );
      return rows;
    });
  }

  async deleteProspect(id: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE prospects SET deleted_at=NOW() WHERE id=$1 AND company_id=$2 RETURNING id`,
        [id, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      return { success: true };
    });
  }

  async restoreProspect(id: string) {
    return this.db.withTenantClient(async (client) => {
      await client.query(
        `UPDATE prospects SET deleted_at=NULL WHERE id=$1 AND company_id=$2`,
        [id, this.tenant.companyId],
      );
      return { success: true };
    });
  }

  /**
   * Status transitions. APPROVED/REJECTED publish events that the
   * vacancy pipeline and waitlist consume.
   */
  async setProspectStatus(id: string, status: string, reason?: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE prospects SET status=$2 WHERE id=$1 RETURNING *`,
        [id, status],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      const prospect = rows[0];

      if (status === 'APPROVED') {
        await this.bus.publish(
          DomainEvent.PROSPECT_APPROVED,
          this.tenant.companyId,
          this.actor(),
          { prospect_id: id },
          { approved_by: this.tenant.userId },
        );
      } else if (status === 'REJECTED') {
        await client.query(
          `INSERT INTO waitlist (prospect_id, status, priority) VALUES ($1,'ACTIVE',0)
           ON CONFLICT (prospect_id) DO NOTHING`,
          [id],
        );
        await this.bus.publish(
          DomainEvent.PROSPECT_REJECTED,
          this.tenant.companyId,
          this.actor(),
          { prospect_id: id },
          { reason },
        );
        await this.bus.publish(
          DomainEvent.WAITLIST_ENTRY_ADDED,
          this.tenant.companyId,
          this.actor(),
          { prospect_id: id },
          { priority: 0 },
        );
      }

      return prospect;
    });
  }

  /**
   * Approve a prospect AND attach the move-in offer (room, rent, payment day,
   * deposit terms) + pre-selected move-in slots, then email the onboarding link.
   */
  async approveWithOffer(
    id: string,
    dto: {
      room_id?: string | null;
      room_letter?: string | null;
      rent?: number | null;
      payment_day?: number | null;
      payment_window?: string | null;
      deposit?: number | null;
      deposit_reserva?: number | null;
      deposit_saldo?: number | null;
      deposit_method?: string | null;
      duration_unit?: string | null;   // DAYS | MONTHS | YEARS
      duration_qty?: number | null;
      start_date?: string | null;       // YYYY-MM-DD
      areas?: string[] | null;
      room_inventory?: unknown[] | null;
      kitchen_inventory?: unknown[] | null;
      notes?: string | null;
      move_in_slots?: string[]; // ISO datetimes (already property-TZ → UTC)
    },
  ) {
    const endDate = computeEndDate(dto.start_date ?? null, dto.duration_unit ?? 'MONTHS', dto.duration_qty ?? null);
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE prospects SET
           status='APPROVED', approved_at=now(),
           offer_room_id=$2, offer_rent=$3, offer_payment_day=$4,
           offer_deposit=$5, offer_deposit_method=COALESCE($6,'AT_MOVEIN_CASH_OR_TRANSFER'),
           offer_notes=$7, offer_room_letter=$8,
           offer_duration_unit=$9, offer_duration_qty=$10, offer_start_date=$11, offer_end_date=$12,
           offer_payment_window=$13, offer_deposit_reserva=$14, offer_deposit_saldo=$15,
           offer_areas=$16, offer_room_inventory=$17, offer_kitchen_inventory=$18
         WHERE id=$1 RETURNING *`,
        [id, dto.room_id ?? null, dto.rent ?? null, dto.payment_day ?? null,
         dto.deposit ?? null, dto.deposit_method ?? null, dto.notes ?? null, dto.room_letter ?? null,
         dto.duration_unit ?? 'MONTHS', dto.duration_qty ?? null, dto.start_date ?? null, endDate,
         dto.payment_window ?? null, dto.deposit_reserva ?? null, dto.deposit_saldo ?? null,
         JSON.stringify(dto.areas ?? []), JSON.stringify(dto.room_inventory ?? []), JSON.stringify(dto.kitchen_inventory ?? [])],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      const prospect = rows[0];

      // Re-create the pre-selected move-in slots (only untaken ones are reset).
      await client.query(`DELETE FROM move_in_slots WHERE prospect_id=$1 AND status='AVAILABLE'`, [id]);
      for (const iso of dto.move_in_slots ?? []) {
        await client.query(
          `INSERT INTO move_in_slots (company_id, prospect_id, slot_datetime, created_by)
           VALUES ($1,$2,$3,$4) ON CONFLICT (prospect_id, slot_datetime) DO NOTHING`,
          [this.tenant.companyId, id, iso, this.tenant.userId ?? null],
        );
      }

      let roomName: string | undefined;
      if (prospect.offer_room_id) {
        const { rows: rr } = await client.query(`SELECT name FROM rooms WHERE id=$1`, [prospect.offer_room_id]);
        roomName = rr[0]?.name;
      }

      await this.bus.publish(
        DomainEvent.PROSPECT_APPROVED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: id },
        { approved_by: this.tenant.userId },
      );
      if (prospect.email) {
        await sendApprovalEmail(prospect.email, prospect.first_name ?? '', prospect.onboarding_token, {
          roomName,
          rent: prospect.offer_rent,
          paymentDay: prospect.offer_payment_day,
          deposit: prospect.offer_deposit,
        });
      }
      return prospect;
    });
  }

  /** Admin: full prospect record + resolved offer room + chosen move-in (for the conversion prefill). */
  async getOnboardingData(id: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT p.*, r.name AS offer_room_name, mis.slot_datetime AS chosen_move_in
           FROM prospects p
           LEFT JOIN rooms r ON r.id = p.offer_room_id
           LEFT JOIN move_in_slots mis ON mis.id = p.move_in_slot_id
          WHERE p.id=$1`,
        [id],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      return rows[0];
    });
  }

  // ---------------------------------------------------------------------
  // Contract template + review
  // ---------------------------------------------------------------------

  /** Get the company's contract template, seeding the default on first use. */
  async getTemplate() {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM contract_templates WHERE company_id=$1`, [this.tenant.companyId]);
      if (rows[0]) return rows[0];
      const { rows: seeded } = await client.query(
        `INSERT INTO contract_templates (company_id, body) VALUES ($1,$2) RETURNING *`,
        [this.tenant.companyId, DEFAULT_CONTRACT_TEMPLATE],
      );
      return seeded[0];
    });
  }

  async updateTemplate(body: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO contract_templates (company_id, body, updated_at) VALUES ($1,$2,now())
         ON CONFLICT (company_id) DO UPDATE SET body=$2, updated_at=now() RETURNING *`,
        [this.tenant.companyId, body],
      );
      return rows[0];
    });
  }

  /** Admin approves the reviewed contract (optionally with manual edits) → resident gets the sign link. */
  /**
   * Candado manual de identidad: el admin marca que revisó el documento de
   * identidad del prospecto. Requisito para poder aprobar el contrato.
   */
  async verifyIdentity(id: string, verified: boolean, notes?: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE prospects SET
           identity_verified=$2,
           identity_verified_at = CASE WHEN $2 THEN now() ELSE NULL END,
           identity_verified_by = CASE WHEN $2 THEN $3::uuid ELSE NULL END,
           identity_verification_notes = COALESCE($4, identity_verification_notes)
         WHERE id=$1 RETURNING id, identity_verified, identity_verified_at`,
        [id, verified, this.tenant.userId ?? null, notes ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      return rows[0];
    });
  }

  async approveContract(id: string, editedHtml?: string) {
    return this.db.withTenantClient(async (client) => {
      // Candado: no se puede aprobar el contrato sin haber verificado la identidad.
      const { rows: check } = await client.query(
        `SELECT identity_verified FROM prospects WHERE id=$1`, [id]);
      if (!check[0]) throw new NotFoundException('Prospect not found');
      if (!check[0].identity_verified) {
        throw new BadRequestException('IDENTITY_NOT_VERIFIED');
      }

      const { rows } = await client.query(
        `UPDATE prospects SET
           contract_status='APPROVED', contract_reviewed_at=now(),
           contract_html=COALESCE($2, contract_html)
         WHERE id=$1 RETURNING *`,
        [id, editedHtml ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Prospect not found');
      const p = rows[0];
      if (p.email) {
        await sendContractReadyEmail(p.email, p.first_name ?? '', p.onboarding_token);
      }
      return p;
    });
  }

  /**
   * Registro rápido de un residente que YA vive aquí. El admin llena la info,
   * se genera el contrato y se manda el email de activación (autoservicio):
   * el residente entra por el link, crea su PIN y firma. Reutiliza toda la
   * maquinaria de onboarding (token + contrato + firma), saltando aplicación/visita.
   */
  async quickOnboardResident(dto: {
    first_name: string; last_name: string; email: string; phone?: string;
    legal_name?: string; legal_address?: string; id_type?: string; id_number?: string;
    room_id?: string; rent?: number; payment_day?: number; deposit?: number;
    duration_unit?: string; duration_qty?: number; start_date?: string; notes?: string;
  }) {
    const endDate = computeEndDate(dto.start_date ?? null, dto.duration_unit ?? 'MONTHS', dto.duration_qty ?? null);
    return this.db.withTenantClient(async (client) => {
      // Crea el registro pre-aprobado y con identidad ya verificada (el admin la puso).
      const { rows } = await client.query(
        `INSERT INTO prospects
           (company_id, first_name, last_name, email, phone, status, score,
            legal_name, legal_address, id_type, id_number, identity_verified, identity_verified_at,
            offer_room_id, offer_rent, offer_payment_day, offer_deposit,
            offer_duration_unit, offer_duration_qty, offer_start_date, offer_end_date, offer_notes,
            approved_at, onboarding_submitted_at, contract_status)
         VALUES ($1,$2,$3,$4,$5,'APPROVED',100,
            $6,$7,$8,$9,true,now(),
            $10,$11,$12,$13,
            $14,$15,$16,$17,$18,
            now(), now(), 'APPROVED')
         RETURNING *`,
        [this.tenant.companyId, dto.first_name, dto.last_name, dto.email, dto.phone ?? null,
         dto.legal_name ?? `${dto.first_name} ${dto.last_name}`.trim(), dto.legal_address ?? null, dto.id_type ?? null, dto.id_number ?? null,
         dto.room_id ?? null, dto.rent ?? null, dto.payment_day ?? null, dto.deposit ?? null,
         dto.duration_unit ?? 'MONTHS', dto.duration_qty ?? null, dto.start_date ?? null, endDate, dto.notes ?? null],
      );
      const p = rows[0];

      // Genera el contrato desde la plantilla de la empresa + estos datos.
      const { rows: tpl } = await client.query(`SELECT body FROM contract_templates WHERE company_id=$1`, [this.tenant.companyId]);
      const template = tpl[0]?.body || DEFAULT_CONTRACT_TEMPLATE;
      let roomName: string | undefined;
      if (p.offer_room_id) {
        const { rows: rr } = await client.query(`SELECT name FROM rooms WHERE id=$1`, [p.offer_room_id]);
        roomName = rr[0]?.name;
      }
      const html = generateContract(p, template, roomName);
      await client.query(`UPDATE prospects SET contract_html=$2 WHERE id=$1`, [p.id, html]);

      // Email de activación: link para crear PIN + firmar.
      if (p.email) {
        await sendContractReadyEmail(p.email, p.first_name ?? '', p.onboarding_token);
      }
      return { ...p, contract_html: html };
    });
  }

  // ---------------------------------------------------------------------
  // Visits
  // ---------------------------------------------------------------------

  async scheduleVisit(prospectId: string, dto: ScheduleVisitDto) {
    const result = await this.db.withTenantClient(async (client) => {
      // Datos del prospecto (para notificarle y bookear a su nombre).
      const { rows: pRows } = await client.query(
        `SELECT id, first_name, last_name, email, company_id FROM prospects WHERE id=$1 AND company_id=$2`,
        [prospectId, this.tenant.companyId],
      );
      if (!pRows[0]) throw new NotFoundException('Prospecto no encontrado');
      const prospect = pRows[0];

      const { rows } = await client.query(
        `INSERT INTO prospect_visits (prospect_id, scheduled_at) VALUES ($1,$2) RETURNING *`,
        [prospectId, dto.scheduled_at],
      );
      const visit = rows[0];

      // ── Marcar la HORA como tomada ────────────────────────────────────────
      // Si existe un visit_slot a esa hora → se bookea. Si no existe → se crea y
      // se bookea, para que la agenda muestre la hora ocupada (antes NO se tocaba
      // ningún slot → "no me quedó tomada la hora").
      let slotId: string | null = null;
      const { rows: slotRows } = await client.query(
        `SELECT id, max_bookings, bookings_count FROM visit_slots
          WHERE company_id=$1 AND slot_datetime=$2 ORDER BY (bookings_count < max_bookings) DESC LIMIT 1`,
        [this.tenant.companyId, dto.scheduled_at],
      );
      if (slotRows[0]) {
        slotId = slotRows[0].id;
      } else {
        const { rows: newSlot } = await client.query(
          `INSERT INTO visit_slots (company_id, slot_datetime, duration_min, max_bookings, notes, created_by, status)
           VALUES ($1,$2,30,1,'Visita manual',$3,'AVAILABLE') RETURNING id`,
          [this.tenant.companyId, dto.scheduled_at, this.tenant.userId ?? null],
        );
        slotId = newSlot[0].id;
      }
      // El trigger trg_sync_slot_count recalcula bookings_count + status ('BOOKED') solo.
      await client.query(
        `INSERT INTO slot_bookings (slot_id, prospect_id, status, confirmed_at)
         VALUES ($1,$2,'CONFIRMED',now())
         ON CONFLICT (slot_id, prospect_id) DO UPDATE SET status='CONFIRMED', confirmed_at=now()`,
        [slotId, prospectId],
      );

      // Permitir invitar aunque NO haya calificado (el admin decide). Antes solo
      // cambiaba de 'NEW' → si estaba descartado/waitlist no se marcaba.
      await client.query(
        `UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1 AND status NOT IN ('VISITED','CONVERTED')`,
        [prospectId],
      );

      // Propiedad (para el correo).
      const { rows: propRows } = await client.query(
        `SELECT name, address FROM properties WHERE company_id=$1 ORDER BY created_at ASC LIMIT 1`,
        [this.tenant.companyId],
      );
      const prop = propRows[0] ?? {};

      await this.bus.publish(
        DomainEvent.PROSPECT_VISIT_SCHEDULED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: prospectId },
        { visit_id: visit.id, scheduled_at: visit.scheduled_at },
      );
      return { visit, prospect, prop };
    });

    // ── Notificar al PROSPECTO por email (best-effort, fuera de la transacción) ──
    const { visit, prospect, prop } = result;
    if (prospect.email) {
      const when = new Date(dto.scheduled_at).toLocaleString('es-MX', {
        weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true,
      });
      const addr = [prop.name, prop.address].filter(Boolean).join(' · ');
      const html = `
        <div style="font-family:-apple-system,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
          <h2 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;">Tu visita está agendada 🎉</h2>
          <p style="font-size:14px;color:#5F7488;margin:0 0 16px;">Hola ${prospect.first_name ?? ''}, te esperamos en LoLô Co-Living para conocer el lugar.</p>
          <div style="background:#EBF3FF;border-radius:12px;padding:14px 16px;margin:0 0 16px;">
            <p style="font-size:11px;font-weight:700;color:#0071E3;text-transform:uppercase;letter-spacing:.06em;margin:0 0 6px;">Tu visita</p>
            <p style="font-size:16px;font-weight:700;color:#1D1D1F;margin:0;text-transform:capitalize;">${when} (hora Central CT)</p>
            ${addr ? `<p style="font-size:13px;color:#5F7488;margin:6px 0 0;">${addr}</p>` : ''}
          </div>
          <p style="font-size:13px;color:#8FA0B0;margin:0;">Si no puedes asistir, respóndenos este correo para reagendar.</p>
        </div>`;
      await this.email.send({
        to: prospect.email,
        subject: `Tu visita en LoLô está agendada — ${new Date(dto.scheduled_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`,
        html,
      }).catch((e) => console.error('[scheduleVisit] email al prospecto falló:', e instanceof Error ? e.message : e));
    }

    return visit;
  }

  async completeVisit(visitId: string, dto: CompleteVisitDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE prospect_visits
           SET checkout_at=now(), interest=$2, compatibility=$3, observations=$4, result=$5
         WHERE id=$1 RETURNING *`,
        [visitId, dto.interest, dto.compatibility, dto.observations, dto.result],
      );
      if (!rows[0]) throw new NotFoundException('Visit not found');
      const visit = rows[0];

      await client.query(`UPDATE prospects SET status='VISITED' WHERE id=$1`, [visit.prospect_id]);

      await this.bus.publish(
        DomainEvent.PROSPECT_VISIT_COMPLETED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: visit.prospect_id },
        { visit_id: visit.id, interest: visit.interest, compatibility: visit.compatibility, result: visit.result },
      );
      return visit;
    });
  }

  // ---------------------------------------------------------------------
  // Referrals / Waitlist (read endpoints — writes happen inline above
  // and via CandidateInvited/contract flows in coliving-vacancy)
  // ---------------------------------------------------------------------

  async listReferrals(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM referrals WHERE resident_id=$1`, [residentId]);
      return rows;
    });
  }

  async listWaitlist() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT w.*, p.first_name, p.last_name, p.score
           FROM waitlist w JOIN prospects p ON p.id = w.prospect_id
          WHERE w.status='ACTIVE' AND p.company_id=$1 ORDER BY w.priority DESC, p.score DESC`,
        [this.tenant.companyId],
      );
      return rows;
    });
  }

  // ---------------------------------------------------------------------
  // Visit Slots — admin manages available times
  // ---------------------------------------------------------------------

  // DEPRECATED: Use assignSlot instead. Slots are created globally, not per-room.
  async createSlot(dto: { room_id?: string; slot_datetime: string; duration_min?: number; notes?: string }) {
    return this.db.withTenantClient(async (client) => {
      // Try to find existing unassigned slot for this time
      const { rows: existing } = await client.query(
        `SELECT id FROM visit_slots
         WHERE company_id=$1 AND slot_datetime=$2 AND room_id IS NULL`,
        [this.tenant.companyId, dto.slot_datetime],
      );

      if (existing[0] && dto.room_id) {
        // Assign existing slot to room instead of creating new one
        const { rows } = await client.query(
          `UPDATE visit_slots SET room_id=$1 WHERE id=$2 RETURNING *`,
          [dto.room_id, existing[0].id],
        );
        return rows[0] || { id: existing[0].id, assigned: true };
      }

      // Fallback: try to insert (will fail if duplicate)
      const { rows } = await client.query(
        `INSERT INTO visit_slots (company_id, room_id, slot_datetime, duration_min, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (company_id, room_id, slot_datetime) DO NOTHING RETURNING *`,
        [
          this.tenant.companyId, dto.room_id ?? null, dto.slot_datetime,
          dto.duration_min ?? 30, dto.notes ?? null, this.tenant.userId,
        ],
      );
      return rows[0] || { slot_datetime: dto.slot_datetime, status: 'CONFLICT' };
    });
  }

  async listSlots(roomId?: string, from?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      let where = `s.company_id=$1 AND s.status IN ('AVAILABLE','BOOKED') AND s.slot_datetime >= now()`;
      if (roomId) { params.push(roomId); where += ` AND s.room_id=$${params.length}`; }
      if (from)   { params.push(from);   where += ` AND s.slot_datetime >= $${params.length}`; }
      const { rows } = await client.query(
        `SELECT s.*, r.name AS room_name,
                pr.id          AS prospect_id,
                pr.first_name  AS prospect_first_name,
                pr.last_name   AS prospect_last_name,
                pr.score       AS prospect_score
           FROM visit_slots s
           LEFT JOIN rooms r         ON r.id = s.room_id
           LEFT JOIN slot_bookings sb ON sb.slot_id = s.id AND sb.status != 'CANCELLED'
           LEFT JOIN prospects pr    ON pr.id = sb.prospect_id
          WHERE ${where} ORDER BY s.slot_datetime ASC LIMIT 60`,
        params,
      );
      return rows;
    });
  }

  async listPublicSlots(companyId: string, roomId?: string) {
    return this.db.withSystemClient(async (client) => {
      const params: unknown[] = [companyId];
      let where = `s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()`;
      if (roomId) { params.push(roomId); where += ` AND s.room_id=$${params.length}`; }
      const { rows } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
           FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
          WHERE ${where} ORDER BY s.slot_datetime ASC LIMIT 30`,
        params,
      );
      return rows;
    });
  }

  async deleteSlot(id: string) {
    return this.db.withTenantClient(async (client) => {
      // Unassign slot from room (don't cancel, just return to pool)
      const { rows } = await client.query(
        `UPDATE visit_slots SET room_id=NULL WHERE id=$1 AND company_id=$2 RETURNING id`,
        [id, this.tenant.companyId],
      );
      return { unassigned: rows.length };
    });
  }

  async clearAvailableSlots() {
    return this.db.withTenantClient(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE visit_slots SET status='CANCELLED' WHERE company_id=$1 AND status='AVAILABLE'`,
        [this.tenant.companyId],
      );
      return { cancelled: rowCount ?? 0 };
    });
  }

  async bookSlot(slotId: string, prospectId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows: slots } = await client.query(
        `SELECT * FROM visit_slots WHERE id=$1 AND company_id=$2 AND status='AVAILABLE' FOR UPDATE`,
        [slotId, this.tenant.companyId],
      );
      if (!slots[0]) throw new NotFoundException('Slot not available');

      const { rows } = await client.query(
        `INSERT INTO slot_bookings (slot_id, prospect_id) VALUES ($1,$2) RETURNING *`,
        [slotId, prospectId],
      );
      await client.query(
        `UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1`,
        [prospectId],
      );
      return rows[0];
    });
  }

  /**
   * Admin cancels the confirmed booking on a slot: frees the slot (trigger
   * recounts), returns the prospect to NEW, and emails them the remaining
   * slots so they can rebook. Used by the "Cancelar visita" button.
   */
  async adminCancelBooking(slotId: string) {
    const result = await this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE slot_bookings sb SET status='CANCELLED', cancelled_at=now()
           FROM visit_slots s
          WHERE sb.slot_id=$1 AND s.id=sb.slot_id AND s.company_id=$2
            AND sb.status='CONFIRMED'
         RETURNING sb.prospect_id, s.slot_datetime`,
        [slotId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('No confirmed booking on this slot');
      const prospectId = rows[0].prospect_id;

      // Block the cancelled slot so it is NOT re-offered — if the admin
      // cancelled this time, it means it no longer works. (The booking-count
      // trigger would otherwise flip it back to AVAILABLE.)
      await client.query(
        `UPDATE visit_slots SET status='CANCELLED' WHERE id=$1`,
        [slotId],
      );

      const { rows: pRows } = await client.query(
        `UPDATE prospects SET status='NEW' WHERE id=$1
         RETURNING id, first_name, last_name, email`,
        [prospectId],
      );
      const prospect = pRows[0];

      // Offer only OTHER available slots (this one is now blocked) whose room
      // is still available.
      const { rows: slots } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
           FROM visit_slots s JOIN rooms r ON r.id = s.room_id
          WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.slot_datetime >= now()
            AND r.status='AVAILABLE' AND s.id <> $2
          ORDER BY s.slot_datetime ASC LIMIT 5`,
        [this.tenant.companyId, slotId],
      );
      return { prospect, slots };
    });

    if (result.prospect.email) {
      sendRebookEmail(result.prospect.email, result.prospect.first_name, result.slots, 'CANCELLED', result.prospect.id).catch(() => {});
    }
    return {
      cancelled: true,
      prospect_id: result.prospect.id,
      prospect_name: `${result.prospect.first_name} ${result.prospect.last_name}`,
      rebook_email_sent: !!result.prospect.email,
    };
  }

  /**
   * Admin marks a booking as NO_SHOW. The sync trigger frees the slot.
   * 1st no-show → rebook email with available slots (una oportunidad más).
   * 2nd no-show → prospect moves to WAITLIST, no more automatic offers.
   */
  async markNoShow(bookingId: string) {
    const result = await this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE slot_bookings sb SET status='NO_SHOW', no_show_at=now()
           FROM visit_slots s
          WHERE sb.id=$1 AND s.id=sb.slot_id AND s.company_id=$2
            AND sb.status='CONFIRMED'
         RETURNING sb.prospect_id`,
        [bookingId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Confirmed booking not found');
      const prospectId = rows[0].prospect_id;

      const { rows: pRows } = await client.query(
        `UPDATE prospects SET no_show_count = no_show_count + 1
          WHERE id=$1
         RETURNING id, first_name, last_name, email, no_show_count`,
        [prospectId],
      );
      const prospect = pRows[0];

      let slots: FlowSlot[] = [];
      if (prospect.no_show_count >= 2) {
        // Segunda falta: a waitlist, decide el admin
        await client.query(`UPDATE prospects SET status='WAITLIST' WHERE id=$1`, [prospectId]);
      } else {
        // Primera falta: vuelve a NEW y se le ofrecen horarios
        await client.query(`UPDATE prospects SET status='NEW' WHERE id=$1`, [prospectId]);
        const { rows: slotRows } = await client.query(
          `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
             FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
            WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
            ORDER BY s.slot_datetime ASC LIMIT 5`,
          [this.tenant.companyId],
        );
        slots = slotRows;
      }
      return { prospect, slots };
    });

    // Non-blocking: rebook email solo en la primera falta
    if (result.prospect.no_show_count < 2 && result.prospect.email) {
      sendRebookEmail(result.prospect.email, result.prospect.first_name, result.slots, 'NO_SHOW', result.prospect.id).catch(() => {});
    }

    return {
      prospect_id: result.prospect.id,
      no_show_count: result.prospect.no_show_count,
      new_status: result.prospect.no_show_count >= 2 ? 'WAITLIST' : 'NEW',
      rebook_email_sent: result.prospect.no_show_count < 2 && !!result.prospect.email,
    };
  }

  /**
   * Recontact waitlist when a room frees up: emails top-scored WAITLIST
   * prospects (qualified, not contacted in the last 7 days) with current slots.
   */
  async recontactWaitlist(limit = 10) {
    const { candidates, slots } = await this.db.withTenantClient(async (client) => {
      const { rows: roomCount } = await client.query(
        `SELECT COUNT(*)::int AS n FROM rooms r
           JOIN properties p ON p.id = r.property_id
          WHERE p.company_id=$1 AND r.status='AVAILABLE'`,
        [this.tenant.companyId],
      );
      if ((roomCount[0]?.n ?? 0) === 0) return { candidates: [], slots: [] };

      const { rows: candidates } = await client.query(
        `SELECT p.id, p.first_name, p.last_name, p.email, p.score
           FROM prospects p
          WHERE p.company_id=$1 AND p.status='WAITLIST' AND p.deleted_at IS NULL
            AND p.score >= 65 AND p.email IS NOT NULL
            AND (p.waitlist_notified_at IS NULL OR p.waitlist_notified_at < now() - interval '7 days')
            AND NOT EXISTS (
              SELECT 1 FROM slot_bookings sb
                JOIN prospects p2 ON p2.id = sb.prospect_id
                JOIN visit_slots vs ON vs.id = sb.slot_id
               WHERE sb.status='CONFIRMED' AND vs.slot_datetime >= now()
                 AND lower(p2.email) = lower(p.email))
          ORDER BY p.score DESC, p.created_at ASC LIMIT $2`,
        [this.tenant.companyId, limit],
      );
      if (!candidates.length) return { candidates: [], slots: [] };

      const { rows: slots } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
           FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
          WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
          ORDER BY s.slot_datetime ASC LIMIT 5`,
        [this.tenant.companyId],
      );

      await client.query(
        `UPDATE prospects SET waitlist_notified_at=now(), status='NEW'
          WHERE id = ANY($1::uuid[])`,
        [candidates.map((c: { id: string }) => c.id)],
      );
      return { candidates, slots };
    });

    for (const c of candidates) {
      sendWaitlistRecontactEmail(c.email, c.first_name, slots, c.id).catch(() => {});
    }
    return { notified: candidates.length, rooms_checked: true };
  }

  /**
   * After the admin creates slots, notify qualified prospects who applied when
   * no slots existed (case A2) — max once per 24h per prospect.
   */
  async notifyQualifiedOfNewSlots() {
    const { candidates, slots } = await this.db.withTenantClient(async (client) => {
      const { rows: slots } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
           FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
          WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
          ORDER BY s.slot_datetime ASC LIMIT 5`,
        [this.tenant.companyId],
      );
      if (!slots.length) return { candidates: [], slots: [] };

      const { rows: candidates } = await client.query(
        `SELECT p.id, p.first_name, p.email
           FROM prospects p
          WHERE p.company_id=$1 AND p.status='NEW' AND p.deleted_at IS NULL
            AND p.score >= 65 AND p.email IS NOT NULL
            AND (p.waitlist_notified_at IS NULL OR p.waitlist_notified_at < now() - interval '24 hours')
            AND NOT EXISTS (
              SELECT 1 FROM slot_bookings sb
                JOIN prospects p2 ON p2.id = sb.prospect_id
                JOIN visit_slots vs ON vs.id = sb.slot_id
               WHERE sb.status='CONFIRMED' AND vs.slot_datetime >= now()
                 AND lower(p2.email) = lower(p.email))
          ORDER BY p.score DESC LIMIT 20`,
        [this.tenant.companyId],
      );
      if (candidates.length) {
        await client.query(
          `UPDATE prospects SET waitlist_notified_at=now() WHERE id = ANY($1::uuid[])`,
          [candidates.map((c: { id: string }) => c.id)],
        );
      }
      return { candidates, slots };
    });

    for (const c of candidates) {
      sendNewSlotsEmail(c.email, c.first_name, slots, c.id).catch(() => {});
    }
    return { notified: candidates.length };
  }

  // ---------------------------------------------------------------------
  // CRM summary for admin dashboard
  // ---------------------------------------------------------------------

  /**
   * Hard-delete test prospects (those matching FRAUD_TEST_WHITELIST email/phone)
   * for this company, including all child rows. Irreversible — used by the
   * admin "borrar datos de prueba" button. Real (non-test) prospects untouched.
   */
  async purgeTestProspects() {
    const raw = process.env.FRAUD_TEST_WHITELIST ?? '';
    const entries = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (entries.length === 0) return { deleted: 0, reason: 'FRAUD_TEST_WHITELIST not set' };

    const emails = entries.filter(e => e.includes('@')).map(e => e.toLowerCase());
    const phoneDigits = entries.filter(e => !e.includes('@')).map(e => e.replace(/\D/g, '')).filter(Boolean);

    return this.db.withTenantClient(async (client) => {
      // Match by email (case-insensitive) or by phone digits (suffix match)
      const { rows: targets } = await client.query(
        `SELECT id FROM prospects
          WHERE company_id = $1
            AND ( LOWER(email) = ANY($2::text[])
                  OR ( $3::text[] <> '{}' AND regexp_replace(COALESCE(phone,''), '\\D', '', 'g') = ANY($3::text[]) ) )`,
        [this.tenant.companyId, emails, phoneDigits],
      );
      const ids = targets.map((t: { id: string }) => t.id);
      if (ids.length === 0) return { deleted: 0 };

      // Delete child rows first (no ON DELETE CASCADE on these FKs)
      await client.query(`DELETE FROM slot_bookings   WHERE prospect_id = ANY($1::uuid[])`, [ids]);
      await client.query(`DELETE FROM prospect_visits WHERE prospect_id = ANY($1::uuid[])`, [ids]);
      await client.query(`DELETE FROM referrals       WHERE prospect_id = ANY($1::uuid[])`, [ids]);
      await client.query(`DELETE FROM waitlist         WHERE prospect_id = ANY($1::uuid[])`, [ids]);
      // fraud_checks / fraud_* cascade automatically (ON DELETE CASCADE)
      const { rowCount } = await client.query(`DELETE FROM prospects WHERE id = ANY($1::uuid[])`, [ids]);
      return { deleted: rowCount ?? 0 };
    });
  }

  async getCrmSummary() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT status, COUNT(*) AS count, ROUND(AVG(score)) AS avg_score
           FROM prospects WHERE company_id=$1 AND deleted_at IS NULL
          GROUP BY status ORDER BY status`,
        [this.tenant.companyId],
      );
      return rows;
    });
  }
}
