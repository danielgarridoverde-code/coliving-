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
var ContractActivatedListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContractActivatedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const system_database_service_1 = require("../../../common/database/system-database.service");
const domain_events_1 = require("../../../common/events/domain-events");
/**
 * Subscriber to ContractActivated (Event Model, D6 Finance row):
 * generates one PaymentObligation per month of the contract term and
 * the initial Deposit record. Runs with system_worker (BYPASSRLS) since
 * it executes outside the originating request's tenant transaction.
 */
let ContractActivatedListener = ContractActivatedListener_1 = class ContractActivatedListener {
    constructor(sys) {
        this.sys = sys;
        this.logger = new common_1.Logger(ContractActivatedListener_1.name);
    }
    async handle(envelope) {
        const { contract_id, resident_id } = envelope.context;
        if (!contract_id || !resident_id) {
            this.logger.warn(`CONTRACT_ACTIVATED: missing contract_id or resident_id in context (event_id=${envelope.event_id}), skipping`);
            return;
        }
        const { start_date, end_date, monthly_rent, deposit_amount } = envelope.payload;
        await this.sys.withSystemClient(async (client) => {
            // Single INSERT replaces the previous month-by-month loop (N round-trips → 1).
            // generate_series produces one row per month in [start_date, end_date); the
            // WHERE guard mirrors the original `while (cursor < end)` stop condition and
            // makes the idempotency invariant explicit at the SQL level.
            await client.query(`INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, status)
         SELECT $1, $2, gs::date, $3, 'PENDING'
           FROM generate_series($4::date, $5::date, '1 month'::interval) AS gs
          WHERE gs::date < $5::date
         ON CONFLICT (contract_id, due_date) DO NOTHING`, [envelope.company_id, contract_id, monthly_rent, start_date, end_date]);
            await client.query(`INSERT INTO deposits (company_id, contract_id, resident_id, amount, status)
         VALUES ($1, $2, $3, $4, 'PENDING')
         ON CONFLICT (contract_id) DO NOTHING`, [envelope.company_id, contract_id, resident_id, deposit_amount]);
        });
    }
};
exports.ContractActivatedListener = ContractActivatedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CONTRACT_ACTIVATED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContractActivatedListener.prototype, "handle", null);
exports.ContractActivatedListener = ContractActivatedListener = ContractActivatedListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService])
], ContractActivatedListener);
//# sourceMappingURL=contract-activated.listener.js.map