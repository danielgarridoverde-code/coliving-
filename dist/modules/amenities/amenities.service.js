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
exports.AmenitiesService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let AmenitiesService = class AmenitiesService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    async ownResidentId(client) {
        const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
        return rows[0]?.id ?? null;
    }
    async ownPropertyId(client) {
        const { rows } = await client.query(`SELECT ro.property_id FROM residents r JOIN rooms ro ON ro.id = r.room_id WHERE r.user_id=$1`, [this.tenant.userId]);
        return rows[0]?.property_id ?? null;
    }
    listAmenities(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            if (this.tenant.role === 'RESIDENT') {
                const pid = await this.ownPropertyId(client);
                if (!pid)
                    return [];
                params.push(pid);
                clauses.push(`pa.property_id = $${params.length}`);
                clauses.push(`pa.active = TRUE`);
                const ownId = await this.ownResidentId(client);
                if (ownId) {
                    params.push(ownId);
                    clauses.push(`NOT EXISTS (
            SELECT 1 FROM amenity_restrictions ar
            WHERE ar.amenity_id = pa.id
              AND ar.resident_id = $${params.length}
              AND ar.blocked = TRUE
              AND (ar.expires_at IS NULL OR ar.expires_at > NOW())
          )`);
                }
            }
            else {
                if (propertyId) {
                    params.push(propertyId);
                    clauses.push(`pa.property_id = $${params.length}`);
                }
            }
            const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
            const { rows } = await client.query(`SELECT pa.*, p.name AS property_name
           FROM property_amenities pa
           JOIN properties p ON p.id = pa.property_id
           ${where}
          ORDER BY pa.sort_order, pa.name`, params);
            return rows;
        });
    }
    createAmenity(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO property_amenities
           (company_id, property_id, name, description, icon, access_type,
            opening_time, closing_time, deposit_required, deposit_amount, deposit_policy,
            max_daily_bookings, sort_order, shared_resource_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         RETURNING *`, [
                this.tenant.companyId,
                dto.property_id,
                dto.name,
                dto.description ?? null,
                dto.icon ?? null,
                dto.access_type,
                dto.opening_time ?? null,
                dto.closing_time ?? null,
                dto.deposit_required ?? false,
                dto.deposit_amount ?? null,
                dto.deposit_policy ?? null,
                dto.max_daily_bookings ?? 1,
                dto.sort_order ?? 0,
                dto.shared_resource_id ?? null,
            ]);
            return rows[0];
        });
    }
    updateAmenity(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const sets = [];
            const params = [id];
            const fields = [
                'name', 'description', 'icon', 'access_type', 'opening_time', 'closing_time',
                'deposit_required', 'deposit_amount', 'deposit_policy', 'max_daily_bookings',
                'active', 'sort_order', 'shared_resource_id',
            ];
            for (const field of fields) {
                if (dto[field] !== undefined) {
                    params.push(dto[field]);
                    sets.push(`${field} = $${params.length}`);
                }
            }
            if (!sets.length)
                throw new common_1.BadRequestException('No fields to update');
            const { rows } = await client.query(`UPDATE property_amenities SET ${sets.join(', ')} WHERE id=$1 AND company_id=$${params.length + 1} RETURNING *`, [...params, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Amenity not found');
            return rows[0];
        });
    }
    deleteAmenity(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`DELETE FROM property_amenities WHERE id=$1 AND company_id=$2 RETURNING id`, [id, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Amenity not found');
            return rows[0];
        });
    }
    listBookings(amenityId, date, month) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = ['adb.amenity_id = $1'];
            const params = [amenityId];
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                params.push(ownId);
                clauses.push(`adb.resident_id = $${params.length}`);
            }
            if (date) {
                params.push(date);
                clauses.push(`adb.booking_date = $${params.length}`);
            }
            else if (month) {
                params.push(month);
                clauses.push(`DATE_TRUNC('month', adb.booking_date) = DATE_TRUNC('month', $${params.length}::DATE)`);
            }
            const { rows } = await client.query(`SELECT adb.*,
                u.first_name AS resident_first_name,
                u.last_name AS resident_last_name,
                pa.name AS amenity_name
           FROM amenity_day_bookings adb
           JOIN residents r ON r.id = adb.resident_id
           JOIN users u ON u.id = r.user_id
           JOIN property_amenities pa ON pa.id = adb.amenity_id
          WHERE ${clauses.join(' AND ')}
          ORDER BY adb.booking_date DESC`, params);
            return rows;
        });
    }
    createDayBooking(amenityId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: aRows } = await client.query(`SELECT * FROM property_amenities WHERE id=$1 AND company_id=$2 AND active=TRUE`, [amenityId, this.tenant.companyId]);
            if (!aRows[0])
                throw new common_1.NotFoundException('Amenity not found or inactive');
            const amenity = aRows[0];
            if (amenity.access_type !== 'DIA') {
                throw new common_1.BadRequestException('This amenity does not support day bookings');
            }
            let residentId = dto.resident_id;
            if (this.tenant.role === 'RESIDENT') {
                const ownId = await this.ownResidentId(client);
                if (!ownId)
                    throw new common_1.NotFoundException('No resident record for this user');
                residentId = ownId;
                const { rows: rRows } = await client.query(`SELECT id FROM amenity_restrictions
           WHERE amenity_id=$1 AND resident_id=$2 AND blocked=TRUE
             AND (expires_at IS NULL OR expires_at > NOW())`, [amenityId, ownId]);
                if (rRows.length > 0)
                    throw new common_1.ForbiddenException('Access to this amenity is restricted');
            }
            if (!residentId)
                throw new common_1.BadRequestException('resident_id is required');
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM amenity_day_bookings
         WHERE amenity_id=$1 AND booking_date=$2 AND status != 'CANCELLED'`, [amenityId, dto.booking_date]);
            if (parseInt(countRows[0].n) >= amenity.max_daily_bookings) {
                throw new common_1.ConflictException('This amenity is fully booked for the selected date');
            }
            const { rows } = await client.query(`INSERT INTO amenity_day_bookings
           (company_id, amenity_id, resident_id, booking_date, status, notes)
         VALUES ($1,$2,$3,$4,'RESERVED',$5) RETURNING *`, [this.tenant.companyId, amenityId, residentId, dto.booking_date, dto.notes ?? null]);
            return rows[0];
        });
    }
    updateBookingStatus(amenityId, bookingId, status) {
        const valid = ['RESERVED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
        if (!valid.includes(status))
            throw new common_1.BadRequestException('Invalid status');
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE amenity_day_bookings SET status=$1
         WHERE id=$2 AND amenity_id=$3 AND company_id=$4 RETURNING *`, [status, bookingId, amenityId, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Booking not found');
            return rows[0];
        });
    }
    cancelBooking(amenityId, bookingId) {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                const { rows: existing } = await client.query(`SELECT resident_id FROM amenity_day_bookings WHERE id=$1`, [bookingId]);
                if (!existing[0])
                    throw new common_1.NotFoundException('Booking not found');
                const ownId = await this.ownResidentId(client);
                if (existing[0].resident_id !== ownId) {
                    throw new common_1.ForbiddenException("Cannot cancel another resident's booking");
                }
            }
            const { rows } = await client.query(`UPDATE amenity_day_bookings SET status='CANCELLED'
         WHERE id=$1 AND amenity_id=$2 AND company_id=$3 RETURNING id`, [bookingId, amenityId, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Booking not found');
            return rows[0];
        });
    }
    listRestrictions(amenityId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT ar.*,
                u.first_name AS resident_first_name,
                u.last_name AS resident_last_name
           FROM amenity_restrictions ar
           JOIN residents r ON r.id = ar.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE ar.amenity_id=$1
          ORDER BY u.last_name, u.first_name`, [amenityId]);
            return rows;
        });
    }
    setRestriction(amenityId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO amenity_restrictions
           (company_id, amenity_id, resident_id, blocked, reason, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (amenity_id, resident_id) DO UPDATE SET
           blocked = EXCLUDED.blocked,
           reason = EXCLUDED.reason,
           expires_at = EXCLUDED.expires_at
         RETURNING *`, [
                this.tenant.companyId,
                amenityId,
                dto.resident_id,
                dto.blocked,
                dto.reason ?? null,
                dto.expires_at ?? null,
            ]);
            return rows[0];
        });
    }
    removeRestriction(amenityId, restrictionId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`DELETE FROM amenity_restrictions WHERE id=$1 AND amenity_id=$2 AND company_id=$3 RETURNING id`, [restrictionId, amenityId, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Restriction not found');
            return rows[0];
        });
    }
};
exports.AmenitiesService = AmenitiesService;
exports.AmenitiesService = AmenitiesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], AmenitiesService);
//# sourceMappingURL=amenities.service.js.map