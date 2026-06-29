import { Inject, Injectable, Scope } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { TenantContext } from '../tenancy/tenant-context';

export const PG_POOL = 'PG_POOL';
export const READ_PG_POOL = 'READ_PG_POOL';

/**
 * Request-scoped DB accessor. Wraps every query in a transaction with
 * `SET LOCAL app.company_id` so Postgres RLS policies (see db/migrations)
 * scope every query to the authenticated tenant automatically.
 *
 * Two dedicated pools (see database.module.ts):
 *  - READ_PG_POOL (max=30): withTenantReadClient — BEGIN READ ONLY, no lock tracking
 *  - PG_POOL (max=20):      withTenantClient / withSystemClient — mutable transactions
 *
 * SYSTEM-role callers (cron/automation) use withSystemClient() which sets
 * the BYPASSRLS `system_worker` role for cross-tenant jobs (e.g. PeriodClosed).
 */
@Injectable({ scope: Scope.REQUEST })
export class DatabaseService {
  constructor(
    @Inject(PG_POOL) private readonly writePool: Pool,
    @Inject(READ_PG_POOL) private readonly readPool: Pool,
    private readonly tenant: TenantContext,
  ) {}

  async withTenantClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.writePool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT set_config($1, $2, true)', [
        'app.company_id',
        this.tenant.companyId,
      ]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Read-only tenant context: draws from READ_PG_POOL (max=30, dedicated) and uses
   * BEGIN READ ONLY so Postgres skips write-conflict tracking. Structurally ready
   * for hot-standby replica routing — swap readPool for a replica Pool and reads
   * shift without touching any service code.
   *
   * Use for every SELECT that does not modify state.
   */
  async withTenantReadClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.readPool.connect();
    try {
      await client.query('BEGIN READ ONLY');
      await client.query('SELECT set_config($1, $2, true)', ['app.company_id', this.tenant.companyId]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async withSystemClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.writePool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE system_worker');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
