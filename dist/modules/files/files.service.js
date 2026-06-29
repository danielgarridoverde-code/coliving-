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
exports.FilesService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let FilesService = class FilesService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    upload(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO files (company_id, entity_type, entity_id, file_name, file_url, file_type, category, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.entity_type, dto.entity_id, dto.file_name ?? null, dto.file_url, dto.file_type ?? null, dto.category ?? null, this.tenant.userId]);
            return rows[0];
        });
    }
    list(entityType, entityId, excludeCategories = []) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM files WHERE entity_type=$1 AND entity_id=$2
           AND ($3::text[] IS NULL OR category IS NULL OR NOT (category = ANY($3::text[])))
         ORDER BY uploaded_at DESC`, [entityType, entityId, excludeCategories.length ? excludeCategories : null]);
            return rows;
        });
    }
};
exports.FilesService = FilesService;
exports.FilesService = FilesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], FilesService);
//# sourceMappingURL=files.service.js.map