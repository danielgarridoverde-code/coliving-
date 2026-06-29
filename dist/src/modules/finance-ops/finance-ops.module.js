"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FinanceOpsModule = void 0;
const common_1 = require("@nestjs/common");
const contract_activated_listener_1 = require("./listeners/contract-activated.listener");
const check_out_completed_listener_1 = require("./listeners/check-out-completed.listener");
const finance_ops_service_1 = require("./finance-ops.service");
const finance_ops_controller_1 = require("./finance-ops.controller");
let FinanceOpsModule = class FinanceOpsModule {
};
exports.FinanceOpsModule = FinanceOpsModule;
exports.FinanceOpsModule = FinanceOpsModule = __decorate([
    (0, common_1.Module)({
        controllers: [finance_ops_controller_1.FinanceOpsController],
        providers: [finance_ops_service_1.FinanceOpsService, contract_activated_listener_1.ContractActivatedListener, check_out_completed_listener_1.DepositSettlementListener],
        exports: [finance_ops_service_1.FinanceOpsService],
    })
], FinanceOpsModule);
//# sourceMappingURL=finance-ops.module.js.map