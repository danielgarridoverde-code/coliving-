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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const system_database_service_1 = require("../../common/database/system-database.service");
const domain_events_1 = require("../../common/events/domain-events");
/**
 * Single guaranteed subscriber for every domain event (DomainEventBus.publish
 * calls this before fan-out). Writes to the immutable, monthly-partitioned
 * audit_logs table. Uses system_worker (BYPASSRLS) since audit spans the
 * company_id of the event, not a request-bound tenant context.
 *
 * audit_logs.category: 'OPERATIONAL' for resident/operations events visible to
 * ADMIN; 'FINANCIAL' for investment/analytics events visible to OWNER only.
 * audit_logs.resident_id: populated when context.resident_id is present so the
 * resident timeline endpoint can filter efficiently.
 */
let AuditService = class AuditService {
    constructor(sys) {
        this.sys = sys;
        // Dedicated pool for audit writes (B-010): isolated from the main request pool
        // so fire-and-forget audit tasks cannot starve concurrent request handlers.
        this.auditPool = new pg_1.Pool({
            connectionString: process.env.DATABASE_URL,
            max: 5,
            idleTimeoutMillis: 30_000,
            connectionTimeoutMillis: 5_000,
        });
    }
    async onModuleDestroy() {
        await this.auditPool.end();
    }
    async withAuditClient(fn) {
        const client = await this.auditPool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const result = await fn(client);
            await client.query('COMMIT');
            return result;
        }
        catch (err) {
            await client.query('ROLLBACK').catch(() => { });
            throw err;
        }
        finally {
            client.release();
        }
    }
    async recordFromEvent(envelope) {
        const { company_id, actor, event_type, context, payload } = envelope;
        // entity_type is the highest-priority key present in context; entity_id is its value.
        // Priority order keeps entity_type/entity_id semantically consistent.
        const ENTITY_PRIORITY = ['contract_id', 'resident_id', 'prospect_id', 'property_id', 'room_id'];
        const entityType = ENTITY_PRIORITY.find((k) => context[k] != null) ?? (Object.keys(context)[0] ?? 'event');
        const entityId = context[entityType] ?? null;
        const residentId = context.resident_id ?? null;
        const category = domain_events_1.FINANCIAL_AUDIT_EVENTS.has(event_type) ? 'FINANCIAL' : 'OPERATIONAL';
        await this.withAuditClient(async (client) => {
            await client.query(`INSERT INTO audit_logs
           (company_id, user_id, role, entity_type, entity_id, action, new_value, result, level, resident_id, category)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'OK', 2, $8, $9)`, [
                company_id,
                actor.user_id,
                actor.role,
                entityType,
                entityId,
                event_type,
                JSON.stringify(payload),
                residentId,
                category,
            ]);
        });
    }
    /** OWNER-only: full audit log query for a company. */
    async query(companyId, filters) {
        return this.sys.withSystemClient(async (client) => {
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
            const { rows } = await client.query(`SELECT * FROM audit_logs WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT 200`, params);
            return rows;
        });
    }
    /**
     * Resident timeline — OPERATIONAL events for a specific resident.
     * callerIsOwner=true returns all categories (OWNER can see financial too).
     */
    async queryTimeline(companyId, residentId, callerIsOwner) {
        return this.sys.withSystemClient(async (client) => {
            const clauses = ['company_id = $1', 'resident_id = $2'];
            const params = [companyId, residentId];
            if (!callerIsOwner) {
                params.push('OPERATIONAL');
                clauses.push(`category = $${params.length}`);
            }
            const { rows } = await client.query(`SELECT id, entity_type, entity_id, action, new_value, result, category, created_at
         FROM audit_logs WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT 100`, params);
            return rows;
        });
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService])
], AuditService);
//# sourceMappingURL=audit.service.js.map