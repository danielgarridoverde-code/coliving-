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
var VacancyListeners_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VacancyListeners = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * Event listeners run outside any HTTP request, so they use the raw pool
 * with `system_worker` (BYPASSRLS) rather than the request-scoped
 * DatabaseService/TenantContext — mirrors finance-ops's ContractActivatedListener.
 */
let VacancyListeners = VacancyListeners_1 = class VacancyListeners {
    constructor(sys, bus) {
        this.sys = sys;
        this.bus = bus;
        this.logger = new common_1.Logger(VacancyListeners_1.name);
    }
    async onNonRenewalDeclared(envelope) {
        const { room_id, property_id, contract_id } = envelope.context;
        if (!room_id) {
            this.logger.warn(`NON_RENEWAL_DECLARED: missing room_id in context (event_id=${envelope.event_id}), skipping`);
            return;
        }
        const vacancyId = await this.sys.withSystemClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO vacancies (company_id, room_id, property_id, type, available_date, reason, status)
         VALUES ($1,$2,$3,'FUTURE',$4,'NO_RENEWAL','OPEN')
         RETURNING id`, [envelope.company_id, room_id, property_id, envelope.payload.effective_date ?? null]);
            return rows[0].id;
        });
        await this.bus.publish(domain_events_1.DomainEvent.VACANCY_FUTURE_CREATED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { room_id, property_id, contract_id }, { vacancy_id: vacancyId, available_date: envelope.payload.effective_date, reason: 'NO_RENEWAL' });
    }
    /**
     * CheckOutCompleted -> VacancyAvailable. Resolves any existing FUTURE
     * vacancy for the room (or creates a new AVAILABLE one), sets room
     * status, then immediately kicks off candidate ranking.
     */
    async onCheckOutCompleted(envelope) {
        const { room_id, property_id, contract_id } = envelope.context;
        if (!room_id) {
            this.logger.warn(`CHECK_OUT_COMPLETED: missing room_id in context (event_id=${envelope.event_id}), skipping`);
            return;
        }
        const vacancyId = await this.sys.withSystemClient(async (client) => {
            const { rows: existing } = await client.query(`UPDATE vacancies SET type='AVAILABLE', status='OPEN', available_date=CURRENT_DATE
           WHERE room_id=$1 AND type='FUTURE' AND status='OPEN'
           RETURNING id`, [room_id]);
            let vid;
            if (existing[0]) {
                vid = existing[0].id;
            }
            else {
                const { rows } = await client.query(`INSERT INTO vacancies (company_id, room_id, property_id, type, available_date, reason, status)
           VALUES ($1,$2,$3,'AVAILABLE',CURRENT_DATE,'TERMINATION','OPEN')
           RETURNING id`, [envelope.company_id, room_id, property_id]);
                vid = rows[0].id;
            }
            await client.query(`UPDATE rooms SET status='AVAILABLE' WHERE id=$1`, [room_id]);
            return vid;
        });
        await this.bus.publish(domain_events_1.DomainEvent.VACANCY_AVAILABLE, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { room_id, property_id, contract_id }, { vacancy_id: vacancyId });
    }
    /**
     * VacancyAvailable -> immediately rank & invite top 3 candidates
     * ("Vacancy Fill Pipeline" automation_rule, step 1-2). The "expand to
     * top 10 after 3 days if still vacant" step is left to the automation
     * engine's scheduled re-evaluation (workflow_instances), not here.
     */
    async onVacancyAvailable(envelope) {
        const candidates = await this.sys.withSystemClient(async (client) => {
            const { rows } = await client.query(`SELECT id, score FROM prospects WHERE company_id=$1 AND status='APPROVED' ORDER BY score DESC LIMIT 3`, [envelope.company_id]);
            return rows;
        });
        for (const [rank, candidate] of candidates.entries()) {
            await this.bus.publish(domain_events_1.DomainEvent.CANDIDATE_INVITED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { prospect_id: candidate.id, room_id: envelope.context.room_id, property_id: envelope.context.property_id }, { vacancy_id: envelope.payload.vacancy_id, rank: rank + 1, score: candidate.score });
        }
    }
};
exports.VacancyListeners = VacancyListeners;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.NON_RENEWAL_DECLARED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VacancyListeners.prototype, "onNonRenewalDeclared", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CHECK_OUT_COMPLETED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VacancyListeners.prototype, "onCheckOutCompleted", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.VACANCY_AVAILABLE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VacancyListeners.prototype, "onVacancyAvailable", null);
exports.VacancyListeners = VacancyListeners = VacancyListeners_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService,
        event_bus_service_1.DomainEventBus])
], VacancyListeners);
//# sourceMappingURL=vacancy.listeners.js.map