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
exports.ComplianceService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
const event_bus_service_1 = require("../../common/events/event-bus.service");
const domain_events_1 = require("../../common/events/domain-events");
const notify_service_1 = require("../../common/notify/notify.service");
let ComplianceService = class ComplianceService {
    constructor(db, tenant, bus, notify) {
        this.db = db;
        this.tenant = tenant;
        this.bus = bus;
        this.notify = notify;
    }
    actor() {
        return { user_id: this.tenant.userId, role: this.tenant.role };
    }
    async assertPermission(client, module) {
        if (this.tenant.role === 'OWNER' || this.tenant.role === 'SYSTEM')
            return;
        const { rows } = await client.query(`SELECT id FROM admin_module_permissions WHERE company_id=$1 AND admin_user_id=$2 AND module=$3`, [this.tenant.companyId, this.tenant.userId, module]);
        if (!rows[0])
            throw new common_1.ForbiddenException(`No tienes permiso para: ${module}`);
    }
    // ─── Penalties ─────────────────────────────────────────────────────────────
    async createPenalty(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: fileRows } = await client.query(`SELECT id FROM files WHERE id=$1`, [dto.evidence_file_id]);
            if (!fileRows[0])
                throw new common_1.NotFoundException('evidence_file_id does not reference an existing file');
            const { rows } = await client.query(`INSERT INTO penalties (company_id, contract_id, resident_id, type, amount, reason, evidence_file_id, responsible_user_id, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING') RETURNING *`, [this.tenant.companyId, dto.contract_id, dto.resident_id, dto.type, dto.amount, dto.reason, dto.evidence_file_id, this.tenant.userId]);
            const penalty = rows[0];
            await this.bus.publish(domain_events_1.DomainEvent.PENALTY_CREATED, this.tenant.companyId, this.actor(), { contract_id: dto.contract_id, resident_id: dto.resident_id }, { penalty_id: penalty.id, type: penalty.type, amount: penalty.amount });
            return penalty;
        });
    }
    async setPenaltyStatus(id, status) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE penalties SET status=$2 WHERE id=$1 RETURNING *`, [id, status]);
            if (!rows[0])
                throw new common_1.NotFoundException('Penalty not found');
            const penalty = rows[0];
            if (status === 'CLOSED' || status === 'PAID') {
                await this.bus.publish(domain_events_1.DomainEvent.PENALTY_RESOLVED, this.tenant.companyId, this.actor(), { contract_id: penalty.contract_id, resident_id: penalty.resident_id }, { penalty_id: penalty.id, status });
            }
            return penalty;
        });
    }
    // ─── Warnings ──────────────────────────────────────────────────────────────
    async createWarning(residentId, ruleId, description) {
        return this.db.withTenantClient(async (client) => {
            await this.assertPermission(client, 'compliance:warnings');
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM warnings WHERE resident_id=$1 AND created_at > now() - interval '90 days'`, [residentId]);
            const level = Math.min(3, Number(countRows[0].n) + 1);
            const expiresAt = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
            const { rows } = await client.query(`INSERT INTO warnings (company_id, resident_id, rule_id, level, description, issued_by, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`, [this.tenant.companyId, residentId, ruleId ?? null, level, description, this.tenant.userId, expiresAt]);
            const warning = rows[0];
            await this.notify.notifyResidentViaClient(client, {
                companyId: this.tenant.companyId,
                residentId,
                title: '⚠ Aviso de cumplimiento',
                message: `Has recibido un aviso (nivel ${level}): ${description}. Este aviso expira en 20 días.`,
                type: 'WARNING',
            });
            await client.query(`UPDATE warnings SET notified_at=now() WHERE id=$1`, [warning.id]);
            await this.bus.publish(domain_events_1.DomainEvent.WARNING_ISSUED, this.tenant.companyId, this.actor(), { resident_id: residentId }, { warning_id: warning.id, level, description });
            return warning;
        });
    }
    listWarnings(residentId, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = [];
            const params = [];
            params.push(this.tenant.companyId);
            clauses.push(`w.company_id=$${params.length}`);
            if (residentId) {
                params.push(residentId);
                clauses.push(`w.resident_id=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT w.*,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                ru.type AS rule_type, ru.description AS rule_description,
                (w.expires_at > now()) AS is_active,
                COUNT(*) OVER() AS total_count
           FROM warnings w
           JOIN residents res ON res.id = w.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rules ru ON ru.id = w.rule_id
           ${where}
          ORDER BY w.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    // ─── Strikes ───────────────────────────────────────────────────────────────
    async createStrike(dto) {
        return this.db.withTenantClient(async (client) => {
            await this.assertPermission(client, 'compliance:strikes');
            const { rows: countRows } = await client.query(`SELECT COUNT(*) AS n FROM strikes WHERE company_id=$1 AND resident_id=$2`, [this.tenant.companyId, dto.resident_id]);
            const currentCount = Number(countRows[0].n);
            if (currentCount >= 3) {
                throw new common_1.BadRequestException('Este residente ya tiene 3 strikes. Máximo alcanzado.');
            }
            const { rows } = await client.query(`INSERT INTO strikes (company_id, resident_id, contract_id, reason, rule_id, issued_by)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, dto.resident_id, dto.contract_id ?? null, dto.reason, dto.rule_id ?? null, this.tenant.userId]);
            const strike = rows[0];
            const newCount = currentCount + 1;
            const title = `🚨 Strike ${newCount}/3 recibido`;
            let message = `Has recibido un strike por: ${dto.reason}.`;
            if (newCount >= 3) {
                message += ' Has alcanzado el límite de 3 strikes.';
                if (dto.contract_id) {
                    // Fetch contract details for eviction notice
                    const { rows: cRows } = await client.query(`SELECT c.*, p.name AS property_name, ro.name AS room_name,
                    u.first_name, u.last_name, u.email,
                    c.notice_period_days
               FROM contracts c
               JOIN properties p ON p.id = c.property_id
               JOIN rooms ro ON ro.id = c.room_id
               JOIN residents res ON res.id = c.resident_id
               JOIN users u ON u.id = res.user_id
              WHERE c.id = $1`, [dto.contract_id]);
                    const contract = cRows[0];
                    const noticeDays = contract?.notice_period_days ?? 30;
                    const evictionDate = new Date(Date.now() + noticeDays * 24 * 60 * 60 * 1000);
                    const evictionDateStr = evictionDate.toLocaleDateString('es-CR', { day: '2-digit', month: 'long', year: 'numeric' });
                    // Deposit refund approx 30 days after eviction
                    const refundDate = new Date(evictionDate.getTime() + 30 * 24 * 60 * 60 * 1000);
                    const refundDateStr = refundDate.toLocaleDateString('es-CR', { day: '2-digit', month: 'long', year: 'numeric' });
                    await client.query(`UPDATE contracts
                SET status='EVICTION_NOTICE',
                    eviction_date=$2,
                    eviction_notice_sent_at=now()
              WHERE id=$1`, [dto.contract_id, evictionDate]);
                    message = `Has recibido el tercer strike. Tu contrato ha sido terminado. Tienes ${noticeDays} días para desocupar la propiedad. Fecha límite de salida: ${evictionDateStr}. Tu depósito será procesado y el reembolso (si aplica) se enviará en un plazo de 30 días después de la salida, aproximadamente el ${refundDateStr}.`;
                    if (contract?.email) {
                        const emailBody = `Estimado/a ${contract.first_name} ${contract.last_name},\n\nPor medio de este correo le notificamos que, habiendo recibido 3 strikes en el sistema de convivencia de ${contract.property_name}, su contrato de arrendamiento ha sido TERMINADO.\n\nInformación importante:\n\n• Propiedad: ${contract.property_name} — ${contract.room_name}\n• Días de aviso previo: ${noticeDays} días\n• Fecha límite de desocupación: ${evictionDateStr}\n• Procesamiento del depósito: su depósito será revisado y el reembolso (menos deducciones por daños si aplica) será enviado aproximadamente el ${refundDateStr}.\n\nLe pedimos coordinar la entrega de llaves con la administración antes de la fecha límite.\n\nAtentamente,\nLa Administración`;
                        this.notify.send({ companyId: this.tenant.companyId, userId: '', title: 'Aviso de desalojo — contrato terminado', message: emailBody, email: contract.email });
                    }
                }
            }
            else {
                message += ` Te quedan ${3 - newCount} strike(s) antes de suspensión.`;
            }
            await this.notify.notifyResidentViaClient(client, {
                companyId: this.tenant.companyId,
                residentId: dto.resident_id,
                title,
                message,
                type: 'STRIKE',
            });
            await client.query(`UPDATE strikes SET notified_at=now() WHERE id=$1`, [strike.id]);
            return { ...strike, strike_count: newCount };
        });
    }
    listStrikes(residentId, limit = 50, offset = 0) {
        return this.db.withTenantReadClient(async (client) => {
            const clauses = ['s.company_id=$1'];
            const params = [this.tenant.companyId];
            if (residentId) {
                params.push(residentId);
                clauses.push(`s.resident_id=$${params.length}`);
            }
            const where = `WHERE ${clauses.join(' AND ')}`;
            params.push(Math.min(limit, 200));
            const limitIdx = params.length;
            params.push(Math.max(offset, 0));
            const offsetIdx = params.length;
            const { rows } = await client.query(`SELECT s.*,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                iu.first_name AS issued_by_first_name, iu.last_name AS issued_by_last_name,
                ru.type AS rule_type,
                COUNT(*) OVER() AS total_count
           FROM strikes s
           JOIN residents res ON res.id = s.resident_id
           JOIN users u ON u.id = res.user_id
           JOIN users iu ON iu.id = s.issued_by
           LEFT JOIN rules ru ON ru.id = s.rule_id
           ${where}
          ORDER BY s.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params);
            const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
            return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
        });
    }
    strikeCountForResident(residentId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT COUNT(*) AS count FROM strikes WHERE company_id=$1 AND resident_id=$2`, [this.tenant.companyId, residentId]);
            return { count: Number(rows[0].count) };
        });
    }
    // ─── Rules ─────────────────────────────────────────────────────────────────
    listRules() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM rules ORDER BY type`);
            return rows;
        });
    }
    async createRule(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO rules (company_id, type, description) VALUES ($1,$2,$3) RETURNING *`, [this.tenant.companyId, dto.type, dto.description]);
            return rows[0];
        });
    }
};
exports.ComplianceService = ComplianceService;
exports.ComplianceService = ComplianceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext,
        event_bus_service_1.DomainEventBus,
        notify_service_1.NotifyService])
], ComplianceService);
//# sourceMappingURL=compliance.service.js.map