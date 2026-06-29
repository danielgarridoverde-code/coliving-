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
exports.InvestmentService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
let InvestmentService = class InvestmentService {
    constructor(db, tenant, bus) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    // ---------------------------------------------------------------------
    // Acquisitions
    // ---------------------------------------------------------------------
    async createAcquisition(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO property_acquisitions (company_id, property_id, acquisition_date, acquisition_price, closing_costs, initial_renovation_cost)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.acquisition_date, dto.acquisition_price, dto.closing_costs ?? 0, dto.initial_renovation_cost ?? 0]);
            const acquisition = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.PROPERTY_ACQUIRED, this.tenant.companyId, this.actor(), { property_id: dto.property_id }, { acquisition_id: acquisition.id, total_initial_investment: acquisition.total_initial_investment });
            return acquisition;
        });
    }
    listAcquisitions() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT pa.*, p.name AS property_name
           FROM property_acquisitions pa
           JOIN properties p ON p.id = pa.property_id
          ORDER BY pa.acquisition_date DESC`);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Capex
    // ---------------------------------------------------------------------
    async createCapex(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO capex_entries (company_id, property_id, room_id, description, amount, entry_date, category, depreciation_life_months, financed_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [
                this.tenant.companyId, dto.property_id, dto.room_id ?? null, dto.description, dto.amount,
                dto.entry_date, dto.category, dto.depreciation_life_months ?? 60, dto.financed_by ?? 'CASH',
            ]);
            const capex = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.CAPEX_RECORDED, this.tenant.companyId, this.actor(), { property_id: dto.property_id, room_id: dto.room_id }, { capex_id: capex.id, amount: capex.amount, entry_date: capex.entry_date, depreciation_life_months: capex.depreciation_life_months });
            return capex;
        });
    }
    listCapex(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [];
            let where = '';
            let limit = 'LIMIT 100';
            if (propertyId) {
                params.push(propertyId);
                where = 'WHERE ce.property_id=$1';
                limit = '';
            }
            const { rows } = await client.query(`SELECT ce.*, p.name AS property_name, r.name AS room_name
           FROM capex_entries ce
           JOIN properties p ON p.id = ce.property_id
           LEFT JOIN rooms r ON r.id = ce.room_id
           ${where}
          ORDER BY ce.entry_date DESC ${limit}`, params);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Financing
    // ---------------------------------------------------------------------
    async createFinancing(dto) {
        return this.db.withTenantClient(async (client) => {
            const monthlyRate = dto.interest_rate / 12;
            const monthlyPayment = monthlyRate === 0
                ? dto.principal_amount / dto.term_months
                : (dto.principal_amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -dto.term_months));
            const { rows } = await client.query(`INSERT INTO financing_arrangements (company_id, property_id, type, principal_amount, interest_rate, term_months, start_date, monthly_payment)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.type, dto.principal_amount, dto.interest_rate, dto.term_months, dto.start_date, monthlyPayment]);
            const financing = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.FINANCING_ORIGINATED, this.tenant.companyId, this.actor(), { property_id: dto.property_id }, { financing_id: financing.id, principal_amount: financing.principal_amount, interest_rate: financing.interest_rate, term_months: financing.term_months, start_date: financing.start_date, monthly_payment: financing.monthly_payment });
            return financing;
        });
    }
    listFinancing(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [];
            let where = '';
            let limit = 'LIMIT 100';
            if (propertyId) {
                params.push(propertyId);
                where = 'WHERE fa.property_id=$1';
                limit = '';
            }
            const { rows } = await client.query(`SELECT fa.*, p.name AS property_name
           FROM financing_arrangements fa
           JOIN properties p ON p.id = fa.property_id
           ${where}
          ORDER BY fa.start_date DESC ${limit}`, params);
            return rows;
        });
    }
    listDebtService(financingId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM debt_service WHERE financing_id=$1 ORDER BY due_date`, [financingId]);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Valuations
    // ---------------------------------------------------------------------
    async createValuation(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO property_valuations (company_id, property_id, valuation_date, value, source, notes)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.valuation_date, dto.value, dto.source, dto.notes ?? null]);
            const valuation = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.VALUATION_UPDATED, this.tenant.companyId, this.actor(), { property_id: dto.property_id }, { valuation_id: valuation.id, value: valuation.value, valuation_date: valuation.valuation_date, source: valuation.source });
            return valuation;
        });
    }
    listValuations(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM property_valuations WHERE property_id=$1 ORDER BY valuation_date DESC`, [propertyId]);
            return rows;
        });
    }
    // ---------------------------------------------------------------------
    // Sale scenarios (read/write, no events — pure what-if analysis)
    // ---------------------------------------------------------------------
    async createSaleScenario(dto) {
        return this.db.withTenantClient(async (client) => {
            const sellingCosts = dto.selling_costs ?? 0;
            const mortgagePayoff = dto.mortgage_payoff ?? 0;
            const capitalGainsTax = dto.capital_gains_tax_estimate ?? 0;
            const netProceeds = dto.hypothetical_sale_price - sellingCosts - mortgagePayoff - capitalGainsTax;
            const { rows: acqRows } = await client.query(`SELECT total_initial_investment FROM property_acquisitions WHERE property_id=$1`, [dto.property_id]);
            const investment = Number(acqRows[0]?.total_initial_investment ?? 0);
            const realizedGainLoss = netProceeds - investment;
            const { rows } = await client.query(`INSERT INTO sale_scenarios (company_id, property_id, scenario_date, hypothetical_sale_price, selling_costs, mortgage_payoff, capital_gains_tax_estimate, net_proceeds, realized_gain_loss)
         VALUES ($1,$2,COALESCE($3,CURRENT_DATE),$4,$5,$6,$7,$8,$9) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.scenario_date ?? null, dto.hypothetical_sale_price, sellingCosts, mortgagePayoff, capitalGainsTax, netProceeds, realizedGainLoss]);
            return rows[0];
        });
    }
    listSaleScenarios(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM sale_scenarios WHERE property_id=$1 ORDER BY scenario_date DESC`, [propertyId]);
            return rows;
        });
    }
};
exports.InvestmentService = InvestmentService;
exports.InvestmentService = InvestmentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus])
], InvestmentService);
//# sourceMappingURL=investment.service.js.map