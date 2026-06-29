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
exports.RuleViolationDetectedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * RuleViolationDetected is published by tickets/visits anomaly detection
 * (e.g. repeated TRASH/KITCHEN_DIRTY tickets against the same resident).
 * Escalates level 1->2->3 based on the count of warnings in the last 90 days.
 */
let RuleViolationDetectedListener = class RuleViolationDetectedListener {
    constructor(pool, bus) {
        this.pool = pool;
        this.bus = bus;
    }
    async handle(envelope) {
        const client = await this.pool.connect();
        let warningId;
        let level;
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { resident_id } = envelope.context;
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM warnings WHERE resident_id=$1 AND created_at > now() - interval '90 days'`, [resident_id]);
            level = Math.min(3, Number(countRows[0].n) + 1);
            const { rows } = await client.query(`INSERT INTO warnings (resident_id, rule_id, level, description) VALUES ($1,$2,$3,$4) RETURNING id`, [resident_id, envelope.payload.rule_id ?? null, level, envelope.payload.description]);
            warningId = rows[0].id;
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
        await this.bus.publish(domain_events_1.DomainEvent.WARNING_ISSUED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, envelope.context, { warning_id: warningId, level, description: envelope.payload.description });
    }
};
exports.RuleViolationDetectedListener = RuleViolationDetectedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.RULE_VIOLATION_DETECTED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], RuleViolationDetectedListener.prototype, "handle", null);
exports.RuleViolationDetectedListener = RuleViolationDetectedListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        event_bus_service_1.DomainEventBus])
], RuleViolationDetectedListener);
//# sourceMappingURL=rule-violation-detected.listener.js.map