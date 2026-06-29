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
exports.FinanceOpsController = void 0;
const common_1 = require("@nestjs/common");
const finance_ops_service_1 = require("./finance-ops.service");
const record_payment_dto_1 = require("./dto/record-payment.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let FinanceOpsController = class FinanceOpsController {
    constructor(finance) {
        this.finance = finance;
    }
    listObligations(contractId, status) {
        return this.finance.listObligations(contractId, status);
    }
    listPayments(contractId) {
        return this.finance.listPayments(contractId);
    }
    recordPayment(dto) {
        return this.finance.recordPayment(dto);
    }
    createExpense(dto) {
        return this.finance.createExpense(dto);
    }
    listExpenses(propertyId) {
        return this.finance.listExpenses(propertyId);
    }
    listDeposits(status) {
        return this.finance.listDeposits(status);
    }
    getDeposit(contractId) {
        return this.finance.getDeposit(contractId);
    }
    settleDeposit(contractId, returnedAmount) {
        return this.finance.settleDeposit(contractId, returnedAmount);
    }
    listPenalties(status) {
        return this.finance.listPenalties(status);
    }
};
exports.FinanceOpsController = FinanceOpsController;
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('payment-obligations'),
    __param(0, (0, common_1.Query)('contract_id')),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listObligations", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('payments'),
    __param(0, (0, common_1.Query)('contract_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listPayments", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('payments'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [record_payment_dto_1.RecordPaymentDto]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "recordPayment", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('expenses'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [record_payment_dto_1.CreateExpenseDto]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "createExpense", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('expenses'),
    __param(0, (0, common_1.Query)('property_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listExpenses", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('deposits'),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listDeposits", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('contracts/:contractId/deposit'),
    __param(0, (0, common_1.Param)('contractId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "getDeposit", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('contracts/:contractId/deposit/settle'),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Body)('returned_amount')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "settleDeposit", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('penalties'),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listPenalties", null);
exports.FinanceOpsController = FinanceOpsController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [finance_ops_service_1.FinanceOpsService])
], FinanceOpsController);
//# sourceMappingURL=finance-ops.controller.js.map