import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import { DomainEventBus } from '../../../common/events/event-bus.service';

interface CheckOutPayload {
  check_out_id: string;
  damages_found: boolean;
}

/**
 * CheckOutCompleted -> settle the deposit. If damages were found, the
 * check_outs.settlement JSON (set by coliving-leasing's checkOut) is
 * expected to carry a `deduction` amount; otherwise the full deposit
 * is returned. Publishes DepositSettled.
 */
@Injectable()
export class DepositSettlementListener {
  constructor(
    private readonly sys: SystemDatabaseService,
    private readonly bus: DomainEventBus,
  ) {}

  @OnEvent(DomainEvent.CHECK_OUT_COMPLETED)
  async handle(envelope: EventEnvelope<CheckOutPayload>) {
    const { contract_id, resident_id } = envelope.context;

    const settled = await this.sys.withSystemClient(async (client) => {
      const { rows: depositRows } = await client.query(`SELECT * FROM deposits WHERE contract_id=$1`, [contract_id]);
      const deposit = depositRows[0];
      if (!deposit) return null;

      const { rows: checkOutRows } = await client.query(`SELECT settlement FROM check_outs WHERE id=$1`, [envelope.payload.check_out_id]);
      const deduction = Number(checkOutRows[0]?.settlement?.deduction ?? 0);
      const returned = Math.max(0, Number(deposit.amount) - deduction);

      const { rows } = await client.query(
        `UPDATE deposits
            SET returned_amount=$2,
                status = CASE WHEN $2 >= amount THEN 'FULL_RETURN'
                               WHEN $2 > 0 THEN 'PARTIAL_RETURN'
                               ELSE 'RETAINED' END
          WHERE id=$1 RETURNING *`,
        [deposit.id, returned],
      );

      return { depositId: deposit.id as string, returned, status: rows[0].status as string };
    });

    if (!settled) return;

    await this.bus.publish(
      DomainEvent.DEPOSIT_SETTLED,
      envelope.company_id,
      { user_id: null, role: 'SYSTEM' },
      { contract_id, resident_id },
      { deposit_id: settled.depositId, returned_amount: settled.returned, status: settled.status },
    );
  }
}
