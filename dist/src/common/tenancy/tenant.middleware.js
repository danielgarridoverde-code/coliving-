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
exports.TenantMiddleware = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const pg_1 = require("pg");
const database_service_1 = require("../database/database.service");
const tenant_context_1 = require("./tenant-context");
/**
 * Resolves company_id/user_id/role from the bearer JWT into the
 * request-scoped TenantContext, consumed by DatabaseService for RLS.
 */
let TenantMiddleware = class TenantMiddleware {
    constructor(jwt, tenant, pool) {
        this.jwt = jwt;
        this.tenant = tenant;
        this.pool = pool;
    }
    async use(req, _res, next) {
        const header = req.headers.authorization;
        if (!header?.startsWith('Bearer ')) {
            throw new common_1.UnauthorizedException('Missing bearer token');
        }
        const token = header.slice('Bearer '.length);
        let claims;
        try {
            claims = this.jwt.verify(token);
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid token');
        }
        if (!claims.sid) {
            throw new common_1.UnauthorizedException('Session ended');
        }
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows } = await client.query(`SELECT ended_at FROM sessions WHERE id=$1`, [claims.sid]);
            await client.query('COMMIT');
            if (!rows[0] || rows[0].ended_at !== null) {
                throw new common_1.UnauthorizedException('Session ended');
            }
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
        this.tenant.companyId = claims.company_id;
        this.tenant.userId = claims.sub;
        this.tenant.role = claims.role;
        next();
    }
};
exports.TenantMiddleware = TenantMiddleware;
exports.TenantMiddleware = TenantMiddleware = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        tenant_context_1.TenantContext,
        pg_1.Pool])
], TenantMiddleware);
//# sourceMappingURL=tenant.middleware.js.map