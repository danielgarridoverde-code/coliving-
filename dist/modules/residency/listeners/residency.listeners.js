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
exports.ResidencyListeners = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * The `residents` row already exists (status PROSPECT) by the time a
 * contract is created, since contracts.resident_id is NOT NULL. These
 * listeners transition that row's status as the lease activates/ends.
 */
let ResidencyListeners = class ResidencyListeners {
    constructor(sys, bus) {
        this.sys = sys;
        this.bus = bus;
    }
    async onContractActivated(envelope) {
        const { resident_id, room_id } = envelope.context;
        await this.sys.withSystemClient(async (client) => {
            await client.query(`UPDATE residents SET status='ACTIVE', room_id=$2, move_in_date=$3, move_out_date=NULL WHERE id=$1`, [resident_id, room_id, envelope.payload.start_date]);
        });
        await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_ACTIVATED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, envelope.context, { move_in_date: envelope.payload.start_date });
    }
    async onCheckOutCompleted(envelope) {
        const { resident_id } = envelope.context;
        await this.sys.withSystemClient(async (client) => {
            await client.query(`UPDATE residents SET status='EGRESSED', move_out_date=CURRENT_DATE WHERE id=$1`, [resident_id]);
        });
        await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_EGRESSED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, envelope.context, {});
    }
};
exports.ResidencyListeners = ResidencyListeners;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CONTRACT_ACTIVATED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ResidencyListeners.prototype, "onContractActivated", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CHECK_OUT_COMPLETED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ResidencyListeners.prototype, "onCheckOutCompleted", null);
exports.ResidencyListeners = ResidencyListeners = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService,
        event_bus_service_1.DomainEventBus])
], ResidencyListeners);
//# sourceMappingURL=residency.listeners.js.map