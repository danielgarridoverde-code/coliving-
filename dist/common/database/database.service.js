"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = exports.READ_PG_POOL = exports.PG_POOL = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const tenant_context_1 = require("../tenancy/tenant-context");
exports.PG_POOL = 'PG_POOL';
exports.READ_PG_POOL = 'READ_PG_POOL';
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
let DatabaseService = class DatabaseService {
    constructor(writePool, readPool, tenant) {
        this.writePool = writePool;
        this.readPool = readPool;
        this.tenant = tenant;
    }
    async withTenantClient(fn) {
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
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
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
    async withTenantReadClient(fn) {
        const client = await this.readPool.connect();
        try {
            await client.query('BEGIN READ ONLY');
            await client.query('SELECT set_config($1, $2, true)', ['app.company_id', this.tenant.companyId]);
            const result = await fn(client);
            await client.query('COMMIT');
            return result;
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    async withSystemClient(fn) {
        const client = await this.writePool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const result = await fn(client);
            await client.query('COMMIT');
            return result;
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
};
exports.DatabaseService = DatabaseService;
exports.DatabaseService = DatabaseService = __decorate([
    (0, common_1.Injectable)({ scope: common_1.Scope.REQUEST }),
    __param(0, (0, common_1.Inject)(exports.PG_POOL)),
    __param(1, (0, common_1.Inject)(exports.READ_PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        pg_1.Pool,
        tenant_context_1.TenantContext])
], DatabaseService);
//# sourceMappingURL=database.service.js.map