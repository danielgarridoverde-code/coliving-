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
exports.DepositSettlementListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * CheckOutCompleted -> settle the deposit. If damages were found, the
 * check_outs.settlement JSON (set by coliving-leasing's checkOut) is
 * expected to carry a `deduction` amount; otherwise the full deposit
 * is returned. Publishes DepositSettled.
 */
let DepositSettlementListener = class DepositSettlementListener {
    constructor(pool, bus) {
        this.pool = pool;
        this.bus = bus;
    }
    async handle(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { contract_id, resident_id } = envelope.context;
            const { rows: depositRows } = await client.query(`SELECT * FROM deposits WHERE contract_id=$1`, [contract_id]);
            const deposit = depositRows[0];
            if (!deposit) {
                await client.query('COMMIT');
                return;
            }
            const { rows: checkOutRows } = await client.query(`SELECT settlement FROM check_outs WHERE id=$1`, [envelope.payload.check_out_id]);
            const deduction = Number(checkOutRows[0]?.settlement?.deduction ?? 0);
            const returned = Math.max(0, Number(deposit.amount) - deduction);
            const { rows } = await client.query(`UPDATE deposits
            SET returned_amount=$2,
                status = CASE WHEN $2 >= amount THEN 'FULL_RETURN'
                               WHEN $2 > 0 THEN 'PARTIAL_RETURN'
                               ELSE 'RETAINED' END
          WHERE id=$1 RETURNING *`, [deposit.id, returned]);
            await client.query('COMMIT');
            await this.bus.publish(domain_events_1.DomainEvent.DEPOSIT_SETTLED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { contract_id, resident_id }, { deposit_id: deposit.id, returned_amount: returned, status: rows[0].status });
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
exports.DepositSettlementListener = DepositSettlementListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CHECK_OUT_COMPLETED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], DepositSettlementListener.prototype, "handle", null);
exports.DepositSettlementListener = DepositSettlementListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        event_bus_service_1.DomainEventBus])
], DepositSettlementListener);
//# sourceMappingURL=check-out-completed.listener.js.map