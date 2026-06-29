import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';

interface SlotPayload {
  resource_id: string;
  slot_start: string;
  slot_end: string;
}

/**
 * "Premium Resource Reassignment" automation_rule: on PremiumSlotAvailable,
 * rank residents by equity_scores (lowest premium_count first, tiebreak by
 * cancellations/no_shows) excluding anyone already offered+expired for this
 * slot, and offer the top-ranked resident a 20-minute window. On
 * PremiumPriorityExpired, recurse to the next-ranked resident.
 */
@Injectable()
export class PremiumReassignmentListener {
  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly bus: DomainEventBus,
  ) {}

  @OnEvent(DomainEvent.PREMIUM_SLOT_AVAILABLE)
  async onSlotAvailable(envelope: EventEnvelope<SlotPayload>) {
    await this.offerNext(envelope.company_id, envelope.payload);
  }

  @OnEvent(DomainEvent.PREMIUM_PRIORITY_EXPIRED)
  async onPriorityExpired(envelope: EventEnvelope<SlotPayload & { resident_id: string }>) {
    await this.offerNext(envelope.company_id, envelope.payload);
  }

  private async offerNext(companyId: string, slot: SlotPayload) {
    const offered = await this.sys.withSystemClient(async (client) => {
      const { rows: resourceRows } = await client.query(`SELECT type FROM shared_resources WHERE id=$1`, [slot.resource_id]);
      const resourceType = resourceRows[0]?.type;
      if (!resourceType) return null;

      const { rows: alreadyOffered } = await client.query(
        `SELECT resident_id FROM premium_assignments WHERE resource_id=$1 AND slot_start=$2`,
        [slot.resource_id, slot.slot_start],
      );
      const excluded = alreadyOffered.map((r: { resident_id: string }) => r.resident_id);

      const { rows: candidates } = await client.query(
        `SELECT r.id AS resident_id, COALESCE(es.premium_count,0) AS premium_count,
                COALESCE(es.cancellations,0) AS cancellations, COALESCE(es.no_shows,0) AS no_shows
           FROM residents r
           LEFT JOIN equity_scores es ON es.resident_id = r.id AND es.resource_type=$1
          WHERE r.company_id=$2 AND r.status='ACTIVE'
            AND r.id != ALL($3::uuid[])
          ORDER BY premium_count ASC, (cancellations + no_shows) ASC
          LIMIT 1`,
        [resourceType, companyId, excluded],
      );
      const winner = candidates[0];
      if (!winner) return null;

      const deadline = new Date(Date.now() + 20 * 60 * 1000).toISOString();
      await client.query(
        `INSERT INTO premium_assignments (resource_id, slot_start, slot_end, resident_id, response_deadline, response)
         VALUES ($1,$2,$3,$4,$5,'PENDING')`,
        [slot.resource_id, slot.slot_start, slot.slot_end, winner.resident_id, deadline],
      );

      return { residentId: winner.resident_id as string, deadline };
    });

    if (!offered) return;

    await this.bus.publish(
      DomainEvent.PREMIUM_PRIORITY_OFFERED,
      companyId,
      { user_id: null, role: 'SYSTEM' },
      { resident_id: offered.residentId },
      { resource_id: slot.resource_id, slot_start: slot.slot_start, slot_end: slot.slot_end, response_deadline: offered.deadline },
    );
  }
}
