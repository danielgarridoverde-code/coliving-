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
exports.InvestmentListeners = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
function addMonths(date, months) {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
}
function toISODate(d) {
    return d.toISOString().slice(0, 10);
}
/**
 * Generates the amortization (debt_service) and straight-line
 * depreciation schedules referenced by financial_metric_snapshots
 * (debt_service, depreciation_period/accumulated).
 */
let InvestmentListeners = class InvestmentListeners {
    constructor(pool) {
        this.pool = pool;
    }
    /**
     * Standard mortgage amortization: monthly_payment is fixed (computed at
     * origination); split into principal/interest per period until balance
     * reaches zero.
     */
    async onFinancingOriginated(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { financing_id, principal_amount, interest_rate, term_months, start_date, monthly_payment } = envelope.payload;
            const monthlyRate = interest_rate / 12;
            let balance = Number(principal_amount);
            let due = new Date(start_date);
            for (let i = 0; i < term_months; i++) {
                due = i === 0 ? due : addMonths(due, 1);
                const interestPortion = balance * monthlyRate;
                let principalPortion = monthly_payment - interestPortion;
                if (i === term_months - 1 || principalPortion > balance)
                    principalPortion = balance;
                balance = Math.max(0, balance - principalPortion);
                await client.query(`INSERT INTO debt_service (financing_id, due_date, principal_portion, interest_portion, total_payment, balance_after, status)
           VALUES ($1,$2,$3,$4,$5,$6,'SCHEDULED')`, [financing_id, toISODate(due), principalPortion, interestPortion, principalPortion + interestPortion, balance]);
            }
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
    /** Straight-line depreciation over depreciation_life_months for CAPEX entries. */
    async onCapexRecorded(envelope) {
        await this.generateStraightLineSchedule('CAPEX', envelope.payload.capex_id, envelope.payload.amount, envelope.payload.entry_date, envelope.payload.depreciation_life_months);
    }
    /** Standard 27.5yr (330mo) residential real-estate depreciation on the acquisition's total_initial_investment. */
    async onPropertyAcquired(envelope) {
        const client = await this.pool.connect();
        let acquisitionDate;
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows } = await client.query(`SELECT acquisition_date FROM property_acquisitions WHERE id=$1`, [envelope.payload.acquisition_id]);
            await client.query('COMMIT');
            if (!rows[0])
                return;
            acquisitionDate = rows[0].acquisition_date;
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
        await this.generateStraightLineSchedule('ACQUISITION', envelope.payload.acquisition_id, envelope.payload.total_initial_investment, acquisitionDate, 330);
    }
    async generateStraightLineSchedule(sourceType, sourceId, amount, startDate, lifeMonths) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const monthlyAmount = Number(amount) / lifeMonths;
            let accumulated = 0;
            let period = new Date(startDate);
            for (let i = 0; i < lifeMonths; i++) {
                period = i === 0 ? period : addMonths(period, 1);
                accumulated += monthlyAmount;
                await client.query(`INSERT INTO depreciation_schedules (source_type, source_id, period, depreciation_amount, accumulated_depreciation, book_value)
           VALUES ($1,$2,$3,$4,$5,$6)`, [sourceType, sourceId, toISODate(period), monthlyAmount, accumulated, Number(amount) - accumulated]);
            }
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
exports.InvestmentListeners = InvestmentListeners;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.FINANCING_ORIGINATED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvestmentListeners.prototype, "onFinancingOriginated", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.CAPEX_RECORDED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvestmentListeners.prototype, "onCapexRecorded", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PROPERTY_ACQUIRED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvestmentListeners.prototype, "onPropertyAcquired", null);
exports.InvestmentListeners = InvestmentListeners = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], InvestmentListeners);
//# sourceMappingURL=investment.listeners.js.map