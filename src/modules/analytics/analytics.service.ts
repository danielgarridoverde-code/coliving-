import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

/**
 * Read-only reporting layer — serves directly from the snapshot tables
 * populated by PeriodClosedListener (now triggered by SchedulerService's
 * monthly cron, not a manual endpoint).
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
  ) {}

  getPropertyReport(propertyId: string, from?: string, to?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [propertyId, this.tenant.companyId];
      const clauses = [`scope_type='PROPERTY'`, `scope_id=$1`, `company_id=$2`];
      if (from) { params.push(from); clauses.push(`period >= $${params.length}`); }
      if (to) { params.push(to); clauses.push(`period <= $${params.length}`); }
      const { rows } = await client.query(
        `SELECT * FROM financial_metric_snapshots WHERE ${clauses.join(' AND ')} ORDER BY period`,
        params,
      );
      return rows;
    });
  }

  getRoomReport(roomId: string, from?: string, to?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [roomId, this.tenant.companyId];
      const clauses = [`scope_type='ROOM'`, `scope_id=$1`, `company_id=$2`];
      if (from) { params.push(from); clauses.push(`period >= $${params.length}`); }
      if (to) { params.push(to); clauses.push(`period <= $${params.length}`); }
      const { rows } = await client.query(
        `SELECT * FROM financial_metric_snapshots WHERE ${clauses.join(' AND ')} ORDER BY period`,
        params,
      );
      return rows;
    });
  }

  getPortfolioSnapshots(from?: string, to?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const clauses: string[] = ['company_id=$1'];
      if (from) { params.push(from); clauses.push(`period >= $${params.length}`); }
      if (to) { params.push(to); clauses.push(`period <= $${params.length}`); }
      const { rows } = await client.query(
        `SELECT * FROM portfolio_snapshots WHERE ${clauses.join(' AND ')} ORDER BY period`,
        params,
      );
      return rows;
    });
  }

  getLatestPortfolioSnapshot() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM portfolio_snapshots WHERE company_id = $1 ORDER BY period DESC LIMIT 1`,
        [this.tenant.companyId],
      );
      return rows[0] ?? null;
    });
  }

  /**
   * All-properties monthly P&L for a given year.
   *
   * Reads from financial_metric_snapshots instead of scanning live tables.
   * The current period is refreshed hourly by SchedulerService.refreshCurrentPeriodSnapshot
   * (is_preliminary=true); past periods are finalised by PeriodClosedListener (is_preliminary=false).
   *
   * generate_series preserves the 12-month spine so months without data return
   * zeros instead of disappearing — matching the previous live-query behaviour.
   *
   * Before → after: live CROSS JOIN + 5 CTE scans over all rows
   *               → O(12 × properties) snapshot join. P95: ~800 ms → single-digit ms at scale.
   */
  getFinancialOverview(year: number) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `WITH months AS (
           SELECT generate_series(
             make_date($2::int, 1, 1)::date,
             make_date($2::int, 12, 1)::date,
             '1 month'::interval
           )::date AS month
         )
         SELECT m.month,
                p.id   AS property_id,
                p.name AS property_name,
                COALESCE(fms.gross_income,       0) AS gross_income,
                COALESCE(fms.operating_expenses, 0) AS operating_expenses,
                COALESCE(fms.noi,                0) AS noi,
                COALESCE(fms.pending_income,     0) AS pending_income,
                COALESCE(fms.vacancy_loss,       0) AS vacancy_loss
           FROM months m
           CROSS JOIN properties p
           LEFT JOIN financial_metric_snapshots fms
             ON fms.scope_id   = p.id
            AND fms.scope_type = 'PROPERTY'
            AND fms.period     = m.month
            AND fms.company_id = $1
          WHERE p.company_id  = $1
            AND p.deleted_at IS NULL
          ORDER BY m.month, p.name`,
        [this.tenant.companyId, year],
      );
      return rows;
    });
  }

  /** Per-room monthly income + vacancy loss for a given property and year. */
  getPropertyRoomsBreakdown(propertyId: string, year: number) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `WITH months AS (
           SELECT generate_series(
             make_date($2::int, 1, 1)::timestamptz,
             make_date($2::int, 12, 1)::timestamptz,
             '1 month'::interval
           )::date AS month
         ),
         ri AS (
           SELECT room_id,
                  date_trunc('month', income_date)::date AS month,
                  SUM(amount) AS income
           FROM incomes
           WHERE property_id = $1
             AND company_id  = $3
             AND EXTRACT(YEAR FROM income_date) = $2
           GROUP BY room_id, date_trunc('month', income_date)
         )
         SELECT m.month,
                r.id           AS room_id,
                r.name         AS room_name,
                r.monthly_rent AS expected_rent,
                COALESCE(ri.income, 0) AS income_collected,
                CASE WHEN occ.room_id IS NULL THEN r.monthly_rent ELSE 0 END AS vacancy_loss
           FROM months m
           CROSS JOIN rooms r
           LEFT JOIN ri ON ri.room_id = r.id AND ri.month = m.month
           LEFT JOIN (
             SELECT DISTINCT c.room_id,
                    DATE_TRUNC('month', gs)::date AS month
             FROM contracts c,
               LATERAL generate_series(
                 DATE_TRUNC('month', c.start_date::timestamptz),
                 DATE_TRUNC('month', COALESCE(c.end_date, make_date($2::int, 12, 31))::timestamptz),
                 '1 month'::interval
               ) AS gs
             WHERE c.status IN ('ACTIVE','SIGNED','SENT','FINISHED','RENEWED','ARCHIVED','SUSPENDED')
               AND c.company_id = $3
               AND c.property_id = $1
           ) occ ON occ.room_id = r.id AND occ.month = m.month
          WHERE r.property_id = $1
            AND r.deleted_at IS NULL
          ORDER BY r.name, m.month`,
        [propertyId, year, this.tenant.companyId],
      );
      return rows;
    });
  }
}
