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
exports.VisitsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let VisitsService = class VisitsService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
    async ownResidentId(client) {
        const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
        return rows[0]?.id ?? null;
    }
    async register(residentId, dto) {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                if (residentId !== ownId) {
                    throw new common_1.ForbiddenException('Cannot register a visitor for another resident');
                }
            }
            const { rows } = await client.query(`INSERT INTO resident_visits (resident_id, visitor_name, phone, vehicle, plate, scheduled_at, status)
         VALUES ($1,$2,$3,$4,$5,$6,'REGISTERED') RETURNING *`, [residentId, dto.visitor_name, dto.phone ?? null, dto.vehicle ?? null, dto.plate ?? null, dto.scheduled_at]);
            const visit = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_VISIT_REGISTERED, this.tenant.companyId, this.actor(), { resident_id: residentId }, { visit_id: visit.id, visitor_name: visit.visitor_name, scheduled_at: visit.scheduled_at });
            return visit;
        });
    }
    async checkIn(visitId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE resident_visits SET checkin_at=now(), status='ARRIVED' WHERE id=$1 RETURNING *`, [visitId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Visit not found');
            const visit = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.VISIT_ARRIVED, this.tenant.companyId, this.actor(), { resident_id: visit.resident_id }, { visit_id: visit.id, checkin_at: visit.checkin_at });
            return visit;
        });
    }
    async checkOut(visitId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE resident_visits SET checkout_at=now(), status='DEPARTED' WHERE id=$1 RETURNING *`, [visitId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Visit not found');
            const visit = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.VISIT_DEPARTED, this.tenant.companyId, this.actor(), { resident_id: visit.resident_id }, { visit_id: visit.id, checkout_at: visit.checkout_at });
            return visit;
        });
    }
    listForResident(residentId) {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                if (residentId !== ownId) {
                    throw new common_1.ForbiddenException('Cannot view another resident\'s visits');
                }
            }
            const { rows } = await client.query(`SELECT * FROM resident_visits WHERE resident_id=$1 ORDER BY scheduled_at DESC`, [residentId]);
            return rows;
        });
    }
};
exports.VisitsService = VisitsService;
exports.VisitsService = VisitsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], VisitsService);
//# sourceMappingURL=visits.service.js.map