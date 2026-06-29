import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';

interface RuleViolationPayload {
  rule_id?: string;
  description: string;
}

/**
 * RuleViolationDetected is published by tickets/visits anomaly detection
 * (e.g. repeated TRASH/KITCHEN_DIRTY tickets against the same resident).
 * Escalates level 1->2->3 based on the count of warnings in the last 90 days.
 */
@Injectable()
export class RuleViolationDetectedListener {
  private readonly logger = new Logger(RuleViolationDetectedListener.name);

  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly bus: DomainEventBus,
  ) {}

  @OnEvent(DomainEvent.RULE_VIOLATION_DETECTED)
  async handle(envelope: EventEnvelope<RuleViolationPayload>) {
    const { resident_id } = envelope.context;
    if (!resident_id) {
      this.logger.warn(`RULE_VIOLATION_DETECTED: missing resident_id in context (event_id=${envelope.event_id}), skipping`);
      return;
    }

    const { warningId, level } = await this.sys.withSystemClient(async (client) => {
      const { rows: countRows } = await client.query(
        `SELECT COUNT(*) AS n FROM warnings WHERE resident_id=$1 AND created_at > now() - interval '90 days'`,
        [resident_id],
      );
      const lvl = Math.min(3, Number(countRows[0].n) + 1);

      const { rows } = await client.query(
        `INSERT INTO warnings (resident_id, rule_id, level, description) VALUES ($1,$2,$3,$4) RETURNING id`,
        [resident_id, envelope.payload.rule_id ?? null, lvl, envelope.payload.description],
      );
      return { warningId: rows[0].id as string, level: lvl };
    });

    await this.bus.publish(
      DomainEvent.WARNING_ISSUED,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      envelope.context,
      { warning_id: warningId, level, description: envelope.payload.description },
    );
  }
}
