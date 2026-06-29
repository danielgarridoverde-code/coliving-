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
var NotifyService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotifyService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../database/database.service");
let NotifyService = NotifyService_1 = class NotifyService {
    constructor(db) {
        this.db = db;
        this.logger = new common_1.Logger(NotifyService_1.name);
    }
    async send(payload) {
        try {
            await this.db.withSystemClient(async (client) => {
                await client.query(`SET LOCAL app.company_id = '${payload.companyId}'`);
                await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,$5,'IN_APP','PENDING',now())`, [payload.companyId, payload.userId, payload.title, payload.message, payload.type ?? 'GENERAL']);
            });
        }
        catch (err) {
            this.logger.error(`Failed to insert notification: ${err.message}`);
        }
        if (payload.email) {
            this.sendEmail(payload.email, payload.title, payload.message).catch((e) => this.logger.error(`Email failed: ${e.message}`));
        }
    }
    /** Resolve resident → user and fire notification + optional email. Call inside a DB transaction. */
    async notifyResidentViaClient(client, opts) {
        const { rows } = await client.query(`SELECT u.id AS user_id, u.email FROM residents r JOIN users u ON u.id = r.user_id WHERE r.id = $1`, [opts.residentId]);
        if (!rows[0])
            return;
        const { user_id, email } = rows[0];
        await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
       VALUES ($1,$2,$3,$4,$5,'IN_APP','PENDING',now())`, [opts.companyId, user_id, opts.title, opts.message, opts.type ?? 'GENERAL']);
        if (email) {
            this.sendEmail(email, opts.title, opts.message).catch((e) => this.logger.error(`Email failed: ${e.message}`));
        }
    }
    async sendEmail(to, subject, body) {
        if (process.env.NODE_ENV !== 'production') {
            this.logger.log(`[EMAIL → ${to}]\nSubject: ${subject}\n${body}`);
            return;
        }
        this.logger.warn(`Email not sent to ${to} — SMTP not configured`);
    }
};
exports.NotifyService = NotifyService;
exports.NotifyService = NotifyService = NotifyService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], NotifyService);
//# sourceMappingURL=notify.service.js.map