import { Inject, Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { Pool } from 'pg';

// Dedicated pool token for system/background work (B-011).
// Isolated from PG_POOL (request handlers) so event listeners and cron jobs
// cannot exhaust connections and starve concurrent API requests.
export const SYS_PG_POOL = 'SYS_PG_POOL';

/**
 * Singleton helper for queries that must bypass RLS (cron jobs, domain-event
 * listeners, login). Sets `SET LOCAL ROLE system_worker` inside a transaction
 * so BYPASSRLS applies for the duration of the callback only.
 *
 * Uses SYS_PG_POOL (max=20) rather than PG_POOL (max=50) so background tasks
 * cannot starve request-handling connections under write-storm conditions (B-011).
 */
@Injectable()
export class SystemDatabaseService {
  constructor(@Inject(SYS_PG_POOL) private readonly pool: Pool) {}

  async withSystemClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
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
