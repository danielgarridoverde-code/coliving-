import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';

/**
 * The `residents` row already exists (status PROSPECT) by the time a
 * contract is created, since contracts.resident_id is NOT NULL. These
 * listeners transition that row's status as the lease activates/ends.
 */
@Injectable()
export class ResidencyListeners {
  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly bus: DomainEventBus,
  ) {}

  @OnEvent(DomainEvent.CONTRACT_ACTIVATED)
  async onContractActivated(envelope: EventEnvelope<{ start_date: string }>) {
    const { resident_id, room_id } = envelope.context;
    await this.sys.withSystemClient(async (client) => {
      await client.query(
        `UPDATE residents SET status='ACTIVE', room_id=$2, move_in_date=$3, move_out_date=NULL WHERE id=$1`,
        [resident_id, room_id, envelope.payload.start_date],
      );
    });
    await this.bus.publish(
      DomainEvent.RESIDENT_ACTIVATED,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      envelope.context,
      { move_in_date: envelope.payload.start_date },
    );
  }

  @OnEvent(DomainEvent.CHECK_OUT_COMPLETED)
  async onCheckOutCompleted(envelope: EventEnvelope<Record<string, unknown>>) {
    const { resident_id } = envelope.context;
    await this.sys.withSystemClient(async (client) => {
      await client.query(
        `UPDATE residents SET status='EGRESSED', move_out_date=CURRENT_DATE WHERE id=$1`,
        [resident_id],
      );
    });
    await this.bus.publish(
      DomainEvent.RESIDENT_EGRESSED,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      envelope.context,
      {},
    );
  }
}
