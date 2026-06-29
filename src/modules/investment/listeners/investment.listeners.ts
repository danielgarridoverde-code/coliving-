import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SystemDatabaseService } from '../../../common/database/system-database.service';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Generates the amortization (debt_service) and straight-line
 * depreciation schedules referenced by financial_metric_snapshots
 * (debt_service, depreciation_period/accumulated).
 */
@Injectable()
export class InvestmentListeners {
  constructor(private readonly sys: SystemDatabaseService) {}

  /**
   * Standard mortgage amortization: monthly_payment is fixed (computed at
   * origination); split into principal/interest per period until balance
   * reaches zero.
   */
  @OnEvent(DomainEvent.FINANCING_ORIGINATED)
  async onFinancingOriginated(envelope: EventEnvelope<{ financing_id: string; principal_amount: number; interest_rate: number; term_months: number; start_date: string; monthly_payment: number }>) {
    const { financing_id, principal_amount, interest_rate, term_months, start_date, monthly_payment } = envelope.payload;

    await this.sys.withSystemClient(async (client) => {
      const monthlyRate = interest_rate / 12;
      let balance = Number(principal_amount);
      let due = new Date(start_date);

      for (let i = 0; i < term_months; i++) {
        due = i === 0 ? due : addMonths(due, 1);
        const interestPortion = balance * monthlyRate;
        let principalPortion = monthly_payment - interestPortion;
        if (i === term_months - 1 || principalPortion > balance) principalPortion = balance;
        balance = Math.max(0, balance - principalPortion);

        await client.query(
          `INSERT INTO debt_service (financing_id, due_date, principal_portion, interest_portion, total_payment, balance_after, status)
           VALUES ($1,$2,$3,$4,$5,$6,'SCHEDULED')`,
          [financing_id, toISODate(due), principalPortion, interestPortion, principalPortion + interestPortion, balance],
        );
      }
    });
  }

  /** Straight-line depreciation over depreciation_life_months for CAPEX entries. */
  @OnEvent(DomainEvent.CAPEX_RECORDED)
  async onCapexRecorded(envelope: EventEnvelope<{ capex_id: string; amount: number; entry_date: string; depreciation_life_months: number }>) {
    await this.generateStraightLineSchedule(
      'CAPEX',
      envelope.payload.capex_id,
      envelope.payload.amount,
      envelope.payload.entry_date,
      envelope.payload.depreciation_life_months,
    );
  }

  /** Standard 27.5yr (330mo) residential real-estate depreciation on the acquisition's total_initial_investment. */
  @OnEvent(DomainEvent.PROPERTY_ACQUIRED)
  async onPropertyAcquired(envelope: EventEnvelope<{ acquisition_id: string; total_initial_investment: number }>) {
    const acquisitionDate = await this.sys.withSystemClient(async (client) => {
      const { rows } = await client.query(`SELECT acquisition_date FROM property_acquisitions WHERE id=$1`, [envelope.payload.acquisition_id]);
      return rows[0]?.acquisition_date as string | undefined;
    });
    if (!acquisitionDate) return;
    await this.generateStraightLineSchedule('ACQUISITION', envelope.payload.acquisition_id, envelope.payload.total_initial_investment, acquisitionDate, 330);
  }

  private async generateStraightLineSchedule(sourceType: 'ACQUISITION' | 'CAPEX', sourceId: string, amount: number, startDate: string, lifeMonths: number) {
    await this.sys.withSystemClient(async (client) => {
      const monthlyAmount = Number(amount) / lifeMonths;
      let accumulated = 0;
      let period = new Date(startDate);

      for (let i = 0; i < lifeMonths; i++) {
        period = i === 0 ? period : addMonths(period, 1);
        accumulated += monthlyAmount;
        await client.query(
          `INSERT INTO depreciation_schedules (source_type, source_id, period, depreciation_amount, accumulated_depreciation, book_value)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [sourceType, sourceId, toISODate(period), monthlyAmount, accumulated, Number(amount) - accumulated],
        );
      }
    });
  }
}
