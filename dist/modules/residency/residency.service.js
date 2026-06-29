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
exports.ResidencyService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
const files_service_1 = require("../files/files.service");
const audit_service_1 = require("../audit/audit.service");
let ResidencyService = class ResidencyService {
    constructor(db, tenant, bus, files, audit) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
        this.files = files;
        this.audit = audit;
    }
    /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
    async ownResidentId(client) {
        const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
        return rows[0]?.id ?? null;
    }
    /** ADMIN may access any resident's records; RESIDENT only their own. */
    async assertResidentAccess(client, residentId) {
        if (this.tenant.role === 'RESIDENT') {
            const ownId = await this.ownResidentId(client);
            if (residentId !== ownId) {
                throw new common_1.ForbiddenException("Cannot access another resident's records");
            }
        }
    }
    /**
     * Onboards a new resident: creates the `users` row (role RESIDENT) and the
     * matching `residents` row in one transaction. Status starts at PROSPECT —
     * CONTRACT_ACTIVATED moves it to ACTIVE and assigns the room (see
     * ResidencyListeners.onContractActivated). Use assignRoom() for ad-hoc
     * room moves outside the lease flow.
     */
    async createResident(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: userRows } = await client.query(`INSERT INTO users (company_id, username, email, phone, first_name, last_name, role, pin_hash)
         VALUES ($1,$2,$3,$4,$5,$6,'RESIDENT', crypt($7, gen_salt('bf')))
         RETURNING id, company_id, username, email, phone, first_name, last_name, role, status, created_at`, [this.tenant.companyId, dto.username ?? null, dto.email ?? null, dto.phone ?? null, dto.first_name, dto.last_name, dto.pin]);
            const user = userRows[0];
            const { rows: residentRows } = await client.query(`INSERT INTO residents (company_id, user_id, status, birthday)
         VALUES ($1,$2,'PROSPECT',$3) RETURNING *`, [this.tenant.companyId, user.id, dto.birthday ?? null]);
            return { user, resident: residentRows[0] };
        });
    }
    /**
     * Edits resident-owned profile fields only. Does NOT touch `status`,
     * `room_id`, `move_in_date`/`move_out_date` (owned by the lease/checkout
     * lifecycle and #3/#4/#5), nor `username`/`role`/account `status`
     * (Identity's domain).
     */
    async updateResident(residentId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM residents WHERE id=$1`, [residentId]);
            const resident = rows[0];
            if (!resident)
                throw new common_1.NotFoundException('Resident not found');
            if (dto.first_name !== undefined || dto.last_name !== undefined || dto.email !== undefined || dto.phone !== undefined) {
                await client.query(`UPDATE users SET
             first_name = COALESCE($2, first_name),
             last_name  = COALESCE($3, last_name),
             email      = COALESCE($4, email),
             phone      = COALESCE($5, phone)
           WHERE id=$1`, [resident.user_id, dto.first_name ?? null, dto.last_name ?? null, dto.email ?? null, dto.phone ?? null]);
            }
            if (dto.birthday !== undefined) {
                await client.query(`UPDATE residents SET birthday=$2 WHERE id=$1`, [residentId, dto.birthday]);
            }
            const { rows: result } = await client.query(`SELECT r.*, u.first_name, u.last_name, u.email, u.phone
           FROM residents r JOIN users u ON u.id = r.user_id
          WHERE r.id=$1`, [residentId]);
            return result[0];
        });
    }
    /**
     * Administrative suspension (ACTIVE -> SUSPENDED). Distinct from EGRESSED,
     * which is owned exclusively by the lease checkout flow
     * (see ResidencyListeners.onCheckOutCompleted) — suspension does not
     * affect move-out dates or room occupancy.
     */
    async deactivateResident(residentId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM residents WHERE id=$1`, [residentId]);
            const resident = rows[0];
            if (!resident)
                throw new common_1.NotFoundException('Resident not found');
            if (resident.status !== 'ACTIVE') {
                throw new common_1.ConflictException(`Cannot suspend a resident with status ${resident.status}`);
            }
            const { rows: updated } = await client.query(`UPDATE residents SET status='SUSPENDED' WHERE id=$1 RETURNING *`, [residentId]);
            await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_SUSPENDED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { resident_id: residentId }, {});
            return updated[0];
        });
    }
    /** Reverses an administrative suspension (SUSPENDED -> ACTIVE). */
    async reactivateResident(residentId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM residents WHERE id=$1`, [residentId]);
            const resident = rows[0];
            if (!resident)
                throw new common_1.NotFoundException('Resident not found');
            if (resident.status !== 'SUSPENDED') {
                throw new common_1.ConflictException(`Cannot reactivate a resident with status ${resident.status}`);
            }
            const { rows: updated } = await client.query(`UPDATE residents SET status='ACTIVE' WHERE id=$1 RETURNING *`, [residentId]);
            await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_REACTIVATED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { resident_id: residentId }, {});
            return updated[0];
        });
    }
    /** Ad-hoc room (re)assignment — frees the previous room and marks the new one OCCUPIED. */
    async assignRoom(residentId, roomId) {
        return this.db.withTenantClient(async (client) => {
            const { rows: residentRows } = await client.query(`SELECT * FROM residents WHERE id=$1`, [residentId]);
            const resident = residentRows[0];
            if (!resident)
                throw new common_1.NotFoundException('Resident not found');
            const { rows: roomRows } = await client.query(`SELECT * FROM rooms WHERE id=$1`, [roomId]);
            const room = roomRows[0];
            if (!room)
                throw new common_1.NotFoundException('Room not found');
            if (room.status !== 'AVAILABLE') {
                throw new common_1.ConflictException('Room is not available');
            }
            const previousRoomId = resident.room_id;
            await client.query(`UPDATE residents SET room_id=$2 WHERE id=$1`, [residentId, roomId]);
            await client.query(`UPDATE rooms SET status='OCCUPIED' WHERE id=$1`, [roomId]);
            if (previousRoomId) {
                await client.query(`UPDATE rooms SET status='AVAILABLE' WHERE id=$1`, [previousRoomId]);
            }
            await this.bus.publish(domain_events_1.DomainEvent.NEW_OCCUPATION, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { resident_id: residentId, room_id: roomId, property_id: room.property_id }, { previous_room_id: previousRoomId ?? null });
            return { resident_id: residentId, room_id: roomId, previous_room_id: previousRoomId ?? null };
        });
    }
    /** Resident roster for the Residents List screen. */
    async listResidents(status, limit = 50, offset = 0, propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const clauses = ['r.company_id=$1'];
            if (status) {
                params.push(status);
                clauses.push(`r.status=$${params.length}`);
            }
            if (propertyId) {
                params.push(propertyId);
                clauses.push(`p.id=$${params.length}`);
            }
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT r.id, r.user_id, r.room_id, r.status, r.move_in_date, r.move_out_date,
                u.first_name, u.last_name, u.email, u.phone,
                rm.name AS room_name, p.id AS property_id, p.name AS property_name,
                COUNT(*) OVER() AS total_count
           FROM residents r
           JOIN users u ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = r.room_id
           LEFT JOIN properties p ON p.id = rm.property_id
          WHERE ${clauses.join(' AND ')}
          ORDER BY u.first_name, u.last_name
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    /**
     * "Expediente" — full read-only aggregate for a resident, used by the
     * UI's resident detail page. No writes happen here.
     */
    async getProfile(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: residentRows } = await client.query(`SELECT r.*, u.first_name, u.last_name, u.email, u.phone,
                rm.name AS room_name, p.id AS property_id, p.name AS property_name
           FROM residents r
           JOIN users u ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = r.room_id
           LEFT JOIN properties p ON p.id = rm.property_id
          WHERE r.id=$1`, [residentId]);
            const resident = residentRows[0];
            if (!resident)
                throw new common_1.NotFoundException('Resident not found');
            if (this.tenant.role === 'RESIDENT' && resident.user_id !== this.tenant.userId) {
                throw new common_1.ForbiddenException('Cannot view another resident\'s profile');
            }
            const [contracts, obligations, payments, penalties, tickets, visits, renewals] = await Promise.all([
                client.query(`SELECT * FROM contracts WHERE resident_id=$1 ORDER BY created_at DESC`, [residentId]),
                client.query(`SELECT po.* FROM payment_obligations po
             JOIN contracts c ON c.id = po.contract_id
            WHERE c.resident_id=$1 ORDER BY po.due_date DESC`, [residentId]),
                client.query(`SELECT * FROM payments WHERE resident_id=$1 ORDER BY payment_date DESC`, [residentId]),
                client.query(`SELECT * FROM penalties WHERE resident_id=$1 ORDER BY created_at DESC`, [residentId]),
                client.query(`SELECT * FROM tickets WHERE resident_id=$1 ORDER BY created_at DESC`, [residentId]),
                client.query(`SELECT * FROM prospect_visits WHERE prospect_id IN (SELECT id FROM prospects WHERE referred_by_resident_id=$1)`, [residentId]),
                client.query(`SELECT rp.* FROM renewal_processes rp
             JOIN contracts c ON c.id = rp.contract_id
            WHERE c.resident_id=$1 ORDER BY rp.created_at DESC`, [residentId]),
            ]);
            return {
                resident,
                contracts: contracts.rows,
                payment_obligations: obligations.rows,
                payments: payments.rows,
                penalties: penalties.rows,
                tickets: tickets.rows,
                referral_visits: visits.rows,
                renewal_processes: renewals.rows,
            };
        });
    }
    /** Self-service "Expediente" for the resident portal — resolves the caller's own resident record. */
    async getOwnProfile() {
        const ownId = await this.db.withTenantReadClient((client) => this.ownResidentId(client));
        if (!ownId)
            throw new common_1.NotFoundException('No resident record for this user');
        return this.getProfile(ownId);
    }
    /** Emergency contacts — ADMIN any resident, RESIDENT own only (capability #7). */
    async listEmergencyContacts(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows } = await client.query(`SELECT * FROM resident_emergency_contacts WHERE resident_id=$1 ORDER BY is_primary DESC, created_at`, [residentId]);
            return rows;
        });
    }
    async createEmergencyContact(residentId, dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            if (dto.is_primary) {
                await client.query(`UPDATE resident_emergency_contacts SET is_primary=false WHERE resident_id=$1`, [residentId]);
            }
            const { rows } = await client.query(`INSERT INTO resident_emergency_contacts (resident_id, name, phone, relationship, is_primary)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`, [residentId, dto.name, dto.phone, dto.relationship ?? null, dto.is_primary ?? false]);
            return rows[0];
        });
    }
    async updateEmergencyContact(residentId, contactId, dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows: existing } = await client.query(`SELECT * FROM resident_emergency_contacts WHERE id=$1`, [contactId]);
            if (!existing[0] || existing[0].resident_id !== residentId) {
                throw new common_1.NotFoundException('Emergency contact not found');
            }
            if (dto.is_primary) {
                await client.query(`UPDATE resident_emergency_contacts SET is_primary=false WHERE resident_id=$1`, [residentId]);
            }
            const { rows } = await client.query(`UPDATE resident_emergency_contacts SET
           name = COALESCE($2, name),
           phone = COALESCE($3, phone),
           relationship = COALESCE($4, relationship),
           is_primary = COALESCE($5, is_primary)
         WHERE id=$1 RETURNING *`, [contactId, dto.name ?? null, dto.phone ?? null, dto.relationship ?? null, dto.is_primary ?? null]);
            return rows[0];
        });
    }
    async deleteEmergencyContact(residentId, contactId) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows } = await client.query(`DELETE FROM resident_emergency_contacts WHERE id=$1 AND resident_id=$2 RETURNING id`, [contactId, residentId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Emergency contact not found');
            return { id: contactId };
        });
    }
    /**
     * Documents — ADMIN any resident, RESIDENT own only (capability #8). Thin
     * wrapper over FilesService with entity_type/entity_id hardcoded server-side
     * (never client-supplied) to keep this a narrow, resident-scoped surface
     * over the otherwise-polymorphic `files` table.
     * INTERNAL-category documents are ADMIN-only and excluded from RESIDENT's view.
     */
    async listDocuments(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const excludeCategories = this.tenant.role === 'RESIDENT' ? ['INTERNAL'] : [];
            return this.files.list('RESIDENT', residentId, excludeCategories);
        });
    }
    async uploadDocument(residentId, dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            if (this.tenant.role === 'RESIDENT' && dto.category === 'INTERNAL') {
                throw new common_1.ForbiddenException('Cannot upload an INTERNAL document');
            }
            const file = await this.files.upload({
                entity_type: 'RESIDENT',
                entity_id: residentId,
                file_name: dto.file_name,
                file_url: dto.file_url,
                file_type: dto.file_type,
                category: dto.category ?? 'UNCATEGORIZED',
            });
            await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_DOCUMENT_UPLOADED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { resident_id: residentId }, { file_id: file.id, category: file.category });
            return file;
        });
    }
    /** Vehicles — ADMIN any resident, RESIDENT own only (capability #6). */
    async listVehicles(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows } = await client.query(`SELECT * FROM resident_vehicles WHERE resident_id=$1 ORDER BY created_at`, [residentId]);
            return rows;
        });
    }
    async createVehicle(residentId, dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows } = await client.query(`INSERT INTO resident_vehicles (resident_id, make, model, color, license_plate)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`, [residentId, dto.make ?? null, dto.model ?? null, dto.color ?? null, dto.license_plate]);
            return rows[0];
        });
    }
    async updateVehicle(residentId, vehicleId, dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows: existing } = await client.query(`SELECT * FROM resident_vehicles WHERE id=$1`, [vehicleId]);
            if (!existing[0] || existing[0].resident_id !== residentId) {
                throw new common_1.NotFoundException('Vehicle not found');
            }
            const { rows } = await client.query(`UPDATE resident_vehicles SET
           make = COALESCE($2, make),
           model = COALESCE($3, model),
           color = COALESCE($4, color),
           license_plate = COALESCE($5, license_plate)
         WHERE id=$1 RETURNING *`, [vehicleId, dto.make ?? null, dto.model ?? null, dto.color ?? null, dto.license_plate ?? null]);
            return rows[0];
        });
    }
    async deleteVehicle(residentId, vehicleId) {
        return this.db.withTenantClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
            const { rows } = await client.query(`DELETE FROM resident_vehicles WHERE id=$1 AND resident_id=$2 RETURNING id`, [vehicleId, residentId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Vehicle not found');
            return { id: vehicleId };
        });
    }
    /** Resident event timeline — OPERATIONAL events for ADMIN/RESIDENT; all events for OWNER. */
    async getTimeline(residentId) {
        await this.db.withTenantReadClient(async (client) => {
            await this.assertResidentAccess(client, residentId);
        });
        return this.audit.queryTimeline(this.tenant.companyId, residentId, this.tenant.role === 'OWNER');
    }
    searchResidents(q) {
        return this.db.withTenantReadClient(async (client) => {
            const term = `%${q.trim()}%`;
            const { rows } = await client.query(`SELECT r.id, u.first_name, u.last_name, r.status
           FROM residents r
           JOIN users u ON u.id = r.user_id
          WHERE r.company_id = $1
            AND (u.first_name || ' ' || coalesce(u.last_name,'')) ILIKE $2
          ORDER BY u.first_name, u.last_name
          LIMIT 10`, [this.tenant.companyId, term]);
            return rows;
        });
    }
};
exports.ResidencyService = ResidencyService;
exports.ResidencyService = ResidencyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus,
        files_service_1.FilesService,
        audit_service_1.AuditService])
], ResidencyService);
//# sourceMappingURL=residency.service.js.map