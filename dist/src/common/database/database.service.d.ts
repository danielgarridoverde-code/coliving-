import { Pool, PoolClient } from 'pg';
import { TenantContext } from '../tenancy/tenant-context';
export declare const PG_POOL = "PG_POOL";
/**
 * Request-scoped DB accessor. Wraps every query in a transaction with
 * `SET LOCAL app.company_id` so Postgres RLS policies (see db/migrations)
 * scope every query to the authenticated tenant automatically.
 *
 * SYSTEM-role callers (cron/automation) use withSystemClient() which sets
 * the BYPASSRLS `system_worker` role for cross-tenant jobs (e.g. PeriodClosed).
 */
export declare class DatabaseService {
    private readonly pool;
    private readonly tenant;
    constructor(pool: Pool, tenant: TenantContext);
    withTenantClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
    withSystemClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
}
