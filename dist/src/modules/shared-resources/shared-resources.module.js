"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SharedResourcesModule = void 0;
const common_1 = require("@nestjs/common");
const shared_resources_service_1 = require("./shared-resources.service");
const shared_resources_controller_1 = require("./shared-resources.controller");
const premium_reassignment_listener_1 = require("./listeners/premium-reassignment.listener");
let SharedResourcesModule = class SharedResourcesModule {
};
exports.SharedResourcesModule = SharedResourcesModule;
exports.SharedResourcesModule = SharedResourcesModule = __decorate([
    (0, common_1.Module)({
        controllers: [shared_resources_controller_1.SharedResourcesController],
        providers: [shared_resources_service_1.SharedResourcesService, premium_reassignment_listener_1.PremiumReassignmentListener],
        exports: [shared_resources_service_1.SharedResourcesService],
    })
], SharedResourcesModule);
//# sourceMappingURL=shared-resources.module.js.map