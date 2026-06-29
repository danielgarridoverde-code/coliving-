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
exports.PropertyService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let PropertyService = class PropertyService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    getCompany() {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM companies WHERE id=$1`, [this.tenant.companyId]);
            return rows[0];
        });
    }
    createProperty(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO properties (company_id, name, address, city, state, zip_code, country)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`, [this.tenant.companyId, dto.name, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null]);
            return rows[0];
        });
    }
    listProperties() {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM properties WHERE deleted_at IS NULL ORDER BY name`);
            return rows;
        });
    }
    async getProperty(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM properties WHERE id=$1`, [id]);
            if (!rows[0])
                throw new common_1.NotFoundException('Property not found');
            return rows[0];
        });
    }
    updateProperty(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE properties SET
           name=COALESCE($2,name), address=COALESCE($3,address), city=COALESCE($4,city),
           state=COALESCE($5,state), zip_code=COALESCE($6,zip_code), country=COALESCE($7,country),
           status=COALESCE($8,status)
         WHERE id=$1 RETURNING *`, [id, dto.name ?? null, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null, dto.status ?? null]);
            if (!rows[0])
                throw new common_1.NotFoundException('Property not found');
            return rows[0];
        });
    }
    createRoom(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, description, sqm, capacity)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.name, dto.monthly_rent, dto.deposit_amount, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null]);
            return rows[0];
        });
    }
    listRooms(propertyId, status) {
        return this.db.withTenantClient(async (client) => {
            const conditions = ['deleted_at IS NULL'];
            const params = [];
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`property_id=$${params.length}`);
            }
            if (status) {
                params.push(status);
                conditions.push(`status=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM rooms WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
            return rows;
        });
    }
    async getRoom(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM rooms WHERE id=$1`, [id]);
            if (!rows[0])
                throw new common_1.NotFoundException('Room not found');
            return rows[0];
        });
    }
    updateRoom(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE rooms SET
           name=COALESCE($2,name), monthly_rent=COALESCE($3,monthly_rent), deposit_amount=COALESCE($4,deposit_amount),
           description=COALESCE($5,description), sqm=COALESCE($6,sqm), capacity=COALESCE($7,capacity), status=COALESCE($8,status)
         WHERE id=$1 RETURNING *`, [id, dto.name ?? null, dto.monthly_rent ?? null, dto.deposit_amount ?? null, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null, dto.status ?? null]);
            if (!rows[0])
                throw new common_1.NotFoundException('Room not found');
            return rows[0];
        });
    }
    createSharedResource(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO shared_resources (company_id, property_id, name, type, premium_windows)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.name, dto.type, dto.premium_windows ?? null]);
            return rows[0];
        });
    }
    listSharedResources(propertyId) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            if (propertyId) {
                params.push(propertyId);
                where = `WHERE property_id=$1`;
            }
            const { rows } = await client.query(`SELECT * FROM shared_resources ${where} ORDER BY name`, params);
            return rows;
        });
    }
    createExclusiveResource(roomId, type) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO exclusive_resources (room_id, type) VALUES ($1,$2) RETURNING *`, [roomId, type]);
            return rows[0];
        });
    }
    listExclusiveResources(roomId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM exclusive_resources WHERE room_id=$1`, [roomId]);
            return rows;
        });
    }
    createPlace(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO places (company_id, property_id, place_type, name, description, sqm)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.place_type, dto.name, dto.description ?? null, dto.sqm ?? null]);
            return rows[0];
        });
    }
    listPlaces(propertyId, placeType) {
        return this.db.withTenantClient(async (client) => {
            const conditions = ['deleted_at IS NULL'];
            const params = [];
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`property_id=$${params.length}`);
            }
            if (placeType) {
                params.push(placeType);
                conditions.push(`place_type=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM places WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
            return rows;
        });
    }
};
exports.PropertyService = PropertyService;
exports.PropertyService = PropertyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], PropertyService);
//# sourceMappingURL=property.service.js.map