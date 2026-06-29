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
exports.LeasingService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let LeasingService = class LeasingService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    async create(dto) {
        return this.db.withTenantClient(async (client) => {
            const contractNumber = `C-${Date.now()}`;
            const { rows } = await client.query(`INSERT INTO contracts
           (company_id, contract_number, resident_id, room_id, property_id,
            start_date, end_date, monthly_rent, deposit_amount, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'DRAFT')
         RETURNING *`, [
                this.tenant.companyId, contractNumber, dto.resident_id, dto.room_id,
                dto.property_id, dto.start_date, dto.end_date, dto.monthly_rent, dto.deposit_amount,
            ]);
            const contract = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.CONTRACT_GENERATED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { contract_number: contractNumber, terms: dto });
            return contract;
        });
    }
    async send(contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE contracts SET status='SENT' WHERE id=$1 RETURNING *`, [contractId]);
            const contract = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.CONTRACT_SENT, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contract.id }, { sent_at: new Date().toISOString() });
            return contract;
        });
    }
    async sign(contractId, signer) {
        return this.db.withTenantClient(async (client) => {
            if (this.tenant.role === 'RESIDENT') {
                const { rows: ownerRows } = await client.query(`SELECT r.user_id FROM contracts c JOIN residents r ON r.id = c.resident_id WHERE c.id=$1`, [contractId]);
                if (ownerRows[0]?.user_id !== this.tenant.userId) {
                    throw new common_1.ForbiddenException("Cannot sign another resident's contract");
                }
            }
            const { rows } = await client.query(`UPDATE contracts SET status='SIGNED', signed_at=now() WHERE id=$1 RETURNING *`, [contractId]);
            const contract = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.CONTRACT_SIGNED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contract.id }, { signed_at: contract.signed_at, signer });
            return contract;
        });
    }
    /**
     * RM006-010: activation is the trigger point for the whole operational
     * chain — generates PaymentObligations, sets room OCCUPIED, and starts
     * the renewal pipeline. Each effect is a *subscriber* to ContractActivated,
     * not called directly here (see finance-ops & automation listeners).
     */
    async activate(contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE contracts SET status='ACTIVE' WHERE id=$1 RETURNING *`, [contractId]);
            const contract = rows[0];
            await client.query(`UPDATE rooms SET status='OCCUPIED' WHERE id=$1`, [contract.room_id]);
            await this.bus.publish(domain_events_1.DomainEvent.CONTRACT_ACTIVATED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, {
                start_date: contract.start_date,
                end_date: contract.end_date,
                monthly_rent: contract.monthly_rent,
                deposit_amount: contract.deposit_amount,
            });
            return contract;
        });
    }
    /** List + filter for the Contracts List screen. */
    list(status, propertyId, residentId) {
        return this.db.withTenantClient(async (client) => {
            const conditions = [];
            const params = [];
            if (status) {
                params.push(status);
                conditions.push(`c.status=$${params.length}`);
            }
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`c.property_id=$${params.length}`);
            }
            if (residentId) {
                params.push(residentId);
                conditions.push(`c.resident_id=$${params.length}`);
            }
            const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
            const { rows } = await client.query(`SELECT c.*, u.first_name, u.last_name, rm.name AS room_name, p.name AS property_name
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           JOIN rooms rm ON rm.id = c.room_id
           JOIN properties p ON p.id = c.property_id
          ${where}
          ORDER BY c.created_at DESC`, params);
            return rows;
        });
    }
    findOne(contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT c.*, u.first_name, u.last_name, u.email, u.phone, rm.name AS room_name, p.name AS property_name
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           JOIN rooms rm ON rm.id = c.room_id
           JOIN properties p ON p.id = c.property_id
          WHERE c.id=$1`, [contractId]);
            return rows[0];
        });
    }
    // ---------------------------------------------------------------------
    // Renewal pipeline
    // ---------------------------------------------------------------------
    getRenewalProcess(contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM renewal_processes WHERE contract_id=$1 ORDER BY created_at DESC LIMIT 1`, [contractId]);
            return rows[0];
        });
    }
    /**
     * Resident's renewal decision. RENEW -> RenewalApproved (admin can later
     * issue a new contract via create()+activate(), linked via
     * renewal_processes.new_contract_id). NOT_RENEW -> NonRenewalDeclared,
     * which coliving-crm-vacancy listens to in order to open a FUTURE vacancy.
     */
    async respondToRenewal(contractId, response) {
        return this.db.withTenantClient(async (client) => {
            const { rows: contractRows } = await client.query(`SELECT c.*, r.user_id AS resident_user_id FROM contracts c JOIN residents r ON r.id = c.resident_id WHERE c.id=$1`, [contractId]);
            const contract = contractRows[0];
            if (this.tenant.role === 'RESIDENT' && contract?.resident_user_id !== this.tenant.userId) {
                throw new common_1.ForbiddenException("Cannot respond to renewal for another resident's contract");
            }
            const { rows } = await client.query(`UPDATE renewal_processes SET resident_response=$2, stage='RESPONDED', updated_at=now()
           WHERE contract_id=$1 AND stage != 'CLOSED'
         RETURNING *`, [contractId, response]);
            let process = rows[0];
            if (!process) {
                const inserted = await client.query(`INSERT INTO renewal_processes (contract_id, stage, resident_response)
           VALUES ($1,'RESPONDED',$2) RETURNING *`, [contractId, response]);
                process = inserted.rows[0];
            }
            await this.bus.publish(domain_events_1.DomainEvent.RESIDENT_RENEWAL_RESPONSE_RECEIVED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { response, renewal_process_id: process.id });
            if (response === 'RENEW') {
                await client.query(`UPDATE renewal_processes SET stage='APPROVED', admin_decision='APPROVED' WHERE id=$1`, [process.id]);
                await this.bus.publish(domain_events_1.DomainEvent.RENEWAL_APPROVED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { renewal_process_id: process.id });
            }
            else {
                await client.query(`UPDATE renewal_processes SET stage='CLOSED', admin_decision='NOT_RENEWED' WHERE id=$1`, [process.id]);
                await this.bus.publish(domain_events_1.DomainEvent.RENEWAL_REJECTED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { renewal_process_id: process.id });
                await this.bus.publish(domain_events_1.DomainEvent.NON_RENEWAL_DECLARED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { effective_date: contract.end_date });
            }
            return process;
        });
    }
    // ---------------------------------------------------------------------
    // Check-in / Check-out
    // ---------------------------------------------------------------------
    async checkIn(contractId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [contractId]);
            const contract = contractRows[0];
            const { rows } = await client.query(`INSERT INTO check_ins (contract_id, room_id, inventory, notes) VALUES ($1,$2,$3,$4) RETURNING *`, [contractId, contract.room_id, dto.inventory ?? null, dto.notes ?? null]);
            await this.bus.publish(domain_events_1.DomainEvent.CHECK_IN_COMPLETED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id }, { check_in_id: rows[0].id });
            return rows[0];
        });
    }
    /**
     * On checkout: records the inspection, publishes CheckOutCompleted
     * (consumed by coliving-crm-vacancy to open the vacancy). If damages
     * are found, also publishes PenaltyCreated and inserts a `penalties`
     * row for coliving-finance to bill.
     */
    async checkOut(contractId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [contractId]);
            const contract = contractRows[0];
            const { rows } = await client.query(`INSERT INTO check_outs (contract_id, room_id, inventory, damages_found, settlement, notes)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [contractId, contract.room_id, dto.inventory ?? null, dto.damages_found ?? false, dto.settlement ?? null, dto.notes ?? null]);
            const checkOut = rows[0];
            await client.query(`UPDATE contracts SET status='FINISHED' WHERE id=$1`, [contractId]);
            const context = { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id };
            await this.bus.publish(domain_events_1.DomainEvent.CHECK_OUT_COMPLETED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, context, { check_out_id: checkOut.id, damages_found: checkOut.damages_found });
            if (checkOut.damages_found) {
                const { rows: penaltyRows } = await client.query(`INSERT INTO penalties (company_id, contract_id, resident_id, type, amount, reason, responsible_user_id, status)
           VALUES ($1,$2,$3,'DAMAGE',0,'Damages found at checkout',$4,'PENDING') RETURNING *`, [this.tenant.companyId, contractId, contract.resident_id, this.tenant.userId]);
                await this.bus.publish(domain_events_1.DomainEvent.PENALTY_CREATED, this.tenant.companyId, { user_id: this.tenant.userId, role: this.tenant.role }, context, { penalty_id: penaltyRows[0].id, check_out_id: checkOut.id });
            }
            return checkOut;
        });
    }
};
exports.LeasingService = LeasingService;
exports.LeasingService = LeasingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], LeasingService);
//# sourceMappingURL=leasing.service.js.map