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
var SchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const pg_1 = require("pg");
const database_service_1 = require("../../common/database/database.service");
const domain_events_1 = require("../../common/events/domain-events");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const SYSTEM_ACTOR = { user_id: null, role: 'SYSTEM' };
/** Mirrors the constant previously in operations.service.ts; overridable via settings('operations.sla_hours') — not yet wired here. */
const DEFAULT_SLA_HOURS = { CRITICAL: 1, HIGH: 4, MEDIUM: 24, LOW: 72 };
/**
 * Replaces the manual `POST /automation/*` endpoints with cron-driven jobs.
 * All jobs use the raw pool + `system_worker` (BYPASSRLS) and operate
 * across all companies in a single pass — mirrors the per-tenant SQL that
 * previously lived in finance-ops/operations/analytics services.
 */
let SchedulerService = SchedulerService_1 = class SchedulerService {
    constructor(pool, bus) {
        this.pool = pool;
        this.bus = bus;
        this.logger = new common_1.Logger(SchedulerService_1.name);
    }
    /** Daily 02:00 — was finance-ops `POST /automation/run-overdue-sweep`. */
    async runOverdueSweep() {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows: overdue } = await client.query(`UPDATE payment_obligations
            SET status='OVERDUE'
          WHERE status IN ('PENDING','PARTIAL') AND due_date < CURRENT_DATE
          RETURNING *`);
            for (const obligation of overdue) {
                const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [obligation.contract_id]);
                const contract = contractRows[0];
                if (!contract)
                    continue;
                await this.bus.publish(domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE, contract.company_id, SYSTEM_ACTOR, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { obligation_id: obligation.id, due_date: obligation.due_date, amount_due: obligation.amount_due });
                const { rows: adminRows } = await client.query(`SELECT id FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`, [contract.company_id]);
                const { rows: penaltyRows } = await client.query(`INSERT INTO penalties (company_id, contract_id, resident_id, type, amount, reason, responsible_user_id, status)
           VALUES ($1,$2,$3,'MORA',0,'Late rent payment',$4,'PENDING') RETURNING *`, [contract.company_id, contract.id, contract.resident_id, adminRows[0]?.id ?? null]);
                await this.bus.publish(domain_events_1.DomainEvent.PENALTY_CREATED, contract.company_id, SYSTEM_ACTOR, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { penalty_id: penaltyRows[0].id, type: 'MORA' });
            }
            await client.query('COMMIT');
            this.logger.log(`runOverdueSweep: ${overdue.length} obligations marked OVERDUE`);
        }
        catch (err) {
            await client.query('ROLLBACK');
            this.logger.error('runOverdueSweep failed', err);
        }
        finally {
            client.release();
        }
    }
    /** Hourly — was operations `POST /automation/run-sla-sweep`. */
    async runSlaSweep() {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const order = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
            const { rows: tickets } = await client.query(`SELECT * FROM tickets WHERE status NOT IN ('RESOLVED','CLOSED')`);
            let breached = 0;
            for (const ticket of tickets) {
                const hours = DEFAULT_SLA_HOURS[ticket.priority] ?? 24;
                const ageHours = (Date.now() - new Date(ticket.created_at).getTime()) / 3_600_000;
                if (ageHours > hours) {
                    const nextPriority = order[Math.min(order.indexOf(ticket.priority) + 1, order.length - 1)];
                    await client.query(`UPDATE tickets SET priority=$2 WHERE id=$1`, [ticket.id, nextPriority]);
                    await this.bus.publish(domain_events_1.DomainEvent.TICKET_SLA_BREACHED, ticket.company_id, SYSTEM_ACTOR, { property_id: ticket.property_id, room_id: ticket.room_id, resident_id: ticket.resident_id }, { ticket_id: ticket.id, new_priority: nextPriority });
                    breached++;
                }
            }
            await client.query('COMMIT');
            this.logger.log(`runSlaSweep: ${breached} tickets escalated`);
        }
        catch (err) {
            await client.query('ROLLBACK');
            this.logger.error('runSlaSweep failed', err);
        }
        finally {
            client.release();
        }
    }
    /** Monthly, 1st at 03:00 — was analytics `POST /automation/close-period`. Closes the prior month for every company. */
    async closePreviousPeriod() {
        const period = previousMonthFirstDay();
        const client = await this.pool.connect();
        try {
            const { rows: companies } = await client.query(`SELECT id FROM companies WHERE deleted_at IS NULL`);
            for (const company of companies) {
                await this.bus.publish(domain_events_1.DomainEvent.PERIOD_CLOSED, company.id, SYSTEM_ACTOR, {}, { period });
            }
            this.logger.log(`closePreviousPeriod: published PERIOD_CLOSED(${period}) for ${companies.length} companies`);
        }
        catch (err) {
            this.logger.error('closePreviousPeriod failed', err);
        }
        finally {
            client.release();
        }
    }
    /** Daily 04:00 — "Renewal Pipeline": opens a renewal window ~60 days before contract end_date. */
    async runRenewalPipeline() {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows: contracts } = await client.query(`SELECT c.* FROM contracts c
          WHERE c.status='ACTIVE'
            AND c.end_date <= CURRENT_DATE + INTERVAL '60 days'
            AND NOT EXISTS (SELECT 1 FROM renewal_processes rp WHERE rp.contract_id = c.id)`);
            for (const contract of contracts) {
                await this.bus.publish(domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED, contract.company_id, SYSTEM_ACTOR, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { contract_id: contract.id, end_date: contract.end_date });
            }
            await client.query('COMMIT');
            this.logger.log(`runRenewalPipeline: opened renewal window for ${contracts.length} contracts`);
        }
        catch (err) {
            await client.query('ROLLBACK');
            this.logger.error('runRenewalPipeline failed', err);
        }
        finally {
            client.release();
        }
    }
};
exports.SchedulerService = SchedulerService;
__decorate([
    (0, schedule_1.Cron)('0 2 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runOverdueSweep", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runSlaSweep", null);
__decorate([
    (0, schedule_1.Cron)('0 3 1 * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "closePreviousPeriod", null);
__decorate([
    (0, schedule_1.Cron)('0 4 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "runRenewalPipeline", null);
exports.SchedulerService = SchedulerService = SchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        event_bus_service_1.DomainEventBus])
], SchedulerService);
function previousMonthFirstDay() {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return d.toISOString().slice(0, 10);
}
//# sourceMappingURL=scheduler.service.js.map