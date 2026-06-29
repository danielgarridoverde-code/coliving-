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
exports.SharedResourcesService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let SharedResourcesService = class SharedResourcesService {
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
    /** `uq_reservation_slot` enforces no-double-booking; unique violation -> 409. */
    async createReservation(dto) {
        return this.db.withTenantClient(async (client) => {
            let residentId = dto.resident_id;
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                if (!ownId)
                    throw new common_1.NotFoundException('No resident record for this user');
                residentId = ownId;
            }
            const { rows: resourceRows } = await client.query(`SELECT * FROM shared_resources WHERE id=$1`, [dto.resource_id]);
            const resource = resourceRows[0];
            if (!resource)
                throw new common_1.NotFoundException('Shared resource not found');
            let reservation;
            try {
                const { rows } = await client.query(`INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status)
           VALUES ($1,$2,$3,$4,$5,$6,'RESERVED') RETURNING *`, [this.tenant.companyId, dto.resource_id, residentId, dto.start_time, dto.end_time, dto.is_premium ?? false]);
                reservation = rows[0];
            }
            catch (err) {
                if (err instanceof Error && 'code' in err && err.code === '23505') {
                    throw new common_1.ConflictException('This slot is already reserved');
                }
                throw err;
            }
            const countColumn = reservation.is_premium ? 'premium_count' : 'normal_count';
            await client.query(`INSERT INTO equity_scores (resident_id, resource_type, ${countColumn})
         VALUES ($1,$2,1)
         ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${countColumn} = equity_scores.${countColumn} + 1, updated_at=now()`, [residentId, resource.type]);
            await this.bus.publish(domain_events_1.DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(), { resident_id: residentId }, { reservation_id: reservation.id, resource_id: dto.resource_id, start_time: dto.start_time, end_time: dto.end_time, is_premium: reservation.is_premium });
            return reservation;
        });
    }
    /** Resident-initiated cancel (vs. admin release) — both update equity_scores. */
    async cancelReservation(id, reason = 'CANCELLED') {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                if (reason !== 'CANCELLED') {
                    throw new common_1.ForbiddenException('Only an administrator can release or mark a reservation as no-show');
                }
                const { rows: existing } = await client.query(`SELECT resident_id FROM reservations WHERE id=$1`, [id]);
                if (!existing[0])
                    throw new common_1.NotFoundException('Reservation not found');
                const ownId = await this.ownResidentId(client);
                if (existing[0].resident_id !== ownId) {
                    throw new common_1.ForbiddenException('Cannot cancel another resident\'s reservation');
                }
            }
            const { rows } = await client.query(`UPDATE reservations SET status=$2 WHERE id=$1 RETURNING *`, [id, reason === 'NO_SHOW' ? 'NO_SHOW' : 'CANCELLED']);
            const reservation = rows[0];
            if (!reservation)
                throw new common_1.NotFoundException('Reservation not found');
            const { rows: resourceRows } = await client.query(`SELECT type FROM shared_resources WHERE id=$1`, [reservation.resource_id]);
            const resourceType = resourceRows[0].type;
            const column = reason === 'NO_SHOW' ? 'no_shows' : reason === 'RELEASED' ? 'releases' : 'cancellations';
            await client.query(`INSERT INTO equity_scores (resident_id, resource_type, ${column})
         VALUES ($1,$2,1)
         ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${column} = equity_scores.${column} + 1, updated_at=now()`, [reservation.resident_id, resourceType]);
            const event = reason === 'NO_SHOW'
                ? domain_events_1.DomainEvent.NO_SHOW_RECORDED
                : reason === 'RELEASED'
                    ? domain_events_1.DomainEvent.RESERVATION_RELEASED
                    : domain_events_1.DomainEvent.RESERVATION_CANCELLED;
            await this.bus.publish(event, this.tenant.companyId, this.actor(), { resident_id: reservation.resident_id }, { reservation_id: reservation.id, resource_id: reservation.resource_id });
            if (reason !== 'CANCELLED') {
                await this.bus.publish(domain_events_1.DomainEvent.PREMIUM_SLOT_AVAILABLE, this.tenant.companyId, { user_id: null, role: 'SYSTEM' }, {}, { resource_id: reservation.resource_id, slot_start: reservation.start_time, slot_end: reservation.end_time });
            }
            return reservation;
        });
    }
    getEquityScore(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                if (residentId !== ownId) {
                    throw new common_1.ForbiddenException('Cannot view another resident\'s equity score');
                }
            }
            const { rows } = await client.query(`SELECT * FROM equity_scores WHERE resident_id=$1`, [residentId]);
            return rows;
        });
    }
    listReservations(resourceId) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`res.company_id=$${params.length}`);
            if (resourceId) {
                params.push(resourceId);
                clauses.push(`res.resource_id=$${params.length}`);
            }
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                params.push(ownId);
                clauses.push(`res.resident_id=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            const limit = '';
            const { rows } = await client.query(`SELECT res.*, sr.name AS resource_name, sr.type AS resource_type, sr.property_id,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM reservations res
           JOIN shared_resources sr ON sr.id = res.resource_id
           JOIN residents r ON r.id = res.resident_id
           JOIN users u ON u.id = r.user_id
           ${where}
          ORDER BY res.start_time DESC ${limit}`, params);
            return rows;
        });
    }
};
exports.SharedResourcesService = SharedResourcesService;
exports.SharedResourcesService = SharedResourcesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], SharedResourcesService);
//# sourceMappingURL=shared-resources.service.js.map