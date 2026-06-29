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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationDispatcherListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const notification_channel_interface_1 = require("../channels/notification-channel.interface");
/**
 * Event Model NOTIF column, condensed: maps each notification-worthy
 * DomainEvent to a priority. Events not listed are not notified.
 * priority -> channels: CRITICAL=[APP,SMS,EMAIL], HIGH=[APP,EMAIL], else [APP].
 */
const EVENT_PRIORITY = {
    [domain_events_1.DomainEvent.PROSPECT_VISIT_SCHEDULED]: 'MEDIUM',
    [domain_events_1.DomainEvent.CONTRACT_SENT]: 'HIGH',
    [domain_events_1.DomainEvent.CONTRACT_ACTIVATED]: 'HIGH',
    [domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED]: 'HIGH',
    [domain_events_1.DomainEvent.NON_RENEWAL_DECLARED]: 'HIGH',
    [domain_events_1.DomainEvent.PAYMENT_DUE_REMINDER]: 'MEDIUM',
    [domain_events_1.DomainEvent.PAYMENT_RECEIVED]: 'LOW',
    [domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE]: 'CRITICAL',
    [domain_events_1.DomainEvent.WARNING_ISSUED]: 'HIGH',
    [domain_events_1.DomainEvent.PENALTY_CREATED]: 'CRITICAL',
    [domain_events_1.DomainEvent.CANDIDATE_INVITED]: 'HIGH',
    [domain_events_1.DomainEvent.TICKET_ASSIGNED]: 'MEDIUM',
    [domain_events_1.DomainEvent.TICKET_SLA_BREACHED]: 'CRITICAL',
    [domain_events_1.DomainEvent.PREMIUM_PRIORITY_OFFERED]: 'HIGH',
    [domain_events_1.DomainEvent.VISIT_ARRIVED]: 'MEDIUM',
    [domain_events_1.DomainEvent.INSIGHT_GENERATED]: 'MEDIUM',
};
function channelsFor(priority) {
    if (priority === 'CRITICAL')
        return ['APP', 'SMS', 'EMAIL'];
    if (priority === 'HIGH')
        return ['APP', 'EMAIL'];
    return ['APP'];
}
/**
 * Wildcard subscriber mirroring AuditService.recordFromEvent's '*' pattern.
 * Resolves a recipient (prospect/resident's user, or the acting user),
 * writes one `notifications` row per channel, and dispatches via the
 * channel adapter — marking SENT/FAILED accordingly.
 */
let NotificationDispatcherListener = class NotificationDispatcherListener {
    constructor(pool) {
        this.pool = pool;
        this.adapters = {
            APP: new notification_channel_interface_1.AppChannelAdapter(),
            EMAIL: new notification_channel_interface_1.EmailChannelAdapter(),
            SMS: new notification_channel_interface_1.SmsChannelAdapter(),
        };
    }
    async handle(envelope) {
        const priority = EVENT_PRIORITY[envelope.event_type];
        if (!priority)
            return;
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const userId = await this.resolveRecipient(client, envelope);
            if (!userId) {
                await client.query('COMMIT');
                return;
            }
            const { title, message } = this.renderTemplate(envelope);
            for (const channel of channelsFor(priority)) {
                const { rows } = await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, priority, channel, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'PENDING') RETURNING id`, [envelope.company_id, userId, title, message, envelope.event_type, priority, channel]);
                const delivered = await this.adapters[channel].send({ userId, title, message });
                await client.query(`UPDATE notifications SET status=$2, sent_at=now() WHERE id=$1`, [rows[0].id, delivered ? 'SENT' : 'FAILED']);
            }
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    async resolveRecipient(client, envelope) {
        const { resident_id, prospect_id } = envelope.context;
        if (resident_id) {
            const { rows } = await client.query(`SELECT user_id FROM residents WHERE id=$1`, [resident_id]);
            if (rows[0])
                return rows[0].user_id;
        }
        if (prospect_id) {
            // Prospects aren't `users` yet — fall back to notifying admins for prospect-stage events.
            const { rows } = await client.query(`SELECT id FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`, [envelope.company_id]);
            return rows[0]?.id ?? null;
        }
        if (envelope.actor.user_id && envelope.actor.role !== 'SYSTEM') {
            return envelope.actor.user_id;
        }
        const { rows } = await client.query(`SELECT id FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`, [envelope.company_id]);
        return rows[0]?.id ?? null;
    }
    renderTemplate(envelope) {
        return {
            title: envelope.event_type,
            message: `${envelope.event_type} at ${envelope.occurred_at}`,
        };
    }
};
exports.NotificationDispatcherListener = NotificationDispatcherListener;
__decorate([
    (0, event_emitter_1.OnEvent)('*'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationDispatcherListener.prototype, "handle", null);
exports.NotificationDispatcherListener = NotificationDispatcherListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], NotificationDispatcherListener);
//# sourceMappingURL=notification-dispatcher.listener.js.map