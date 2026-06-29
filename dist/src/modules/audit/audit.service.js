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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const database_service_1 = require("../../common/database/database.service");
/**
 * Single guaranteed subscriber for every domain event (DomainEventBus.publish
 * calls this before fan-out). Writes to the immutable, monthly-partitioned
 * audit_logs table. Uses the system_worker role (BYPASSRLS) since audit spans
 * the company_id of the event, not a request-bound tenant context.
 */
let AuditService = class AuditService {
    constructor(pool) {
        this.pool = pool;
    }
    async recordFromEvent(envelope) {
        const { company_id, actor, event_type, context, payload } = envelope;
        const entityType = Object.keys(context)[0] ?? 'event';
        const entityId = context.contract_id ??
            context.resident_id ??
            context.property_id ??
            context.room_id ??
            context.prospect_id ??
            null;
        await this.pool.query(`INSERT INTO audit_logs
         (company_id, user_id, role, entity_type, entity_id, action, new_value, result, level)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'OK', 2)`, [
            company_id,
            actor.user_id,
            actor.role,
            entityType,
            entityId,
            event_type,
            JSON.stringify(payload),
        ]);
    }
    async query(companyId, filters) {
        const clauses = ['company_id = $1'];
        const params = [companyId];
        if (filters.entityType) {
            params.push(filters.entityType);
            clauses.push(`entity_type = $${params.length}`);
        }
        if (filters.entityId) {
            params.push(filters.entityId);
            clauses.push(`entity_id = $${params.length}`);
        }
        if (filters.from) {
            params.push(filters.from);
            clauses.push(`created_at >= $${params.length}`);
        }
        if (filters.to) {
            params.push(filters.to);
            clauses.push(`created_at <= $${params.length}`);
        }
        const { rows } = await this.pool.query(`SELECT * FROM audit_logs WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT 200`, params);
        return rows;
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], AuditService);
//# sourceMappingURL=audit.service.js.map