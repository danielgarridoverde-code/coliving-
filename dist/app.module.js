"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const throttler_1 = require("@nestjs/throttler");
const core_1 = require("@nestjs/core");
const database_module_1 = require("./common/database/database.module");
const tenancy_module_1 = require("./common/tenancy/tenancy.module");
const tenant_middleware_1 = require("./common/tenancy/tenant.middleware");
const events_module_1 = require("./common/events/events.module");
const auth_module_1 = require("./common/auth/auth.module");
const scheduler_module_1 = require("./modules/scheduler/scheduler.module");
const audit_module_1 = require("./modules/audit/audit.module");
const identity_module_1 = require("./modules/identity/identity.module");
const property_module_1 = require("./modules/property/property.module");
const crm_module_1 = require("./modules/crm/crm.module");
const leasing_module_1 = require("./modules/leasing/leasing.module");
const residency_module_1 = require("./modules/residency/residency.module");
const finance_ops_module_1 = require("./modules/finance-ops/finance-ops.module");
const compliance_module_1 = require("./modules/compliance/compliance.module");
const shared_resources_module_1 = require("./modules/shared-resources/shared-resources.module");
const operations_module_1 = require("./modules/operations/operations.module");
const visits_module_1 = require("./modules/visits/visits.module");
const vacancy_module_1 = require("./modules/vacancy/vacancy.module");
const notifications_module_1 = require("./modules/notifications/notifications.module");
const files_module_1 = require("./modules/files/files.module");
const investment_module_1 = require("./modules/investment/investment.module");
const analytics_module_1 = require("./modules/analytics/analytics.module");
const automation_module_1 = require("./modules/automation/automation.module");
const intelligence_module_1 = require("./modules/intelligence/intelligence.module");
const config_module_1 = require("./modules/config/config.module");
const underwriting_module_1 = require("./modules/underwriting/underwriting.module");
const amenities_module_1 = require("./modules/amenities/amenities.module");
const evaluations_module_1 = require("./modules/evaluations/evaluations.module");
const acquisitions_module_1 = require("./modules/acquisitions/acquisitions.module");
const notify_module_1 = require("./common/notify/notify.module");
let AppModule = class AppModule {
    configure(consumer) {
        consumer
            .apply(tenant_middleware_1.TenantMiddleware)
            .exclude('api/v1/auth/login', { path: 'api/v1/apply', method: common_1.RequestMethod.POST })
            .forRoutes('api/v1');
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            throttler_1.ThrottlerModule.forRoot([
                { name: 'short', ttl: 1_000, limit: process.env.THROTTLE_LIMIT ? parseInt(process.env.THROTTLE_LIMIT) : 10 },
                { name: 'long', ttl: 60_000, limit: process.env.THROTTLE_LIMIT ? parseInt(process.env.THROTTLE_LIMIT) * 100 : 100 },
            ]),
            database_module_1.DatabaseModule,
            notify_module_1.NotifyModule,
            tenancy_module_1.TenancyModule,
            events_module_1.EventsModule,
            auth_module_1.AuthModule,
            scheduler_module_1.SchedulerModule,
            audit_module_1.AuditModule,
            identity_module_1.IdentityModule,
            property_module_1.PropertyModule,
            crm_module_1.CrmModule,
            leasing_module_1.LeasingModule,
            residency_module_1.ResidencyModule,
            finance_ops_module_1.FinanceOpsModule,
            compliance_module_1.ComplianceModule,
            shared_resources_module_1.SharedResourcesModule,
            operations_module_1.OperationsModule,
            visits_module_1.VisitsModule,
            vacancy_module_1.VacancyModule,
            notifications_module_1.NotificationsModule,
            files_module_1.FilesModule,
            investment_module_1.InvestmentModule,
            analytics_module_1.AnalyticsModule,
            automation_module_1.AutomationModule,
            intelligence_module_1.IntelligenceModule,
            config_module_1.ConfigDomainModule,
            underwriting_module_1.UnderwritingModule,
            amenities_module_1.AmenitiesModule,
            evaluations_module_1.EvaluationsModule,
            acquisitions_module_1.AcquisitionsModule,
        ],
        providers: [
            { provide: core_1.APP_GUARD, useClass: throttler_1.ThrottlerGuard },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map