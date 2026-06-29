import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';

interface ContractActivatedPayload {
  start_date: string;
  end_date: string;
  monthly_rent: number;
  deposit_amount: number;
}

/**
 * Subscriber to ContractActivated (Event Model, D6 Finance row):
 * generates one PaymentObligation per month of the contract term and
 * the initial Deposit record. Runs with system_worker (BYPASSRLS) since
 * it executes outside the originating request's tenant transaction.
 */
@Injectable()
export class ContractActivatedListener {
  private readonly logger = new Logger(ContractActivatedListener.name);

  constructor(private readonly sys: SystemDatabaseService) {}

  @OnEvent(DomainEvent.CONTRACT_ACTIVATED)
  async handle(envelope: EventEnvelope<ContractActivatedPayload>) {
    const { contract_id, resident_id } = envelope.context;
    if (!contract_id || !resident_id) {
      this.logger.warn(`CONTRACT_ACTIVATED: missing contract_id or resident_id in context (event_id=${envelope.event_id}), skipping`);
      return;
    }
    const { start_date, end_date, monthly_rent, deposit_amount } = envelope.payload;

    await this.sys.withSystemClient(async (client) => {
      // Single INSERT replaces the previous month-by-month loop (N round-trips → 1).
      // generate_series produces one row per month in [start_date, end_date); the
      // WHERE guard mirrors the original `while (cursor < end)` stop condition and
      // makes the idempotency invariant explicit at the SQL level.
      await client.query(
        `INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, status)
         SELECT $1, $2, gs::date, $3, 'PENDING'
           FROM generate_series($4::date, $5::date, '1 month'::interval) AS gs
          WHERE gs::date < $5::date
         ON CONFLICT (contract_id, due_date) DO NOTHING`,
        [envelope.company_id, contract_id, monthly_rent, start_date, end_date],
      );

      await client.query(
        `INSERT INTO deposits (company_id, contract_id, resident_id, amount, status)
         VALUES ($1, $2, $3, $4, 'PENDING')
         ON CONFLICT (contract_id) DO NOTHING`,
        [envelope.company_id, contract_id, resident_id, deposit_amount],
      );
    });
  }
}
