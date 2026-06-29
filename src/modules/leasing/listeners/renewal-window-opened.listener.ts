import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';

/**
 * RenewalWindowOpened is published by the automation engine ("Renewal
 * Pipeline" automation_rule, ~60 days before contract end_date). This
 * opens the renewal_processes row so the resident's response (via
 * LeasingService.respondToRenewal) has somewhere to land.
 */
@Injectable()
export class RenewalWindowOpenedListener {
  private readonly logger = new Logger(RenewalWindowOpenedListener.name);

  constructor(private readonly sys: SystemDatabaseService) {}

  @OnEvent(DomainEvent.RENEWAL_WINDOW_OPENED)
  async handle(envelope: EventEnvelope<Record<string, unknown>>) {
    const { contract_id } = envelope.context;
    if (!contract_id) {
      this.logger.warn(`RENEWAL_WINDOW_OPENED: missing contract_id in context (event_id=${envelope.event_id}), skipping`);
      return;
    }
    await this.sys.withSystemClient(async (client) => {
      await client.query(
        `INSERT INTO renewal_processes (contract_id, stage, resident_response)
         VALUES ($1,'OPEN','NO_RESPONSE')
         ON CONFLICT (contract_id) DO NOTHING`,
        [contract_id],
      );
    });
  }
}
