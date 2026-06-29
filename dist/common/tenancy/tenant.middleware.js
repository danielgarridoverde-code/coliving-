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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantMiddleware = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const system_database_service_1 = require("../database/system-database.service");
const tenant_context_1 = require("./tenant-context");
const session_cache_1 = require("../auth/session-cache");
/**
 * Resolves company_id/user_id/role from the bearer JWT into the
 * request-scoped TenantContext, consumed by DatabaseService for RLS.
 *
 * B-016: session validity is cached in-process for 60s to avoid a SYS_PG_POOL
 * round-trip on every authenticated request. Cache is invalidated on logout.
 */
let TenantMiddleware = class TenantMiddleware {
    constructor(jwt, tenant, sys) {
        this.jwt = jwt;
        this.tenant = tenant;
        this.sys = sys;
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
        if (!session_cache_1.SessionCache.has(claims.sid)) {
            const sessionValid = await this.sys.withSystemClient(async (client) => {
                const { rows } = await client.query(`SELECT ended_at FROM sessions WHERE id=$1`, [claims.sid]);
                return rows[0] != null && rows[0].ended_at === null;
            });
            if (!sessionValid)
                throw new common_1.UnauthorizedException('Session ended');
            session_cache_1.SessionCache.set(claims.sid);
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
    __metadata("design:paramtypes", [jwt_1.JwtService,
        tenant_context_1.TenantContext,
        system_database_service_1.SystemDatabaseService])
], TenantMiddleware);
//# sourceMappingURL=tenant.middleware.js.map