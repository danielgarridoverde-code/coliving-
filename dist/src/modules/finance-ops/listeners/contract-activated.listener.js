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
exports.ContractActivatedListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const common_2 = require("@nestjs/common");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
/**
 * Subscriber to ContractActivated (Event Model, D6 Finance row):
 * generates one PaymentObligation per month of the contract term and
 * the initial Deposit record. Runs with system_worker (BYPASSRLS) since
 * it executes outside the originating request's tenant transaction.
 */
let ContractActivatedListener = class ContractActivatedListener {
    constructor(pool) {
        this.pool = pool;
    }
    async handle(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { contract_id, resident_id } = envelope.context;
            const { start_date, end_date, monthly_rent, deposit_amount } = envelope.payload;
            // one obligation per month in [start_date, end_date)
            const cursor = new Date(start_date);
            const end = new Date(end_date);
            while (cursor < end) {
                await client.query(`INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, status)
           VALUES ($1, $2, $3, $4, 'PENDING')`, [envelope.company_id, contract_id, cursor.toISOString().slice(0, 10), monthly_rent]);
                cursor.setMonth(cursor.getMonth() + 1);
            }
            await client.query(`INSERT INTO deposits (company_id, contract_id, resident_id, amount, status)
         VALUES ($1, $2, $3, $4, 'PENDING')`, [envelope.company_id, contract_id, resident_id, deposit_amount]);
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
};
exports.ContractActivatedListener = ContractActivatedListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CONTRACT_ACTIVATED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ContractActivatedListener.prototype, "handle", null);
exports.ContractActivatedListener = ContractActivatedListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_2.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], ContractActivatedListener);
//# sourceMappingURL=contract-activated.listener.js.map