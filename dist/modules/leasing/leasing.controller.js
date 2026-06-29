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
exports.LeasingController = void 0;
const common_1 = require("@nestjs/common");
const leasing_service_1 = require("./leasing.service");
const create_contract_dto_1 = require("./dto/create-contract.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let LeasingController = class LeasingController {
    constructor(leasing) {
        this.leasing = leasing;
    }
    create(dto) {
        return this.leasing.create(dto);
    }
    list(status, propertyId, residentId, limit, offset, roomId) {
        return this.leasing.list(status, propertyId, residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0, roomId);
    }
    expiring(days) {
        return this.leasing.getExpiringContracts(days ? parseInt(days) : 15);
    }
    findOne(id) {
        return this.leasing.findOne(id);
    }
    send(id) {
        return this.leasing.send(id);
    }
    sign(id, signer) {
        return this.leasing.sign(id, signer);
    }
    activate(id) {
        return this.leasing.activate(id);
    }
    renewalProcess(id) {
        return this.leasing.getRenewalProcess(id);
    }
    renew(id, response) {
        return this.leasing.respondToRenewal(id, response);
    }
    setRenewalDecision(id, decision) {
        return this.leasing.setAdminRenewalDecision(id, decision);
    }
    cancel(id, reason) {
        return this.leasing.cancelContract(id, reason);
    }
    update(id, dto) {
        return this.leasing.updateContract(id, dto);
    }
    checkIn(id, dto) {
        return this.leasing.checkIn(id, dto);
    }
    checkOut(id, dto) {
        return this.leasing.checkOut(id, dto);
    }
};
exports.LeasingController = LeasingController;
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_contract_dto_1.CreateContractDto]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('property_id')),
    __param(2, (0, common_1.Query)('resident_id')),
    __param(3, (0, common_1.Query)('limit')),
    __param(4, (0, common_1.Query)('offset')),
    __param(5, (0, common_1.Query)('room_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "list", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('expiring'),
    __param(0, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "expiring", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "findOne", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(':id/send'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "send", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT', 'PROSPECT'),
    (0, common_1.Post)(':id/sign'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('signer')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "sign", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(':id/activate'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "activate", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)(':id/renewal-process'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "renewalProcess", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT', 'PROSPECT'),
    (0, common_1.Post)(':id/renew'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('response')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "renew", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(':id/renewal-decision'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('decision')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "setRenewalDecision", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)(':id/cancel'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "cancel", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(':id/checkin'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "checkIn", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)(':id/checkout'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LeasingController.prototype, "checkOut", null);
exports.LeasingController = LeasingController = __decorate([
    (0, common_1.Controller)('api/v1/contracts'),
    __metadata("design:paramtypes", [leasing_service_1.LeasingService])
], LeasingController);
//# sourceMappingURL=leasing.controller.js.map