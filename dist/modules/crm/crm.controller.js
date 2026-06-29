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
exports.CrmController = void 0;
const common_1 = require("@nestjs/common");
const crm_service_1 = require("./crm.service");
const create_prospect_dto_1 = require("./dto/create-prospect.dto");
const schedule_visit_dto_1 = require("./dto/schedule-visit.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let CrmController = class CrmController {
    constructor(crm) {
        this.crm = crm;
    }
    create(dto) {
        return this.crm.createProspect(dto);
    }
    list(status) {
        return this.crm.listProspects(status);
    }
    findOne(id) {
        return this.crm.findProspect(id);
    }
    setStatus(id, status, reason) {
        return this.crm.setProspectStatus(id, status, reason);
    }
    scheduleVisit(id, dto) {
        return this.crm.scheduleVisit(id, dto);
    }
    completeVisit(id, dto) {
        return this.crm.completeVisit(id, dto);
    }
    referrals(id) {
        return this.crm.listReferrals(id);
    }
    waitlist() {
        return this.crm.listWaitlist();
    }
};
exports.CrmController = CrmController;
__decorate([
    (0, common_1.Post)('prospects'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_prospect_dto_1.CreateProspectDto]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('prospects'),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('prospects/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)('prospects/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __param(2, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "setStatus", null);
__decorate([
    (0, common_1.Post)('prospects/:id/visits'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, schedule_visit_dto_1.ScheduleVisitDto]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "scheduleVisit", null);
__decorate([
    (0, common_1.Patch)('visits/:id/complete'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, schedule_visit_dto_1.CompleteVisitDto]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "completeVisit", null);
__decorate([
    (0, common_1.Get)('residents/:id/referrals'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "referrals", null);
__decorate([
    (0, common_1.Get)('waitlist'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CrmController.prototype, "waitlist", null);
exports.CrmController = CrmController = __decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [crm_service_1.CrmService])
], CrmController);
//# sourceMappingURL=crm.controller.js.map