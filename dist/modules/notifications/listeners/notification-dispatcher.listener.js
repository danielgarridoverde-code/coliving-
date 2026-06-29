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
var NotificationDispatcherListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationDispatcherListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_module_1 = require("../../../common/database/database.module");
const domain_events_1 = require("../../../common/events/domain-events");
const notification_channel_interface_1 = require("../channels/notification-channel.interface");
const EVENT_PRIORITY = {
    [domain_events_1.DomainEvent.PROSPECT_VISIT_SCHEDULED]: 'MEDIUM',
    [domain_events_1.DomainEvent.CONTRACT_SENT]: 'HIGH',
    [domain_events_1.DomainEvent.CONTRACT_ACTIVATED]: 'HIGH',
    [domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED]: 'HIGH',
    [domain_events_1.DomainEvent.NON_RENEWAL_DECLARED]: 'HIGH',
    [domain_events_1.DomainEvent.PAYMENT_DUE_REMINDER]: 'MEDIUM',
    [domain_events_1.DomainEvent.PAYMENT_RECEIVED]: 'LOW',
    [domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE]: 'CRITICAL',
    [domain_events_1.DomainEvent.PAYMENT_OBLIGATION_CREATED]: 'MEDIUM',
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
const TEMPLATES = {
    [domain_events_1.DomainEvent.PAYMENT_OBLIGATION_CREATED]: (p) => ({
        title: 'Nuevo cargo generado',
        message: `Se ha generado un cargo de $${p['amount_due'] ?? '—'} con vencimiento el ${p['due_date'] ?? '—'}.`,
    }),
    [domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE]: (p) => ({
        title: '⚠️ Pago vencido',
        message: `Tu pago con vencimiento el ${p['due_date'] ?? '—'} está vencido. Contáctanos para regularizar tu situación.`,
    }),
    [domain_events_1.DomainEvent.PAYMENT_DUE_REMINDER]: (p) => ({
        title: 'Recordatorio de pago',
        message: `Tu pago de $${p['amount_due'] ?? '—'} vence el ${p['due_date'] ?? '—'}. Recuerda realizarlo a tiempo.`,
    }),
    [domain_events_1.DomainEvent.PAYMENT_RECEIVED]: (p) => ({
        title: 'Pago recibido ✓',
        message: `Hemos recibido tu pago de $${p['amount'] ?? '—'}. ¡Gracias!`,
    }),
    [domain_events_1.DomainEvent.CONTRACT_SENT]: () => ({
        title: 'Contrato listo para firmar',
        message: 'Tu contrato de arrendamiento está listo. Ingresa a tu portal para revisarlo y firmarlo.',
    }),
    [domain_events_1.DomainEvent.CONTRACT_ACTIVATED]: () => ({
        title: 'Contrato activado',
        message: '¡Bienvenido! Tu contrato está activo. Ya puedes acceder a todos los servicios de tu coliving.',
    }),
    [domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED]: (p) => ({
        title: 'Tu contrato está por vencer',
        message: `Tu contrato vence el ${p['end_date'] ?? '—'}. Ingresa a tu portal para indicar si deseas renovar.`,
    }),
    [domain_events_1.DomainEvent.NON_RENEWAL_DECLARED]: () => ({
        title: 'No renovación registrada',
        message: 'Hemos registrado que no renovarás tu contrato. Si esto es un error, contacta al administrador.',
    }),
    [domain_events_1.DomainEvent.WARNING_ISSUED]: () => ({
        title: 'Aviso del administrador',
        message: 'El administrador ha emitido un aviso. Ingresa a tu portal para verlo.',
    }),
    [domain_events_1.DomainEvent.PENALTY_CREATED]: (p) => ({
        title: 'Cargo por penalización',
        message: `Se ha registrado un cargo de $${p['amount'] ?? '—'} por: ${p['reason'] ?? 'incumplimiento de reglamento'}.`,
    }),
    [domain_events_1.DomainEvent.TICKET_ASSIGNED]: () => ({
        title: 'Ticket asignado',
        message: 'Tu reporte ha sido asignado a un técnico. Recibirás una actualización cuando sea resuelto.',
    }),
    [domain_events_1.DomainEvent.CANDIDATE_INVITED]: () => ({
        title: 'Invitación a coliving',
        message: 'Has sido invitado a unirte a nuestro coliving. Ingresa al portal para completar tu solicitud.',
    }),
};
function renderTemplate(envelope) {
    const tpl = TEMPLATES[envelope.event_type];
    if (tpl)
        return tpl(envelope.payload);
    const label = envelope.event_type.replace(/([A-Z])/g, ' $1').trim();
    return { title: label, message: `Evento: ${envelope.event_type} — ${envelope.occurred_at}` };
}
let NotificationDispatcherListener = NotificationDispatcherListener_1 = class NotificationDispatcherListener {
    constructor(pool) {
        this.pool = pool;
        this.logger = new common_1.Logger(NotificationDispatcherListener_1.name);
        this.adapters = {
            APP: new notification_channel_interface_1.AppChannelAdapter(),
            EMAIL: new notification_channel_interface_1.EmailChannelAdapter(),
            SMS: new notification_channel_interface_1.SmsChannelAdapter(),
        };
    }
    async withNotifClient(fn) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const result = await fn(client);
            await client.query('COMMIT');
            return result;
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    handle(envelope) {
        const priority = EVENT_PRIORITY[envelope.event_type];
        if (!priority)
            return;
        // Defer to the event-loop check phase so pending HTTP I/O callbacks
        // get priority over notification dispatch during write-storm bursts.
        setImmediate(() => {
            this.dispatch(envelope, priority).catch((err) => this.logger.warn(`Notification dispatch failed [${envelope.event_type}]: ${err.message}`));
        });
    }
    async dispatch(envelope, priority) {
        await this.withNotifClient(async (client) => {
            const recipient = await this.resolveRecipient(client, envelope);
            if (!recipient)
                return;
            const { title, message } = renderTemplate(envelope);
            for (const channel of channelsFor(priority)) {
                const { rows } = await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, priority, channel, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'PENDING') RETURNING id`, [envelope.company_id, recipient.userId, title, message, envelope.event_type, priority, channel]);
                const payload = { userId: recipient.userId, email: recipient.email, title, message };
                const delivered = await this.adapters[channel].send(payload);
                await client.query(`UPDATE notifications SET status=$2, sent_at=now() WHERE id=$1`, [rows[0].id, delivered ? 'SENT' : 'FAILED']);
            }
        });
    }
    async resolveRecipient(client, envelope) {
        const { resident_id, prospect_id } = envelope.context;
        if (resident_id) {
            const { rows } = await client.query(`SELECT u.id, u.email FROM users u JOIN residents r ON r.user_id = u.id WHERE r.id = $1`, [resident_id]);
            if (rows[0])
                return { userId: rows[0].id, email: rows[0].email };
        }
        if (prospect_id) {
            const { rows } = await client.query(`SELECT id, email FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`, [envelope.company_id]);
            return rows[0] ? { userId: rows[0].id, email: rows[0].email } : null;
        }
        if (envelope.actor.user_id && envelope.actor.role !== 'SYSTEM') {
            const { rows } = await client.query(`SELECT id, email FROM users WHERE id=$1`, [envelope.actor.user_id]);
            return rows[0] ? { userId: rows[0].id, email: rows[0].email } : null;
        }
        const { rows } = await client.query(`SELECT id, email FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`, [envelope.company_id]);
        return rows[0] ? { userId: rows[0].id, email: rows[0].email } : null;
    }
};
exports.NotificationDispatcherListener = NotificationDispatcherListener;
__decorate([
    (0, event_emitter_1.OnEvent)('*'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], NotificationDispatcherListener.prototype, "handle", null);
exports.NotificationDispatcherListener = NotificationDispatcherListener = NotificationDispatcherListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.NOTIF_PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], NotificationDispatcherListener);
//# sourceMappingURL=notification-dispatcher.listener.js.map