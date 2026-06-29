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
exports.IdentityService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const pg_1 = require("pg");
const database_service_1 = require("../../common/database/database.service");
const database_service_2 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let IdentityService = class IdentityService {
    constructor(pool, db, tenant, jwt) {
        this.pool = pool;
        this.db = db;
        this.tenant = tenant;
        this.jwt = jwt;
    }
    /** No tenant context yet at login time — uses the raw pool with BYPASSRLS to locate the user across companies. */
    async login(dto, meta) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows } = await client.query(`SELECT id, company_id, role, pin_hash FROM users WHERE username=$1 AND status='ACTIVE' AND deleted_at IS NULL`, [dto.username]);
            const user = rows[0];
            if (!user || !user.pin_hash)
                throw new common_1.UnauthorizedException('Invalid credentials');
            const { rows: check } = await client.query(`SELECT crypt($1, $2) = $2 AS valid`, [dto.pin, user.pin_hash]);
            if (!check[0].valid)
                throw new common_1.UnauthorizedException('Invalid credentials');
            await client.query(`UPDATE users SET last_login=now() WHERE id=$1`, [user.id]);
            const { rows: session } = await client.query(`INSERT INTO sessions (user_id, ip, browser) VALUES ($1,$2,$3) RETURNING id`, [user.id, meta.ip ?? null, meta.userAgent ?? null]);
            await client.query('COMMIT');
            const access_token = this.jwt.sign({ sub: user.id, company_id: user.company_id, role: user.role, sid: session[0].id });
            return { access_token };
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    /** Ends the session embedded in the JWT (`sid` claim). Token already verified by TenantMiddleware to reach here. */
    async logout(token) {
        if (!token)
            return { ok: true };
        const claims = this.jwt.decode(token);
        if (!claims?.sid)
            return { ok: true };
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            await client.query(`UPDATE sessions SET ended_at=now() WHERE id=$1 AND ended_at IS NULL`, [claims.sid]);
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
        return { ok: true };
    }
    createUser(dto) {
        // dto.role is @Body()-bound — untrusted at runtime regardless of the
        // declared union, so check the raw string (a request could send 'OWNER'
        // and the user_role enum would accept it).
        const role = dto.role;
        if ((role === 'OWNER' || role === 'ADMIN') && this.tenant.role !== 'OWNER' && this.tenant.role !== 'SYSTEM') {
            throw new common_1.ForbiddenException('Only OWNER can create OWNER or ADMIN accounts');
        }
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO users (company_id, username, email, phone, first_name, last_name, role, pin_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7, crypt($8, gen_salt('bf')))
         RETURNING id, company_id, username, email, phone, first_name, last_name, role, status, created_at`, [this.tenant.companyId, dto.username ?? null, dto.email ?? null, dto.phone ?? null, dto.first_name ?? null, dto.last_name ?? null, dto.role, dto.pin]);
            return rows[0];
        });
    }
    listUsers(role) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            if (role) {
                params.push(role);
                where = `WHERE role=$1`;
            }
            const { rows } = await client.query(`SELECT id, company_id, username, email, phone, first_name, last_name, role, status, last_login, created_at FROM users ${where} ORDER BY created_at DESC`, params);
            return rows;
        });
    }
    async getUser(id) {
        if (this.tenant.role !== 'ADMIN' && this.tenant.role !== 'OWNER' && id !== this.tenant.userId) {
            throw new common_1.ForbiddenException('Cannot view another user\'s account');
        }
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT id, company_id, username, email, phone, role, status, last_login, created_at FROM users WHERE id=$1`, [id]);
            if (!rows[0])
                throw new common_1.NotFoundException('User not found');
            return rows[0];
        });
    }
    setUserStatus(id, status) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE users SET status=$2 WHERE id=$1 RETURNING id, status`, [id, status]);
            if (!rows[0])
                throw new common_1.NotFoundException('User not found');
            return rows[0];
        });
    }
    listSessions(userId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM sessions WHERE user_id=$1 ORDER BY started_at DESC`, [userId]);
            return rows;
        });
    }
    grantModulePermission(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: target } = await client.query(`SELECT role FROM users WHERE id=$1`, [dto.admin_user_id]);
            if (!target[0])
                throw new common_1.NotFoundException('User not found');
            if (target[0].role !== 'ADMIN')
                throw new common_1.ForbiddenException('Module permissions can only be granted to ADMIN users');
            const { rows } = await client.query(`INSERT INTO admin_module_permissions (company_id, admin_user_id, module, granted_by)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (company_id, admin_user_id, module) DO NOTHING
         RETURNING id, admin_user_id, module, granted_by, granted_at`, [this.tenant.companyId, dto.admin_user_id, dto.module, this.tenant.userId]);
            return rows[0] ?? { admin_user_id: dto.admin_user_id, module: dto.module, already_granted: true };
        });
    }
    revokeModulePermission(adminUserId, module) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`DELETE FROM admin_module_permissions WHERE admin_user_id=$1 AND module=$2 RETURNING id`, [adminUserId, module]);
            if (!rows[0])
                throw new common_1.NotFoundException('Permission grant not found');
            return { ok: true };
        });
    }
    listModulePermissions(adminUserId) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            if (adminUserId) {
                params.push(adminUserId);
                where = 'WHERE admin_user_id=$1';
            }
            const { rows } = await client.query(`SELECT id, admin_user_id, module, granted_by, granted_at FROM admin_module_permissions ${where} ORDER BY granted_at DESC`, params);
            return rows;
        });
    }
};
exports.IdentityService = IdentityService;
exports.IdentityService = IdentityService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        database_service_2.DatabaseService,
        tenant_context_1.TenantContext,
        jwt_1.JwtService])
], IdentityService);
//# sourceMappingURL=identity.service.js.map