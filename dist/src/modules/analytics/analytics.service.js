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
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
/**
 * Read-only reporting layer — serves directly from the snapshot tables
 * populated by PeriodClosedListener (now triggered by SchedulerService's
 * monthly cron, not a manual endpoint).
 */
let AnalyticsService = class AnalyticsService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    getPropertyReport(propertyId, from, to) {
        return this.db.withTenantClient(async (client) => {
            const params = [propertyId];
            const clauses = [`scope_type='PROPERTY'`, `scope_id=$1`];
            if (from) {
                params.push(from);
                clauses.push(`period >= $${params.length}`);
            }
            if (to) {
                params.push(to);
                clauses.push(`period <= $${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM financial_metric_snapshots WHERE ${clauses.join(' AND ')} ORDER BY period`, params);
            return rows;
        });
    }
    getRoomReport(roomId, from, to) {
        return this.db.withTenantClient(async (client) => {
            const params = [roomId];
            const clauses = [`scope_type='ROOM'`, `scope_id=$1`];
            if (from) {
                params.push(from);
                clauses.push(`period >= $${params.length}`);
            }
            if (to) {
                params.push(to);
                clauses.push(`period <= $${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM financial_metric_snapshots WHERE ${clauses.join(' AND ')} ORDER BY period`, params);
            return rows;
        });
    }
    getPortfolioSnapshots(from, to) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            const clauses = [];
            if (from) {
                params.push(from);
                clauses.push(`period >= $${params.length}`);
            }
            if (to) {
                params.push(to);
                clauses.push(`period <= $${params.length}`);
            }
            const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
            const { rows } = await client.query(`SELECT * FROM portfolio_snapshots ${where} ORDER BY period`, params);
            return rows;
        });
    }
    getLatestPortfolioSnapshot() {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM portfolio_snapshots ORDER BY period DESC LIMIT 1`);
            return rows[0] ?? null;
        });
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map