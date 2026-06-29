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
exports.CrmService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
/**
 * Scoring weights — placeholder for the `settings` table-driven config
 * mentioned in the skill (scope_type='COMPANY', key='crm.scoring_weights').
 * Produces a 0-100 score from prospect attributes.
 */
function scoreProspect(p) {
    let score = 50;
    if (p.monthly_income && p.monthly_income > 0) {
        score += Math.min(20, p.monthly_income / 500); // income signal, capped
    }
    if (p.tenure_months)
        score += Math.min(10, p.tenure_months / 6);
    if (p.stay_duration_months && p.stay_duration_months >= 6)
        score += 10;
    if (p.referred_by_resident_id)
        score += 10;
    if (p.smoker)
        score -= 10;
    return Math.max(0, Math.min(100, Math.round(score)));
}
let CrmService = class CrmService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    // ---------------------------------------------------------------------
    // Prospects
    // ---------------------------------------------------------------------
    async createProspect(dto) {
        const score = scoreProspect(dto);
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO prospects
           (company_id, first_name, last_name, phone, email, dob, address, employer, job_title,
            tenure_months, monthly_income, desired_move_in, stay_duration_months, move_reason,
            vehicle, plate, pets, smoker, source, referred_by_resident_id, score, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,'NEW')
         RETURNING *`, [
                this.tenant.companyId, dto.first_name, dto.last_name, dto.phone, dto.email, dto.dob,
                dto.address, dto.employer, dto.job_title, dto.tenure_months, dto.monthly_income,
                dto.desired_move_in, dto.stay_duration_months, dto.move_reason, dto.vehicle, dto.plate,
                dto.pets ?? false, dto.smoker ?? false, dto.source, dto.referred_by_resident_id, score,
            ]);
            const prospect = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_CREATED, this.tenant.companyId, this.actor(), { prospect_id: prospect.id }, { source: prospect.source, score });
            await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_SCORED, this.tenant.companyId, this.actor(), { prospect_id: prospect.id }, { score, factors: { tenure_months: dto.tenure_months, monthly_income: dto.monthly_income, referred: !!dto.referred_by_resident_id } });
            if (prospect.referred_by_resident_id) {
                await client.query(`INSERT INTO referrals (resident_id, prospect_id, status) VALUES ($1,$2,'PENDING')
           ON CONFLICT (resident_id, prospect_id) DO NOTHING`, [prospect.referred_by_resident_id, prospect.id]);
                await this.bus.publish(domain_events_1.DomainEvent.REFERRAL_CREATED, this.tenant.companyId, this.actor(), { prospect_id: prospect.id, resident_id: prospect.referred_by_resident_id }, {});
            }
            return prospect;
        });
    }
    async findProspect(id) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM prospects WHERE id=$1 AND company_id=$2`, [id, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Prospect not found');
            return rows[0];
        });
    }
    async listProspects(status) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const conditions = ['company_id=$1'];
            if (status) {
                params.push(status);
                conditions.push(`status=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM prospects WHERE ${conditions.join(' AND ')} ORDER BY score DESC, created_at ASC LIMIT 100`, params);
            return rows;
        });
    }
    /**
     * Status transitions. APPROVED/REJECTED publish events that the
     * vacancy pipeline and waitlist consume.
     */
    async setProspectStatus(id, status, reason) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE prospects SET status=$2 WHERE id=$1 RETURNING *`, [id, status]);
            if (!rows[0])
                throw new common_1.NotFoundException('Prospect not found');
            const prospect = rows[0];
            if (status === 'APPROVED') {
                await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_APPROVED, this.tenant.companyId, this.actor(), { prospect_id: id }, { approved_by: this.tenant.userId });
            }
            else if (status === 'REJECTED') {
                await client.query(`INSERT INTO waitlist (prospect_id, status, priority) VALUES ($1,'ACTIVE',0)
           ON CONFLICT (prospect_id) DO NOTHING`, [id]);
                await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_REJECTED, this.tenant.companyId, this.actor(), { prospect_id: id }, { reason });
                await this.bus.publish(domain_events_1.DomainEvent.WAITLIST_ENTRY_ADDED, this.tenant.companyId, this.actor(), { prospect_id: id }, { priority: 0 });
            }
            return prospect;
        });
    }
    // ---------------------------------------------------------------------
    // Visits
    // ---------------------------------------------------------------------
    async scheduleVisit(prospectId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO prospect_visits (prospect_id, scheduled_at) VALUES ($1,$2) RETURNING *`, [prospectId, dto.scheduled_at]);
            const visit = rows[0];
            await client.query(`UPDATE prospects SET status='APPROVED_FOR_VISIT' WHERE id=$1 AND status='NEW'`, [prospectId]);
            await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_VISIT_SCHEDULED, this.tenant.companyId, this.actor(), { prospect_id: prospectId }, { visit_id: visit.id, scheduled_at: visit.scheduled_at });
            return visit;
        });
    }
    async completeVisit(visitId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE prospect_visits
           SET checkout_at=now(), interest=$2, compatibility=$3, observations=$4, result=$5
         WHERE id=$1 RETURNING *`, [visitId, dto.interest, dto.compatibility, dto.observations, dto.result]);
            if (!rows[0])
                throw new common_1.NotFoundException('Visit not found');
            const visit = rows[0];
            await client.query(`UPDATE prospects SET status='VISITED' WHERE id=$1`, [visit.prospect_id]);
            await this.bus.publish(domain_events_1.DomainEvent.PROSPECT_VISIT_COMPLETED, this.tenant.companyId, this.actor(), { prospect_id: visit.prospect_id }, { visit_id: visit.id, interest: visit.interest, compatibility: visit.compatibility, result: visit.result });
            return visit;
        });
    }
    // ---------------------------------------------------------------------
    // Referrals / Waitlist (read endpoints — writes happen inline above
    // and via CandidateInvited/contract flows in coliving-vacancy)
    // ---------------------------------------------------------------------
    async listReferrals(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM referrals WHERE resident_id=$1`, [residentId]);
            return rows;
        });
    }
    async listWaitlist() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT w.*, p.first_name, p.last_name, p.score
           FROM waitlist w JOIN prospects p ON p.id = w.prospect_id
          WHERE w.status='ACTIVE' AND p.company_id=$1 ORDER BY w.priority DESC, p.score DESC`, [this.tenant.companyId]);
            return rows;
        });
    }
};
exports.CrmService = CrmService;
exports.CrmService = CrmService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], CrmService);
//# sourceMappingURL=crm.service.js.map