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
exports.AnalyticsController = void 0;
const common_1 = require("@nestjs/common");
const analytics_service_1 = require("./analytics.service");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let AnalyticsController = class AnalyticsController {
    constructor(analytics) {
        this.analytics = analytics;
    }
    propertyReport(id, from, to) {
        return this.analytics.getPropertyReport(id, from, to);
    }
    roomReport(id, from, to) {
        return this.analytics.getRoomReport(id, from, to);
    }
    portfolioSnapshots(from, to) {
        return this.analytics.getPortfolioSnapshots(from, to);
    }
    latestPortfolioSnapshot() {
        return this.analytics.getLatestPortfolioSnapshot();
    }
    financialOverview(year) {
        return this.analytics.getFinancialOverview(year);
    }
    roomsBreakdown(propertyId, year) {
        return this.analytics.getPropertyRoomsBreakdown(propertyId, year);
    }
};
exports.AnalyticsController = AnalyticsController;
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('reports/properties/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "propertyReport", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('reports/rooms/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "roomReport", null);
__decorate([
    (0, common_1.Get)('portfolio/snapshots'),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "portfolioSnapshots", null);
__decorate([
    (0, common_1.Get)('portfolio/latest'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "latestPortfolioSnapshot", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('reports/overview'),
    __param(0, (0, common_1.Query)('year', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "financialOverview", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'OWNER'),
    (0, common_1.Get)('reports/rooms-breakdown'),
    __param(0, (0, common_1.Query)('property_id')),
    __param(1, (0, common_1.Query)('year', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "roomsBreakdown", null);
exports.AnalyticsController = AnalyticsController = __decorate([
    (0, common_1.Controller)('api/v1'),
    (0, roles_decorator_1.Roles)('OWNER'),
    __metadata("design:paramtypes", [analytics_service_1.AnalyticsService])
], AnalyticsController);
//# sourceMappingURL=analytics.controller.js.map