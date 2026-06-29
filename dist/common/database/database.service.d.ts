import { Pool, PoolClient } from 'pg';
import { TenantContext } from '../tenancy/tenant-context';
export declare const PG_POOL = "PG_POOL";
export declare const READ_PG_POOL = "READ_PG_POOL";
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
export declare class DatabaseService {
    private readonly writePool;
    private readonly readPool;
    private readonly tenant;
    constructor(writePool: Pool, readPool: Pool, tenant: TenantContext);
    withTenantClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
    /**
     * Read-only tenant context: draws from READ_PG_POOL (max=30, dedicated) and uses
     * BEGIN READ ONLY so Postgres skips write-conflict tracking. Structurally ready
     * for hot-standby replica routing — swap readPool for a replica Pool and reads
     * shift without touching any service code.
     *
     * Use for every SELECT that does not modify state.
     */
    withTenantReadClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
    withSystemClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
}
