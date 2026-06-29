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
exports.UnderwritingController = void 0;
const common_1 = require("@nestjs/common");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const underwriting_service_1 = require("./underwriting.service");
const underwriting_dto_1 = require("./underwriting.dto");
let UnderwritingController = class UnderwritingController {
    constructor(underwriting) {
        this.underwriting = underwriting;
    }
    getAssumptions() {
        return this.underwriting.getAssumptions();
    }
    updateAssumptions(dto) {
        return this.underwriting.updateAssumptions(dto);
    }
    getCapacity() {
        return this.underwriting.getCapacity();
    }
};
exports.UnderwritingController = UnderwritingController;
__decorate([
    (0, common_1.Get)('assumptions'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UnderwritingController.prototype, "getAssumptions", null);
__decorate([
    (0, common_1.Patch)('assumptions'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [underwriting_dto_1.UpdateUnderwritingAssumptionsDto]),
    __metadata("design:returntype", void 0)
], UnderwritingController.prototype, "updateAssumptions", null);
__decorate([
    (0, common_1.Get)('capacity'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UnderwritingController.prototype, "getCapacity", null);
exports.UnderwritingController = UnderwritingController = __decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Controller)('api/v1/underwriting'),
    __metadata("design:paramtypes", [underwriting_service_1.UnderwritingService])
], UnderwritingController);
//# sourceMappingURL=underwriting.controller.js.map