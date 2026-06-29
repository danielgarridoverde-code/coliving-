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
exports.DomainEventBus = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const crypto_1 = require("crypto");
const audit_service_1 = require("../../modules/audit/audit.service");
/**
 * Every domain event passes through here. AuditService subscribes to '*'
 * so audit_logs is the single, guaranteed-complete subscriber (per Event Model).
 * Other modules subscribe via @OnEvent(DomainEvent.X) on their listener classes.
 */
let DomainEventBus = class DomainEventBus {
    constructor(emitter, audit) {
        this.emitter = emitter;
        this.audit = audit;
    }
    async publish(type, companyId, actor, context, payload, correlationId) {
        const envelope = {
            event_id: (0, crypto_1.randomUUID)(),
            event_type: type,
            occurred_at: new Date().toISOString(),
            company_id: companyId,
            actor,
            context,
            payload,
            correlation_id: correlationId ?? (0, crypto_1.randomUUID)(),
        };
        // guaranteed audit write before fan-out to other subscribers
        await this.audit.recordFromEvent(envelope);
        this.emitter.emit(type, envelope);
        this.emitter.emit('*', envelope);
    }
};
exports.DomainEventBus = DomainEventBus;
exports.DomainEventBus = DomainEventBus = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [event_emitter_1.EventEmitter2,
        audit_service_1.AuditService])
], DomainEventBus);
//# sourceMappingURL=event-bus.service.js.map