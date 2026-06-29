"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResidencyModule = void 0;
const common_1 = require("@nestjs/common");
const residency_service_1 = require("./residency.service");
const residency_controller_1 = require("./residency.controller");
const residency_listeners_1 = require("./listeners/residency.listeners");
const files_module_1 = require("../files/files.module");
const audit_module_1 = require("../audit/audit.module");
let ResidencyModule = class ResidencyModule {
};
exports.ResidencyModule = ResidencyModule;
exports.ResidencyModule = ResidencyModule = __decorate([
    (0, common_1.Module)({
        imports: [files_module_1.FilesModule, audit_module_1.AuditModule],
        controllers: [residency_controller_1.ResidencyController],
        providers: [residency_service_1.ResidencyService, residency_listeners_1.ResidencyListeners],
        exports: [residency_service_1.ResidencyService],
    })
], ResidencyModule);
//# sourceMappingURL=residency.module.js.map