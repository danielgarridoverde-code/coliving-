import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { CreateProspectDto } from './dto/create-prospect.dto';
import { ScheduleVisitDto, CompleteVisitDto } from './dto/schedule-visit.dto';
import {
  FlowSlot,
  sendRebookEmail,
  sendWaitlistRecontactEmail,
  sendNewSlotsEmail,
} from './flow-emails';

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

@Injectable()
export class CrmService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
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

  // ---------------------------------------------------------------------
  // Visits
  // ---------------------------------------------------------------------

  async scheduleVisit(prospectId: string, dto: ScheduleVisitDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO prospect_visits (prospect_id, scheduled_at) VALUES ($1,$2) RETURNING *`,
        [prospectId, dto.scheduled_at],
      );
      const visit = rows[0];

      await client.query(`UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1 AND status='NEW'`, [prospectId]);

      await this.bus.publish(
        DomainEvent.PROSPECT_VISIT_SCHEDULED,
        this.tenant.companyId,
        this.actor(),
        { prospect_id: prospectId },
        { visit_id: visit.id, scheduled_at: visit.scheduled_at },
      );
      return visit;
    });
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
