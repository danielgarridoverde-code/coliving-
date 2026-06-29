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
exports.ConfigDomainService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let ConfigDomainService = class ConfigDomainService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    list(scopeType, scopeId) {
        return this.db.withTenantClient(async (client) => {
            const conditions = [];
            const params = [];
            if (scopeType) {
                params.push(scopeType);
                conditions.push(`scope_type=$${params.length}`);
            }
            if (scopeId) {
                params.push(scopeId);
                conditions.push(`scope_id=$${params.length}`);
            }
            const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
            const { rows } = await client.query(`SELECT * FROM settings ${where} ORDER BY key`, params);
            return rows;
        });
    }
    upsert(scopeType, scopeId, key, value) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO settings (company_id, scope_type, scope_id, key, value, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (scope_type, (COALESCE(scope_id, '00000000-0000-0000-0000-000000000000'::uuid)), key)
         DO UPDATE SET value=EXCLUDED.value, updated_by=EXCLUDED.updated_by, updated_at=now()
         RETURNING *`, [this.tenant.companyId, scopeType, scopeId, key, JSON.stringify(value), this.tenant.userId]);
            return rows[0];
        });
    }
};
exports.ConfigDomainService = ConfigDomainService;
exports.ConfigDomainService = ConfigDomainService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], ConfigDomainService);
//# sourceMappingURL=config.service.js.map