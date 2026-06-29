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
const notify_service_1 = require("../../common/notify/notify.service");
let FinanceOpsService = class FinanceOpsService {
    constructor(db, tenant, bus, notify) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
        this.notify = notify;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    // ---------------------------------------------------------------------
    // Payments / obligations
    // ---------------------------------------------------------------------
    async createObligation(dto) {
        return this.db.withTenantClient(async (client) => {
            // RLS-filtered lookup: if contract belongs to a different company, this returns 0 rows
            const { rows: contractCheck } = await client.query(`SELECT id FROM contracts WHERE id=$1`, [dto.contract_id]);
            if (!contractCheck[0])
                throw new common_1.NotFoundException('Contract not found');
            const { rows } = await client.query(`INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, description, status)
         VALUES ($1,$2,$3,$4,$5,'PENDING')
         RETURNING *`, [this.tenant.companyId, dto.contract_id, dto.due_date, dto.amount_due, dto.description ?? null]);
            return rows[0];
        });
    }
    async listObligations(contractId, status, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`po.company_id=$${params.length}`);
            if (contractId) {
                params.push(contractId);
                clauses.push(`po.contract_id=$${params.length}`);
            }
            if (status) {
                params.push(status);
                clauses.push(`po.status=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT po.*, c.contract_number, c.property_id, c.room_id, c.resident_id,
                p.name AS property_name, r.name AS room_name,
                u.id AS resident_user_id, u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM payment_obligations po
           JOIN contracts c ON c.id = po.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY po.due_date
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    async listPayments(contractId, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`pay.company_id=$${params.length}`);
            if (contractId) {
                params.push(contractId);
                clauses.push(`pay.contract_id=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT pay.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pay.payment_date DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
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
                await client.query(`SELECT id FROM payment_obligations WHERE id=$1 FOR UPDATE`, [dto.obligation_id]);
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
    async listExpenses(propertyId, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [];
            const clauses = [];
            params.push(this.tenant.companyId);
            clauses.push(`e.company_id=$${params.length}`);
            if (propertyId) {
                params.push(propertyId);
                clauses.push(`e.property_id=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT e.*, p.name AS property_name, r.name AS room_name,
                COUNT(*) OVER() AS total_count
           FROM expenses e
           JOIN properties p ON p.id = e.property_id
           LEFT JOIN rooms r ON r.id = e.room_id
           ${where}
          ORDER BY e.expense_date DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    // ---------------------------------------------------------------------
    // Deposits
    // ---------------------------------------------------------------------
    async listDeposits(status, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [];
            const clauses = [];
            params.push(this.tenant.companyId);
            clauses.push(`d.company_id=$${params.length}`);
            if (status) {
                params.push(status);
                clauses.push(`d.status=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT d.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY d.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    async getDeposit(contractId) {
        return this.db.withTenantReadClient(async (client) => {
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
    // ─── Payment confirmation ──────────────────────────────────────────────────
    async confirmPayment(paymentId) {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role !== 'OWNER' && this.tenant.role !== 'SYSTEM') {
                const { rows } = await client.query(`SELECT id FROM admin_module_permissions WHERE company_id=$1 AND admin_user_id=$2 AND module='payments:confirm'`, [this.tenant.companyId, this.tenant.userId]);
                if (!rows[0])
                    throw new common_1.ForbiddenException('No tienes permiso para confirmar pagos');
            }
            const { rows: payRows } = await client.query(`UPDATE payments
            SET status='CONFIRMED', confirmed_at=now(), confirmed_by=$2
          WHERE id=$1 AND company_id=$3
          RETURNING *`, [paymentId, this.tenant.userId, this.tenant.companyId]);
            if (!payRows[0])
                throw new common_1.NotFoundException('Payment not found');
            const payment = payRows[0];
            const { rows: resident } = await client.query(`SELECT u.id AS user_id, u.email, u.first_name, c.contract_number, pay.amount
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE pay.id = $1`, [paymentId]);
            if (resident[0]) {
                const { user_id, email, first_name, contract_number, amount } = resident[0];
                const title = '✅ Pago confirmado';
                const message = `Hola ${first_name}, confirmamos la recepción de tu pago de $${Number(amount).toFixed(2)} para el contrato ${contract_number}. Gracias.`;
                await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,'PAYMENT_CONFIRMED','IN_APP','PENDING',now())`, [this.tenant.companyId, user_id, title, message]);
                await client.query(`UPDATE payments SET receipt_sent_at=now() WHERE id=$1`, [paymentId]);
                if (email) {
                    this.notify.send({ companyId: this.tenant.companyId, userId: user_id, title, message, type: 'PAYMENT_CONFIRMED', email });
                }
            }
            return payment;
        });
    }
    // ─── Deposit deductions & settlement ─────────────────────────────────────────
    async listDepositDeductions(depositId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT dd.*, u.first_name AS created_by_name
           FROM deposit_deductions dd
           LEFT JOIN users u ON u.id = dd.created_by
          WHERE dd.deposit_id = $1
          ORDER BY dd.created_at`, [depositId]);
            return rows;
        });
    }
    async addDepositDeduction(depositId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: depRows } = await client.query(`SELECT id FROM deposits WHERE id=$1`, [depositId]);
            if (!depRows[0])
                throw new common_1.NotFoundException('Deposit not found');
            const { rows } = await client.query(`INSERT INTO deposit_deductions (company_id, deposit_id, description, category, amount, created_by)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, depositId, dto.description, dto.category, dto.amount, this.tenant.userId]);
            const deduction = rows[0];
            // Recompute deduction_total on deposits
            await client.query(`UPDATE deposits
            SET deduction_total = (SELECT COALESCE(SUM(amount),0) FROM deposit_deductions WHERE deposit_id=$1)
          WHERE id=$1`, [depositId]);
            return deduction;
        });
    }
    async removeDepositDeduction(depositId, deductionId) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`DELETE FROM deposit_deductions WHERE id=$1 AND deposit_id=$2`, [deductionId, depositId]);
            await client.query(`UPDATE deposits
            SET deduction_total = (SELECT COALESCE(SUM(amount),0) FROM deposit_deductions WHERE deposit_id=$1)
          WHERE id=$1`, [depositId]);
            return { deleted: true };
        });
    }
    async getDepositStatement(depositId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: depRows } = await client.query(`SELECT d.*,
                c.contract_number, c.property_id, c.room_id, c.start_date, c.end_date,
                p.name AS property_name, ro.name AS room_name,
                u.first_name, u.last_name, u.email
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms ro ON ro.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE d.id = $1`, [depositId]);
            if (!depRows[0])
                throw new common_1.NotFoundException('Deposit not found');
            const deposit = depRows[0];
            const { rows: deductions } = await client.query(`SELECT * FROM deposit_deductions WHERE deposit_id=$1 ORDER BY created_at`, [depositId]);
            return { deposit, deductions };
        });
    }
    async sendDepositStatement(depositId) {
        return this.db.withTenantClient(async (client) => {
            const { deposit, deductions } = await this.getDepositStatement(depositId);
            const refund = Number(deposit.refund_amount ?? 0);
            const balanceDue = Number(deposit.balance_due ?? 0);
            const total = Number(deposit.deduction_total ?? 0);
            const lines = deductions.map((d) => `  • ${d.description} [${d.category}]: $${Number(d.amount).toFixed(2)}`).join('\n');
            const bodyLines = [
                `Estimado/a ${deposit.first_name} ${deposit.last_name},`,
                '',
                `Le presentamos el estado de cuenta de su depósito de garantía para: ${deposit.property_name} — ${deposit.room_name}`,
                '',
                `Depósito original: $${Number(deposit.amount).toFixed(2)}`,
                '',
                `Deducciones (${deductions.length} ítem${deductions.length !== 1 ? 's' : ''}):`,
                lines || '  (ninguna)',
                `Total deducciones: $${total.toFixed(2)}`,
                '',
                refund > 0
                    ? `REEMBOLSO A SU FAVOR: $${refund.toFixed(2)}`
                    : balanceDue > 0
                        ? `SALDO PENDIENTE A PAGAR: $${balanceDue.toFixed(2)}`
                        : 'El depósito fue consumido exactamente por las deducciones. No hay reembolso ni saldo pendiente.',
                '',
                'Para confirmar recibo de este estado de cuenta, ingrese al portal y firme digitalmente.',
            ];
            const emailBody = bodyLines.join('\n');
            // In-app notification
            const { rows: userRows } = await client.query(`SELECT u.id, u.email FROM residents r JOIN users u ON u.id = r.user_id WHERE r.id = $1`, [deposit.resident_id]);
            if (userRows[0]) {
                const { id: userId, email } = userRows[0];
                await client.query(`INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,'DEPOSIT_STATEMENT','IN_APP','PENDING',now())`, [this.tenant.companyId, userId, 'Estado de cuenta de depósito', emailBody.slice(0, 300) + '…']);
                if (email) {
                    this.notify.send({ companyId: this.tenant.companyId, userId, title: 'Estado de cuenta de depósito', message: emailBody, email });
                }
            }
            await client.query(`UPDATE deposits SET statement_sent_at=now(), status='SETTLED' WHERE id=$1`, [depositId]);
            return { ...deposit, deductions };
        });
    }
    async acknowledgeDeposit(depositId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE deposits
            SET resident_acknowledged_at=now(),
                resident_acknowledgment_name=$2,
                status='ACKNOWLEDGED'
          WHERE id=$1 AND status IN ('SETTLED','ACKNOWLEDGED')
          RETURNING *`, [depositId, dto.full_name.trim()]);
            if (!rows[0])
                throw new common_1.NotFoundException('Deposit not found or not yet in SETTLED state');
            return rows[0];
        });
    }
    async getMyDeposit() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: depRows } = await client.query(`SELECT d.*,
                c.contract_number, p.name AS property_name, ro.name AS room_name,
                u.first_name, u.last_name, u.email
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms ro ON ro.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE res.user_id = $1
          ORDER BY d.created_at DESC
          LIMIT 1`, [this.tenant.userId]);
            if (!depRows[0])
                return null;
            const deposit = depRows[0];
            const { rows: deductions } = await client.query(`SELECT dd.*, u2.first_name || ' ' || u2.last_name AS created_by_name
           FROM deposit_deductions dd
           LEFT JOIN users u2 ON u2.id = dd.created_by
          WHERE dd.deposit_id = $1
          ORDER BY dd.created_at`, [deposit.id]);
            return { deposit, deductions };
        });
    }
    async listPenalties(status, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [];
            const clauses = [];
            params.push(this.tenant.companyId);
            clauses.push(`pen.company_id=$${params.length}`);
            if (status) {
                params.push(status);
                clauses.push(`pen.status=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT pen.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM penalties pen
           JOIN contracts c ON c.id = pen.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pen.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pen.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    async generateMonthlyObligations(dueDate, description) {
        return this.db.withTenantClient(async (client) => {
            // Fetch all ACTIVE contracts with their monthly_rent for this company
            const { rows: contracts } = await client.query(`SELECT id, monthly_rent FROM contracts WHERE company_id=$1 AND status='ACTIVE'`, [this.tenant.companyId]);
            if (contracts.length === 0)
                return { created: 0, skipped: 0 };
            let created = 0;
            let skipped = 0;
            for (const c of contracts) {
                // Skip if an obligation already exists for this contract + due_date
                const { rows: existing } = await client.query(`SELECT id FROM payment_obligations WHERE company_id=$1 AND contract_id=$2 AND due_date=$3 LIMIT 1`, [this.tenant.companyId, c.id, dueDate]);
                if (existing[0]) {
                    skipped++;
                    continue;
                }
                await client.query(`INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, description, status)
           VALUES ($1,$2,$3,$4,$5,'PENDING')`, [this.tenant.companyId, c.id, dueDate, c.monthly_rent, description ?? null]);
                created++;
            }
            return { created, skipped, total: contracts.length };
        });
    }
    async updatePayment(paymentId, dto) {
        return this.db.withTenantClient(async (client) => {
            const sets = [];
            const vals = [paymentId, this.tenant.companyId];
            if (dto.amount !== undefined) {
                vals.push(dto.amount);
                sets.push(`amount=$${vals.length}`);
            }
            if (dto.payment_date !== undefined) {
                vals.push(dto.payment_date);
                sets.push(`payment_date=$${vals.length}`);
            }
            if (dto.method !== undefined) {
                vals.push(dto.method);
                sets.push(`method=$${vals.length}`);
            }
            if (sets.length === 0)
                throw new Error('Nothing to update');
            const { rows } = await client.query(`UPDATE payments SET ${sets.join(',')} WHERE id=$1 AND company_id=$2 RETURNING *`, vals);
            if (!rows[0])
                throw new common_1.NotFoundException('Payment not found');
            return rows[0];
        });
    }
    async updateExpense(expenseId, dto) {
        return this.db.withTenantClient(async (client) => {
            const sets = [];
            const vals = [expenseId, this.tenant.companyId];
            if (dto.vendor !== undefined) {
                vals.push(dto.vendor);
                sets.push(`vendor=$${vals.length}`);
            }
            if (dto.amount !== undefined) {
                vals.push(dto.amount);
                sets.push(`amount=$${vals.length}`);
            }
            if (dto.category !== undefined) {
                vals.push(dto.category);
                sets.push(`category=$${vals.length}`);
            }
            if (dto.expense_date !== undefined) {
                vals.push(dto.expense_date);
                sets.push(`expense_date=$${vals.length}`);
            }
            if (sets.length === 0)
                throw new Error('Nothing to update');
            const { rows } = await client.query(`UPDATE expenses SET ${sets.join(',')} WHERE id=$1 AND company_id=$2 RETURNING *`, vals);
            if (!rows[0])
                throw new common_1.NotFoundException('Expense not found');
            return rows[0];
        });
    }
    async deletePayment(paymentId) {
        return this.db.withTenantClient(async (client) => {
            // Remove linked income record first (FK)
            await client.query(`DELETE FROM incomes WHERE payment_id=$1`, [paymentId]);
            const { rowCount } = await client.query(`DELETE FROM payments WHERE id=$1 AND company_id=$2`, [paymentId, this.tenant.companyId]);
            if (!rowCount)
                throw new common_1.NotFoundException('Payment not found');
            return { ok: true };
        });
    }
    async deleteExpense(expenseId) {
        return this.db.withTenantClient(async (client) => {
            const { rowCount } = await client.query(`DELETE FROM expenses WHERE id=$1 AND company_id=$2`, [expenseId, this.tenant.companyId]);
            if (!rowCount)
                throw new common_1.NotFoundException('Expense not found');
            return { ok: true };
        });
    }
};
exports.FinanceOpsService = FinanceOpsService;
exports.FinanceOpsService = FinanceOpsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus,
        notify_service_1.NotifyService])
], FinanceOpsService);
//# sourceMappingURL=finance-ops.service.js.map