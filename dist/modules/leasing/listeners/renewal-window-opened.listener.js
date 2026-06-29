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
var RenewalWindowOpenedListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenewalWindowOpenedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
/**
 * RenewalWindowOpened is published by the automation engine ("Renewal
 * Pipeline" automation_rule, ~60 days before contract end_date). This
 * opens the renewal_processes row so the resident's response (via
 * LeasingService.respondToRenewal) has somewhere to land.
 */
let RenewalWindowOpenedListener = RenewalWindowOpenedListener_1 = class RenewalWindowOpenedListener {
    constructor(sys) {
        this.sys = sys;
        this.logger = new common_1.Logger(RenewalWindowOpenedListener_1.name);
    }
    async handle(envelope) {
        const { contract_id } = envelope.context;
        if (!contract_id) {
            this.logger.warn(`RENEWAL_WINDOW_OPENED: missing contract_id in context (event_id=${envelope.event_id}), skipping`);
            return;
        }
        await this.sys.withSystemClient(async (client) => {
            await client.query(`INSERT INTO renewal_processes (contract_id, stage, resident_response)
         VALUES ($1,'OPEN','NO_RESPONSE')
         ON CONFLICT (contract_id) DO NOTHING`, [contract_id]);
        });
    }
};
exports.RenewalWindowOpenedListener = RenewalWindowOpenedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], RenewalWindowOpenedListener.prototype, "handle", null);
exports.RenewalWindowOpenedListener = RenewalWindowOpenedListener = RenewalWindowOpenedListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService])
], RenewalWindowOpenedListener);
//# sourceMappingURL=renewal-window-opened.listener.js.map