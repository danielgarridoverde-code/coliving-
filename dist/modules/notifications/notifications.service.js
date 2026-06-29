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
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let NotificationsService = class NotificationsService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    list(status) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.userId];
            let where = `user_id=$1`;
            if (status === 'UNREAD') {
                where += ` AND status != 'READ'`;
            }
            else if (status) {
                params.push(status);
                where += ` AND status=$${params.length}`;
            }
            const { rows } = await client.query(`SELECT * FROM notifications WHERE ${where} ORDER BY created_at DESC LIMIT 100`, params);
            return rows;
        });
    }
    markRead(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE notifications SET status='READ', read_at=now() WHERE id=$1 AND user_id=$2 RETURNING *`, [id, this.tenant.userId]);
            return rows[0];
        });
    }
    async broadcast(dto) {
        return this.db.withTenantClient(async (client) => {
            let sql = `
        SELECT DISTINCT u.id AS user_id
          FROM residents res
          JOIN users u   ON u.id = res.user_id
          LEFT JOIN rooms rm ON rm.id = res.room_id
         WHERE res.company_id = $1 AND res.status = 'ACTIVE'`;
            const params = [this.tenant.companyId];
            if (dto.property_id) {
                params.push(dto.property_id);
                sql += ` AND rm.property_id = $${params.length}`;
            }
            const { rows: recipients } = await client.query(sql, params);
            if (recipients.length === 0)
                return { sent: 0 };
            const valueClauses = recipients.map((_, i) => {
                const b = i * 5;
                return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},'IN_APP','DELIVERED',now())`;
            }).join(',');
            const insertParams = [];
            for (const r of recipients) {
                insertParams.push(this.tenant.companyId, r.user_id, dto.title, dto.message ?? null, dto.priority ?? 'MEDIUM');
            }
            await client.query(`INSERT INTO notifications(company_id,user_id,title,message,priority,channel,status,sent_at) VALUES ${valueClauses}`, insertParams);
            return { sent: recipients.length };
        });
    }
    sendToUser(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO notifications (company_id, user_id, title, message, priority, channel, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, 'IN_APP', 'DELIVERED', now()) RETURNING *`, [
                this.tenant.companyId,
                dto.user_id,
                dto.title,
                dto.message ?? null,
                dto.priority ?? 'MEDIUM',
            ]);
            return rows[0];
        });
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map