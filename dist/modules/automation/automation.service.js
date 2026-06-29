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
exports.AutomationService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let AutomationService = class AutomationService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    createRule(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO automation_rules (company_id, name, trigger_type, trigger_definition, action_sequence)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`, [this.tenant.companyId, dto.name, dto.trigger_type, JSON.stringify(dto.trigger_definition), JSON.stringify(dto.action_sequence)]);
            return rows[0];
        });
    }
    listRules(active) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const clauses = [`company_id=$1`];
            if (active !== undefined) {
                params.push(active);
                clauses.push(`active=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM automation_rules WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC`, params);
            return rows;
        });
    }
    setRuleActive(id, active) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE automation_rules SET active=$2 WHERE id=$1 AND company_id=$3 RETURNING *`, [id, active, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Rule not found');
            return rows[0];
        });
    }
    listWorkflowInstances(status, relatedEntityId) {
        return this.db.withTenantReadClient(async (client) => {
            const conditions = [];
            const params = [];
            params.push(this.tenant.companyId);
            conditions.push(`company_id=$${params.length}`);
            if (status) {
                params.push(status);
                conditions.push(`status=$${params.length}`);
            }
            if (relatedEntityId) {
                params.push(relatedEntityId);
                conditions.push(`related_entity_id=$${params.length}`);
            }
            const where = `WHERE ${conditions.join(' AND ')}`;
            const { rows } = await client.query(`SELECT * FROM workflow_instances ${where} ORDER BY started_at DESC`, params);
            return rows;
        });
    }
};
exports.AutomationService = AutomationService;
exports.AutomationService = AutomationService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], AutomationService);
//# sourceMappingURL=automation.service.js.map