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
exports.ComplianceController = void 0;
const common_1 = require("@nestjs/common");
const compliance_service_1 = require("./compliance.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let ComplianceController = class ComplianceController {
    constructor(compliance) {
        this.compliance = compliance;
    }
    // ─── Penalties ─────────────────────────────────────────────────────────────
    createPenalty(dto) {
        return this.compliance.createPenalty(dto);
    }
    setPenaltyStatus(id, status) {
        return this.compliance.setPenaltyStatus(id, status);
    }
    // ─── Warnings ──────────────────────────────────────────────────────────────
    createWarning(dto) {
        return this.compliance.createWarning(dto.resident_id, dto.rule_id, dto.description);
    }
    listResidentWarnings(id) {
        return this.compliance.listWarnings(id);
    }
    listAllWarnings(residentId, limit, offset) {
        return this.compliance.listWarnings(residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    // ─── Strikes ───────────────────────────────────────────────────────────────
    createStrike(dto) {
        return this.compliance.createStrike(dto);
    }
    listAllStrikes(residentId, limit, offset) {
        return this.compliance.listStrikes(residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    listResidentStrikes(id) {
        return this.compliance.listStrikes(id);
    }
    strikeCount(id) {
        return this.compliance.strikeCountForResident(id);
    }
    // ─── Rules ─────────────────────────────────────────────────────────────────
    listRules() {
        return this.compliance.listRules();
    }
    createRule(dto) {
        return this.compliance.createRule(dto);
    }
};
exports.ComplianceController = ComplianceController;
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('penalties'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "createPenalty", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('penalties/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "setPenaltyStatus", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Post)('warnings'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "createWarning", null);
__decorate([
    (0, common_1.Get)('residents/:id/warnings'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "listResidentWarnings", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('warnings'),
    __param(0, (0, common_1.Query)('resident_id')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "listAllWarnings", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Post)('strikes'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "createStrike", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('strikes'),
    __param(0, (0, common_1.Query)('resident_id')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "listAllStrikes", null);
__decorate([
    (0, common_1.Get)('residents/:id/strikes'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "listResidentStrikes", null);
__decorate([
    (0, common_1.Get)('residents/:id/strike-count'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "strikeCount", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER', 'RESIDENT'),
    (0, common_1.Get)('rules'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "listRules", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Post)('rules'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "createRule", null);
exports.ComplianceController = ComplianceController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [compliance_service_1.ComplianceService])
], ComplianceController);
//# sourceMappingURL=compliance.controller.js.map