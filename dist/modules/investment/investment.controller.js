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
exports.InvestmentController = void 0;
const common_1 = require("@nestjs/common");
const investment_service_1 = require("./investment.service");
const investment_dto_1 = require("./dto/investment.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let InvestmentController = class InvestmentController {
    constructor(investment) {
        this.investment = investment;
    }
    createAcquisition(dto) {
        return this.investment.createAcquisition(dto);
    }
    listAcquisitions() {
        return this.investment.listAcquisitions();
    }
    createCapex(dto) {
        return this.investment.createCapex(dto);
    }
    listCapex(propertyId) {
        return this.investment.listCapex(propertyId);
    }
    createFinancing(dto) {
        return this.investment.createFinancing(dto);
    }
    listFinancing(propertyId) {
        return this.investment.listFinancing(propertyId);
    }
    listDebtService(id) {
        return this.investment.listDebtService(id);
    }
    createValuation(dto) {
        return this.investment.createValuation(dto);
    }
    listValuations(id) {
        return this.investment.listValuations(id);
    }
    createSaleScenario(dto) {
        return this.investment.createSaleScenario(dto);
    }
    listSaleScenarios(id) {
        return this.investment.listSaleScenarios(id);
    }
};
exports.InvestmentController = InvestmentController;
__decorate([
    (0, common_1.Post)('property-acquisitions'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [investment_dto_1.CreateAcquisitionDto]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "createAcquisition", null);
__decorate([
    (0, common_1.Get)('property-acquisitions'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listAcquisitions", null);
__decorate([
    (0, common_1.Post)('capex'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [investment_dto_1.CreateCapexDto]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "createCapex", null);
__decorate([
    (0, common_1.Get)('capex'),
    __param(0, (0, common_1.Query)('property_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listCapex", null);
__decorate([
    (0, common_1.Post)('financing'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [investment_dto_1.CreateFinancingDto]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "createFinancing", null);
__decorate([
    (0, common_1.Get)('financing'),
    __param(0, (0, common_1.Query)('property_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listFinancing", null);
__decorate([
    (0, common_1.Get)('financing/:id/debt-service'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listDebtService", null);
__decorate([
    (0, common_1.Post)('valuations'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [investment_dto_1.CreateValuationDto]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "createValuation", null);
__decorate([
    (0, common_1.Get)('properties/:id/valuations'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listValuations", null);
__decorate([
    (0, common_1.Post)('sale-scenarios'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [investment_dto_1.CreateSaleScenarioDto]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "createSaleScenario", null);
__decorate([
    (0, common_1.Get)('properties/:id/sale-scenarios'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InvestmentController.prototype, "listSaleScenarios", null);
exports.InvestmentController = InvestmentController = __decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [investment_service_1.InvestmentService])
], InvestmentController);
//# sourceMappingURL=investment.controller.js.map