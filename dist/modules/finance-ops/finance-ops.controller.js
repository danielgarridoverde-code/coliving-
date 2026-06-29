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
    createObligation(dto) {
        return this.finance.createObligation(dto);
    }
    generateMonthly(dto) {
        return this.finance.generateMonthlyObligations(dto.due_date, dto.description);
    }
    listObligations(contractId, status, limit, offset) {
        return this.finance.listObligations(contractId, status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    listPayments(contractId, limit, offset) {
        return this.finance.listPayments(contractId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    recordPayment(dto) {
        return this.finance.recordPayment(dto);
    }
    confirmPayment(id) {
        return this.finance.confirmPayment(id);
    }
    createExpense(dto) {
        return this.finance.createExpense(dto);
    }
    listExpenses(propertyId, limit, offset) {
        return this.finance.listExpenses(propertyId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    updatePayment(id, dto) {
        return this.finance.updatePayment(id, dto);
    }
    deletePayment(id) {
        return this.finance.deletePayment(id);
    }
    updateExpense(id, dto) {
        return this.finance.updateExpense(id, dto);
    }
    deleteExpense(id) {
        return this.finance.deleteExpense(id);
    }
    listDeposits(status, limit, offset) {
        return this.finance.listDeposits(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
    getDeposit(contractId) {
        return this.finance.getDeposit(contractId);
    }
    settleDeposit(contractId, returnedAmount) {
        return this.finance.settleDeposit(contractId, returnedAmount);
    }
    // ─── Deposit deductions & settlement ──────────────────────────────────────
    getDepositStatement(id) {
        return this.finance.getDepositStatement(id);
    }
    listDeductions(id) {
        return this.finance.listDepositDeductions(id);
    }
    addDeduction(id, dto) {
        return this.finance.addDepositDeduction(id, dto);
    }
    removeDeduction(depositId, deductionId) {
        return this.finance.removeDepositDeduction(depositId, deductionId);
    }
    sendStatement(id) {
        return this.finance.sendDepositStatement(id);
    }
    getMyDeposit() {
        return this.finance.getMyDeposit();
    }
    acknowledgeDeposit(id, dto) {
        return this.finance.acknowledgeDeposit(id, dto);
    }
    listPenalties(status, limit, offset) {
        return this.finance.listPenalties(status, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
    }
};
exports.FinanceOpsController = FinanceOpsController;
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('payment-obligations'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "createObligation", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('payment-obligations/generate-monthly'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "generateMonthly", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('payment-obligations'),
    __param(0, (0, common_1.Query)('contract_id')),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listObligations", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('payments'),
    __param(0, (0, common_1.Query)('contract_id')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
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
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Patch)('payments/:id/confirm'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "confirmPayment", null);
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
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listExpenses", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('payments/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "updatePayment", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Delete)('payments/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "deletePayment", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('expenses/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "updateExpense", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Delete)('expenses/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "deleteExpense", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('deposits'),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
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
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('deposits/:id/statement'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "getDepositStatement", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('deposits/:id/deductions'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listDeductions", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Post)('deposits/:id/deductions'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "addDeduction", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Patch)('deposits/:depositId/deductions/:deductionId/remove'),
    __param(0, (0, common_1.Param)('depositId')),
    __param(1, (0, common_1.Param)('deductionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "removeDeduction", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Post)('deposits/:id/send-statement'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "sendStatement", null);
__decorate([
    (0, roles_decorator_1.Roles)('RESIDENT'),
    (0, common_1.Get)('deposits/me'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "getMyDeposit", null);
__decorate([
    (0, common_1.Post)('deposits/:id/acknowledge'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "acknowledgeDeposit", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('penalties'),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], FinanceOpsController.prototype, "listPenalties", null);
exports.FinanceOpsController = FinanceOpsController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [finance_ops_service_1.FinanceOpsService])
], FinanceOpsController);
//# sourceMappingURL=finance-ops.controller.js.map