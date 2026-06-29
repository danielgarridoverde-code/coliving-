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
exports.FinanceOpsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let FinanceOpsService = class FinanceOpsService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    // ---------------------------------------------------------------------
    // Payments / obligations
    // ---------------------------------------------------------------------
    async listObligations(contractId, status) {
        return this.db.withTenantClient(async (client) => {
            const clauses = [];
            const params = [];
            if (contractId) {
                params.push(contractId);
                clauses.push(`po.contract_id=$${params.length}`);
            }
            if (status) {
                params.push(status);
                clauses.push(`po.status=$${params.length}`);
            }
            const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
            const { rows } = await client.query(`SELECT po.*, c.contract_number, c.property_id, c.room_id, c.resident_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM payment_obligations po
           JOIN contracts c ON c.id = po.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY po.due_date`, params);
            return rows;
        });
    }
    async listPayments(contractId) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            let limit = 'LIMIT 100';
            if (contractId) {
                params.push(contractId);
                where = 'WHERE pay.contract_id=$1';
                limit = '';
            }
            const { rows } = await client.query(`SELECT pay.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pay.payment_date DESC ${limit}`, params);
            return rows;
        });
    }
    /**
     * Records a payment against an obligation (or freestanding), updates the
     * obligation's amount_paid/status, writes the matching `incomes` row, and
     * publishes PaymentReceived + IncomeRecorded — the sole inputs to the
     * financial_metric_snapshots computed by coliving-analytics.
     */
    async recordPayment(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [dto.contract_id]);
            const contract = contractRows[0];
            if (!contract)
                throw new common_1.NotFoundException('Contract not found');
            const { rows: paymentRows } = await client.query(`INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, recorded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.obligation_id ?? null, dto.contract_id, dto.resident_id, dto.amount, dto.payment_date, dto.method, this.tenant.userId]);
            const payment = paymentRows[0];
            let obligation;
            if (dto.obligation_id) {
                const { rows } = await client.query(`UPDATE payment_obligations
              SET amount_paid = amount_paid + $2,
                  status = CASE WHEN amount_paid + $2 >= amount_due THEN 'PAID'
                                 WHEN amount_paid + $2 > 0 THEN 'PARTIAL'
                                 ELSE status END
            WHERE id=$1 RETURNING *`, [dto.obligation_id, dto.amount]);
                obligation = rows[0];
            }
            const { rows: incomeRows } = await client.query(`INSERT INTO incomes (company_id, property_id, room_id, contract_id, resident_id, type, amount, payment_id, income_date)
         VALUES ($1,$2,$3,$4,$5,'RENT',$6,$7,$8) RETURNING *`, [this.tenant.companyId, contract.property_id, contract.room_id, contract.id, contract.resident_id, dto.amount, payment.id, dto.payment_date]);
            const context = { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id };
            await this.bus.publish(domain_events_1.DomainEvent.PAYMENT_RECEIVED, this.tenant.companyId, this.actor(), context, { payment_id: payment.id, obligation_id: dto.obligation_id, amount: dto.amount, obligation_status: obligation?.status });
            await this.bus.publish(domain_events_1.DomainEvent.INCOME_RECORDED, this.tenant.companyId, this.actor(), context, { income_id: incomeRows[0].id, type: 'RENT', amount: dto.amount, income_date: dto.payment_date });
            return payment;
        });
    }
    // ---------------------------------------------------------------------
    // Expenses
    // ---------------------------------------------------------------------
    async createExpense(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO expenses (company_id, property_id, room_id, category, amount, expense_date, vendor, responsible)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.room_id ?? null, dto.category, dto.amount, dto.expense_date, dto.vendor ?? null, this.tenant.userId]);
            const expense = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.EXPENSE_RECORDED, this.tenant.companyId, this.actor(), { property_id: dto.property_id, room_id: dto.room_id }, { expense_id: expense.id, category: expense.category, amount: expense.amount, expense_date: expense.expense_date });
            return expense;
        });
    }
    async listExpenses(propertyId) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            let limit = 'LIMIT 100';
            if (propertyId) {
                params.push(propertyId);
                where = 'WHERE e.property_id=$1';
                limit = '';
            }
            const { rows } = await client.query(`SELECT e.*, p.name AS property_name, r.name AS room_name
           FROM expenses e
           JOIN properties p ON p.id = e.property_id
           LEFT JOIN rooms r ON r.id = e.room_id
           ${where}
          ORDER BY e.expense_date DESC ${limit}`, params);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Deposits
    // ---------------------------------------------------------------------
    async listDeposits(status) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            if (status) {
                params.push(status);
                where = 'WHERE d.status=$1';
            }
            const { rows } = await client.query(`SELECT d.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY d.created_at DESC`, params);
            return rows;
        });
    }
    async getDeposit(contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM deposits WHERE contract_id=$1`, [contractId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Deposit not found');
            return rows[0];
        });
    }
    /**
     * Manual settlement endpoint (admin can also rely on the automatic
     * settlement performed by DepositSettlementListener on CheckOutCompleted).
     */
    async settleDeposit(contractId, returnedAmount) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE deposits
            SET returned_amount=$2,
                status = CASE WHEN $2 >= amount THEN 'FULL_RETURN'
                               WHEN $2 > 0 THEN 'PARTIAL_RETURN'
                               ELSE 'RETAINED' END
          WHERE contract_id=$1 RETURNING *`, [contractId, returnedAmount]);
            if (!rows[0])
                throw new common_1.NotFoundException('Deposit not found');
            const deposit = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.DEPOSIT_SETTLED, this.tenant.companyId, this.actor(), { contract_id: contractId, resident_id: deposit.resident_id }, { deposit_id: deposit.id, returned_amount: returnedAmount, status: deposit.status });
            return deposit;
        });
    }
    async listPenalties(status) {
        return this.db.withTenantClient(async (client) => {
            const params = [];
            let where = '';
            let limit = 'LIMIT 100';
            if (status) {
                params.push(status);
                where = 'WHERE pen.status=$1';
                limit = '';
            }
            const { rows } = await client.query(`SELECT pen.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM penalties pen
           JOIN contracts c ON c.id = pen.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pen.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pen.created_at DESC ${limit}`, params);
            return rows;
        });
    }
};
exports.FinanceOpsService = FinanceOpsService;
exports.FinanceOpsService = FinanceOpsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], FinanceOpsService);
//# sourceMappingURL=finance-ops.service.js.map