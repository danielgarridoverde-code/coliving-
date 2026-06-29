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
exports.VacancyService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let VacancyService = class VacancyService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    async list(status, type) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`company_id=$${params.length}`);
            if (status) {
                params.push(status);
                clauses.push(`status=$${params.length}`);
            }
            if (type) {
                params.push(type);
                clauses.push(`type=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            const { rows } = await client.query(`SELECT * FROM vacancies ${where} ORDER BY created_at DESC`, params);
            return rows;
        });
    }
    /**
     * "Vacancy Fill Pipeline" automation_rule: rank candidates from
     * prospects(APPROVED) + waitlist + referrals by score, publish
     * CandidateInvited for the top N. Called by the VacancyAvailable
     * listener and re-callable manually (e.g. expand_invite after 3d).
     */
    async inviteCandidates(vacancyId, topN = 3) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: vacancyRows } = await client.query(`SELECT * FROM vacancies WHERE id=$1`, [vacancyId]);
            const vacancy = vacancyRows[0];
            if (!vacancy)
                throw new common_1.NotFoundException('Vacancy not found');
            const { rows: candidates } = await client.query(`SELECT id, score FROM prospects
           WHERE status = 'APPROVED'
           ORDER BY score DESC
           LIMIT $1`, [topN]);
            for (const [rank, candidate] of candidates.entries()) {
                await this.bus.publish(domain_events_1.DomainEvent.CANDIDATE_INVITED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { prospect_id: candidate.id, room_id: vacancy.room_id, property_id: vacancy.property_id }, { vacancy_id: vacancyId, rank: rank + 1, score: candidate.score });
            }
            return { vacancy_id: vacancyId, invited: candidates.length };
        });
    }
    /**
     * Candidate accepts -> room is held for them while the contract is drafted.
     * Publishes RoomReserved (room status -> RESERVED), consumed by
     * coliving-leasing to generate the contract.
     */
    async reserveRoom(vacancyId, prospectId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM vacancies WHERE id=$1`, [vacancyId]);
            const vacancy = rows[0];
            if (!vacancy)
                throw new common_1.NotFoundException('Vacancy not found');
            await client.query(`UPDATE rooms SET status='RESERVED' WHERE id=$1`, [vacancy.room_id]);
            await client.query(`UPDATE vacancies SET status='RESERVED' WHERE id=$1`, [vacancyId]);
            await client.query(`UPDATE prospects SET status='CONTRACTED' WHERE id=$1`, [prospectId]);
            await this.bus.publish(domain_events_1.DomainEvent.ROOM_RESERVED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { prospect_id: prospectId, room_id: vacancy.room_id, property_id: vacancy.property_id }, { vacancy_id: vacancyId });
            return { vacancy_id: vacancyId, room_id: vacancy.room_id, prospect_id: prospectId };
        });
    }
};
exports.VacancyService = VacancyService;
exports.VacancyService = VacancyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], VacancyService);
//# sourceMappingURL=vacancy.service.js.map