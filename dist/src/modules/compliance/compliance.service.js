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
exports.ComplianceService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let ComplianceService = class ComplianceService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    // ---------------------------------------------------------------------
    // Penalties
    // ---------------------------------------------------------------------
    async createPenalty(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: fileRows } = await client.query(`SELECT id FROM files WHERE id=$1`, [dto.evidence_file_id]);
            if (!fileRows[0])
                throw new common_1.NotFoundException('evidence_file_id does not reference an existing file');
            const { rows } = await client.query(`INSERT INTO penalties (company_id, contract_id, resident_id, type, amount, reason, evidence_file_id, responsible_user_id, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING') RETURNING *`, [this.tenant.companyId, dto.contract_id, dto.resident_id, dto.type, dto.amount, dto.reason, dto.evidence_file_id, this.tenant.userId]);
            const penalty = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.PENALTY_CREATED, this.tenant.companyId, this.actor(), { contract_id: dto.contract_id, resident_id: dto.resident_id }, { penalty_id: penalty.id, type: penalty.type, amount: penalty.amount });
            return penalty;
        });
    }
    async setPenaltyStatus(id, status) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE penalties SET status=$2 WHERE id=$1 RETURNING *`, [id, status]);
            if (!rows[0])
                throw new common_1.NotFoundException('Penalty not found');
            const penalty = rows[0];
            if (status === 'CLOSED' || status === 'PAID') {
                await this.bus.publish(domain_events_1.DomainEvent.PENALTY_RESOLVED, this.tenant.companyId, this.actor(), { contract_id: penalty.contract_id, resident_id: penalty.resident_id }, { penalty_id: penalty.id, status });
            }
            return penalty;
        });
    }
    // ---------------------------------------------------------------------
    // Warnings
    // ---------------------------------------------------------------------
    /**
     * Escalation: level = count of warnings for this resident in the last
     * 90 days + 1, capped at 3. Publishes WarningIssued.
     */
    async createWarning(residentId, ruleId, description) {
        return this.db.withTenantClient(async (client) => {
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM warnings WHERE resident_id=$1 AND created_at > now() - interval '90 days'`, [residentId]);
            const level = Math.min(3, Number(countRows[0].n) + 1);
            const { rows } = await client.query(`INSERT INTO warnings (resident_id, rule_id, level, description) VALUES ($1,$2,$3,$4) RETURNING *`, [residentId, ruleId ?? null, level, description]);
            const warning = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.WARNING_ISSUED, this.tenant.companyId, this.actor(), { resident_id: residentId }, { warning_id: warning.id, level, description });
            return warning;
        });
    }
    listWarnings(residentId) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            if (residentId) {
                params.push(residentId);
                where = 'WHERE w.resident_id=$1';
            }
            const { rows } = await client.query(`SELECT w.*, u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                ru.type AS rule_type, ru.description AS rule_description
           FROM warnings w
           JOIN residents res ON res.id = w.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rules ru ON ru.id = w.rule_id
           ${where}
          ORDER BY w.created_at DESC`, params);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Rules
    // ---------------------------------------------------------------------
    listRules() {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM rules ORDER BY type`);
            return rows;
        });
    }
    async createRule(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO rules (company_id, type, description) VALUES ($1,$2,$3) RETURNING *`, [this.tenant.companyId, dto.type, dto.description]);
            return rows[0];
        });
    }
};
exports.ComplianceService = ComplianceService;
exports.ComplianceService = ComplianceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], ComplianceService);
//# sourceMappingURL=compliance.service.js.map