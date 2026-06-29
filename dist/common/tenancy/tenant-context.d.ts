/**
 * Request-scoped tenant context. Populated by TenantMiddleware from the
 * authenticated JWT (company_id, user_id, role) and used by the DB provider
 * to run `SET LOCAL app.company_id = ...` for RLS enforcement.
 */
export declare class TenantContext {
    companyId: string;
    userId: string | null;
    role: 'OWNER' | 'ADMIN' | 'RESIDENT' | 'PROSPECT' | 'SYSTEM';
}
