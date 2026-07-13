import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';
import { sendWaitlistRecontactEmail } from '../../crm/flow-emails';

interface NonRenewalPayload {
  effective_date?: string;
}

interface CheckOutPayload {
  damages_found: boolean;
}

/**
 * Event listeners run outside any HTTP request, so they use the raw pool
 * with `system_worker` (BYPASSRLS) rather than the request-scoped
 * DatabaseService/TenantContext — mirrors finance-ops's ContractActivatedListener.
 */
@Injectable()
export class VacancyListeners {
  private readonly logger = new Logger(VacancyListeners.name);

  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly bus: DomainEventBus,
  ) {}

  @OnEvent(DomainEvent.NON_RENEWAL_DECLARED)
  async onNonRenewalDeclared(envelope: EventEnvelope<NonRenewalPayload>) {
    const { room_id, property_id, contract_id } = envelope.context;
    if (!room_id) {
      this.logger.warn(`NON_RENEWAL_DECLARED: missing room_id in context (event_id=${envelope.event_id}), skipping`);
      return;
    }
    const vacancyId = await this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO vacancies (company_id, room_id, property_id, type, available_date, reason, status)
         VALUES ($1,$2,$3,'FUTURE',$4,'NO_RENEWAL','OPEN')
         RETURNING id`,
        [envelope.company_id, room_id, property_id, envelope.payload.effective_date ?? null],
      );
      return rows[0].id as string;
    });
    await this.bus.publish(
      DomainEvent.VACANCY_FUTURE_CREATED,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      { room_id, property_id, contract_id },
      { vacancy_id: vacancyId, available_date: envelope.payload.effective_date, reason: 'NO_RENEWAL' },
    );
  }

  /**
   * CheckOutCompleted -> VacancyAvailable. Resolves any existing FUTURE
   * vacancy for the room (or creates a new AVAILABLE one), sets room
   * status, then immediately kicks off candidate ranking.
   */
  @OnEvent(DomainEvent.CHECK_OUT_COMPLETED)
  async onCheckOutCompleted(envelope: EventEnvelope<CheckOutPayload>) {
    const { room_id, property_id, contract_id } = envelope.context;
    if (!room_id) {
      this.logger.warn(`CHECK_OUT_COMPLETED: missing room_id in context (event_id=${envelope.event_id}), skipping`);
      return;
    }
    const vacancyId = await this.sys.withSystemClient(async (client) => {
      const { rows: existing } = await client.query(
        `UPDATE vacancies SET type='AVAILABLE', status='OPEN', available_date=CURRENT_DATE
           WHERE room_id=$1 AND type='FUTURE' AND status='OPEN'
           RETURNING id`,
        [room_id],
      );
      let vid: string;
      if (existing[0]) {
        vid = existing[0].id;
      } else {
        const { rows } = await client.query(
          `INSERT INTO vacancies (company_id, room_id, property_id, type, available_date, reason, status)
           VALUES ($1,$2,$3,'AVAILABLE',CURRENT_DATE,'TERMINATION','OPEN')
           RETURNING id`,
          [envelope.company_id, room_id, property_id],
        );
        vid = rows[0].id;
      }
      await client.query(`UPDATE rooms SET status='AVAILABLE' WHERE id=$1`, [room_id]);
      return vid;
    });
    await this.bus.publish(
      DomainEvent.VACANCY_AVAILABLE,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      { room_id, property_id, contract_id },
      { vacancy_id: vacancyId },
    );
  }

  /**
   * VacancyAvailable -> immediately rank & invite top 3 candidates
   * ("Vacancy Fill Pipeline" automation_rule, step 1-2). The "expand to
   * top 10 after 3 days if still vacant" step is left to the automation
   * engine's scheduled re-evaluation (workflow_instances), not here.
   */
  @OnEvent(DomainEvent.VACANCY_AVAILABLE)
  async onVacancyAvailable(envelope: EventEnvelope<{ vacancy_id: string }>) {
    const candidates = await this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, score FROM prospects WHERE company_id=$1 AND status='APPROVED' ORDER BY score DESC LIMIT 3`,
        [envelope.company_id],
      );
      return rows as Array<{ id: string; score: number }>;
    });
    for (const [rank, candidate] of candidates.entries()) {
      await this.bus.publish(
        DomainEvent.CANDIDATE_INVITED,
        envelope.company_id,
        { user_id: null, role: 'SYSTEM' },
        { prospect_id: candidate.id, room_id: envelope.context.room_id, property_id: envelope.context.property_id },
        { vacancy_id: envelope.payload.vacancy_id, rank: rank + 1, score: candidate.score },
      );
    }

    // Caso B recovery: habitación liberada → recontactar waitlist calificada
    // (top score, dedupe 7 días) con los horarios de visita disponibles.
    try {
      const { waitlisted, slots } = await this.sys.withSystemClient(async (client) => {
        const { rows: waitlisted } = await client.query(
          `SELECT p.id, p.first_name, p.email FROM prospects p
            WHERE p.company_id=$1 AND p.status='WAITLIST' AND p.deleted_at IS NULL
              AND p.score >= 65 AND p.email IS NOT NULL
              AND (p.waitlist_notified_at IS NULL OR p.waitlist_notified_at < now() - interval '7 days')
              AND NOT EXISTS (
                SELECT 1 FROM slot_bookings sb
                  JOIN prospects p2 ON p2.id = sb.prospect_id
                  JOIN visit_slots vs ON vs.id = sb.slot_id
                 WHERE sb.status='CONFIRMED' AND vs.slot_datetime >= now()
                   AND lower(p2.email) = lower(p.email))
            ORDER BY p.score DESC, p.created_at ASC LIMIT 10`,
          [envelope.company_id],
        );
        if (!waitlisted.length) return { waitlisted: [], slots: [] };

        const { rows: slots } = await client.query(
          `SELECT s.id, s.slot_datetime, s.duration_min, s.notes, r.name AS room_name
             FROM visit_slots s LEFT JOIN rooms r ON r.id = s.room_id
            WHERE s.company_id=$1 AND s.status='AVAILABLE' AND s.room_id IS NOT NULL AND r.status='AVAILABLE' AND s.slot_datetime >= now()
            ORDER BY s.slot_datetime ASC LIMIT 5`,
          [envelope.company_id],
        );
        await client.query(
          `UPDATE prospects SET waitlist_notified_at=now(), status='NEW' WHERE id = ANY($1::uuid[])`,
          [waitlisted.map((w: { id: string }) => w.id)],
        );
        return { waitlisted, slots };
      });
      for (const w of waitlisted) {
        sendWaitlistRecontactEmail(w.email, w.first_name, slots, w.id).catch(() => {});
      }
      if (waitlisted.length) {
        this.logger.log(`VACANCY_AVAILABLE: recontacted ${waitlisted.length} waitlisted prospects`);
      }
    } catch (err) {
      this.logger.warn(`Waitlist recontact failed (non-blocking): ${(err as Error).message}`);
    }
  }
}
