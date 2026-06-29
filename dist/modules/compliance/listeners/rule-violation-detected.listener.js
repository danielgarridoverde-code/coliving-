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
var RuleViolationDetectedListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuleViolationDetectedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * RuleViolationDetected is published by tickets/visits anomaly detection
 * (e.g. repeated TRASH/KITCHEN_DIRTY tickets against the same resident).
 * Escalates level 1->2->3 based on the count of warnings in the last 90 days.
 */
let RuleViolationDetectedListener = RuleViolationDetectedListener_1 = class RuleViolationDetectedListener {
    constructor(sys, bus) {
        this.sys = sys;
        this.bus = bus;
        this.logger = new common_1.Logger(RuleViolationDetectedListener_1.name);
    }
    async handle(envelope) {
        const { resident_id } = envelope.context;
        if (!resident_id) {
            this.logger.warn(`RULE_VIOLATION_DETECTED: missing resident_id in context (event_id=${envelope.event_id}), skipping`);
            return;
        }
        const { warningId, level } = await this.sys.withSystemClient(async (client) => {
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM warnings WHERE resident_id=$1 AND created_at > now() - interval '90 days'`, [resident_id]);
            const lvl = Math.min(3, Number(countRows[0].n) + 1);
            const { rows } = await client.query(`INSERT INTO warnings (resident_id, rule_id, level, description) VALUES ($1,$2,$3,$4) RETURNING id`, [resident_id, envelope.payload.rule_id ?? null, lvl, envelope.payload.description]);
            return { warningId: rows[0].id, level: lvl };
        });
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
exports.RuleViolationDetectedListener = RuleViolationDetectedListener = RuleViolationDetectedListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService,
        event_bus_service_1.DomainEventBus])
], RuleViolationDetectedListener);
//# sourceMappingURL=rule-violation-detected.listener.js.map