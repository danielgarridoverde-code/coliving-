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
exports.EvaluationsController = void 0;
const common_1 = require("@nestjs/common");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
const evaluations_service_1 = require("./evaluations.service");
const evaluations_dto_1 = require("./dto/evaluations.dto");
let EvaluationsController = class EvaluationsController {
    constructor(svc) {
        this.svc = svc;
    }
    getCatalog() { return this.svc.getCatalog(); }
    updateCatalogItem(id, dto) {
        return this.svc.updateCatalogItem(id, dto);
    }
    list() { return this.svc.listEvaluations(); }
    get(id) { return this.svc.getEvaluation(id); }
    create(dto) { return this.svc.createEvaluation(dto); }
    update(id, dto) {
        return this.svc.updateEvaluation(id, dto);
    }
    saveLineItems(id, dto) {
        return this.svc.saveLineItems(id, dto);
    }
    remove(id) { return this.svc.deleteEvaluation(id); }
};
exports.EvaluationsController = EvaluationsController;
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)('catalog'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "getCatalog", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Patch)('catalog/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, evaluations_dto_1.UpdateCatalogItemDto]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "updateCatalogItem", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "list", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "get", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [evaluations_dto_1.CreateEvaluationDto]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, evaluations_dto_1.UpdateEvaluationDto]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER', 'ADMIN'),
    (0, common_1.Post)(':id/line-items'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, evaluations_dto_1.SaveLineItemsDto]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "saveLineItems", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "remove", null);
exports.EvaluationsController = EvaluationsController = __decorate([
    (0, common_1.Controller)('api/v1/evaluations'),
    __metadata("design:paramtypes", [evaluations_service_1.EvaluationsService])
], EvaluationsController);
//# sourceMappingURL=evaluations.controller.js.map