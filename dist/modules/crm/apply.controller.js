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
exports.ApplyController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const system_database_service_1 = require("../../common/database/system-database.service");
const apply_prospect_dto_1 = require("./dto/apply-prospect.dto");
let ApplyController = class ApplyController {
    constructor(sys) {
        this.sys = sys;
    }
    apply(dto) {
        return this.sys.withSystemClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO prospects
           (company_id, first_name, last_name, email, phone, dob, address,
            employer, job_title, tenure_months, monthly_income,
            desired_move_in, stay_duration_months, move_reason,
            vehicle, plate, pets, smoker, source, score, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,0,'NEW')
         RETURNING id, status, created_at`, [
                dto.company_id, dto.first_name, dto.last_name,
                dto.email ?? null, dto.phone ?? null, dto.dob ?? null,
                dto.address ?? null, dto.employer ?? null, dto.job_title ?? null,
                dto.tenure_months ?? null, dto.monthly_income ?? null,
                dto.desired_move_in ?? null, dto.stay_duration_months ?? null,
                dto.move_reason ?? null, dto.vehicle ?? null, dto.plate ?? null,
                dto.pets ?? false, dto.smoker ?? false, dto.source ?? 'ONLINE_FORM',
            ]);
            return rows[0];
        });
    }
};
exports.ApplyController = ApplyController;
__decorate([
    (0, roles_decorator_1.Public)(),
    (0, throttler_1.Throttle)({ short: { limit: 3, ttl: 60_000 } }),
    (0, common_1.Post)('apply'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [apply_prospect_dto_1.ApplyProspectDto]),
    __metadata("design:returntype", void 0)
], ApplyController.prototype, "apply", null);
exports.ApplyController = ApplyController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [system_database_service_1.SystemDatabaseService])
], ApplyController);
//# sourceMappingURL=apply.controller.js.map