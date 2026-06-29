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
exports.IntelligenceService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let IntelligenceService = class IntelligenceService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    listInsights(status) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const clauses = [`company_id=$1`];
            if (status) {
                params.push(status);
                clauses.push(`status=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM insights WHERE ${clauses.join(' AND ')} ORDER BY generated_at DESC`, params);
            return rows;
        });
    }
    async setInsightStatus(id, status) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE insights SET status=$2 WHERE id=$1 AND company_id=$3 RETURNING *`, [id, status, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Insight not found');
            return rows[0];
        });
    }
    listRecommendations(status) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const clauses = [`company_id=$1`];
            if (status) {
                params.push(status);
                clauses.push(`status=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM recommendations WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC`, params);
            return rows;
        });
    }
    /**
     * Applying a recommendation either creates a follow-up `tasks` row for a
     * human (default) or, for the FILL_VACANCY action_type, re-emits
     * CandidateInvited handled by coliving-crm-vacancy.
     */
    async applyRecommendation(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM recommendations WHERE id=$1`, [id]);
            const recommendation = rows[0];
            if (!recommendation)
                throw new common_1.NotFoundException('Recommendation not found');
            const { rows: taskRows } = await client.query(`INSERT INTO tasks (company_id, type, related_entity_type, related_entity_id, status)
         VALUES ($1,$2,'recommendation',$3,'PENDING') RETURNING *`, [this.tenant.companyId, recommendation.action_type, recommendation.id]);
            await client.query(`UPDATE recommendations SET status='APPLIED', linked_task_id=$2 WHERE id=$1`, [id, taskRows[0].id]);
            await this.bus.publish(domain_events_1.DomainEvent.RECOMMENDATION_APPLIED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, {}, { recommendation_id: id, task_id: taskRows[0].id });
            return { recommendation_id: id, task_id: taskRows[0].id };
        });
    }
    listForecasts(scopeId, metric) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`company_id=$${params.length}`);
            if (scopeId) {
                params.push(scopeId);
                clauses.push(`scope_id=$${params.length}`);
            }
            if (metric) {
                params.push(metric);
                clauses.push(`metric=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            const { rows } = await client.query(`SELECT * FROM forecasts ${where} ORDER BY period`, params);
            return rows;
        });
    }
};
exports.IntelligenceService = IntelligenceService;
exports.IntelligenceService = IntelligenceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], IntelligenceService);
//# sourceMappingURL=intelligence.service.js.map