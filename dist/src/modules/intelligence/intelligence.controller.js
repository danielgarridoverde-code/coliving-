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
exports.IntelligenceController = void 0;
const common_1 = require("@nestjs/common");
const intelligence_service_1 = require("./intelligence.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let IntelligenceController = class IntelligenceController {
    constructor(intelligence) {
        this.intelligence = intelligence;
    }
    listInsights(status) {
        return this.intelligence.listInsights(status);
    }
    setInsightStatus(id, status) {
        return this.intelligence.setInsightStatus(id, status);
    }
    listRecommendations(status) {
        return this.intelligence.listRecommendations(status);
    }
    applyRecommendation(id) {
        return this.intelligence.applyRecommendation(id);
    }
    listForecasts(scopeId, metric) {
        return this.intelligence.listForecasts(scopeId, metric);
    }
};
exports.IntelligenceController = IntelligenceController;
__decorate([
    (0, common_1.Get)('insights'),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "listInsights", null);
__decorate([
    (0, common_1.Patch)('insights/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "setInsightStatus", null);
__decorate([
    (0, common_1.Get)('recommendations'),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "listRecommendations", null);
__decorate([
    (0, common_1.Post)('recommendations/:id/apply'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "applyRecommendation", null);
__decorate([
    (0, common_1.Get)('forecasts'),
    __param(0, (0, common_1.Query)('scope_id')),
    __param(1, (0, common_1.Query)('metric')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "listForecasts", null);
exports.IntelligenceController = IntelligenceController = __decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [intelligence_service_1.IntelligenceService])
], IntelligenceController);
//# sourceMappingURL=intelligence.controller.js.map