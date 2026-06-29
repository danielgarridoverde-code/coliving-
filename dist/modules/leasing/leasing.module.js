"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeasingModule = void 0;
const common_1 = require("@nestjs/common");
const leasing_service_1 = require("./leasing.service");
const leasing_controller_1 = require("./leasing.controller");
const renewal_window_opened_listener_1 = require("./listeners/renewal-window-opened.listener");
let LeasingModule = class LeasingModule {
};
exports.LeasingModule = LeasingModule;
exports.LeasingModule = LeasingModule = __decorate([
    (0, common_1.Module)({
        controllers: [leasing_controller_1.LeasingController],
        providers: [leasing_service_1.LeasingService, renewal_window_opened_listener_1.RenewalWindowOpenedListener],
        exports: [leasing_service_1.LeasingService],
    })
], LeasingModule);
//# sourceMappingURL=leasing.module.js.map