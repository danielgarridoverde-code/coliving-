import { PoolClient } from 'pg';
import { Pool } from 'pg';
export declare const SYS_PG_POOL = "SYS_PG_POOL";
/**
 * Singleton helper for queries that must bypass RLS (cron jobs, domain-event
 * listeners, login). Sets `SET LOCAL ROLE system_worker` inside a transaction
 * so BYPASSRLS applies for the duration of the callback only.
 *
 * Uses SYS_PG_POOL (max=20) rather than PG_POOL (max=50) so background tasks
 * cannot starve request-handling connections under write-storm conditions (B-011).
 */
export declare class SystemDatabaseService {
    private readonly pool;
    constructor(pool: Pool);
    withSystemClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
}
