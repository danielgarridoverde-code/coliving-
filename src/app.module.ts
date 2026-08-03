import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from './common/database/database.module';
import { TenancyModule } from './common/tenancy/tenancy.module';
import { TenantMiddleware } from './common/tenancy/tenant.middleware';
import { EventsModule } from './common/events/events.module';
import { AuthModule } from './common/auth/auth.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';

import { AuditModule } from './modules/audit/audit.module';
import { IdentityModule } from './modules/identity/identity.module';
import { PropertyModule } from './modules/property/property.module';
import { CrmModule } from './modules/crm/crm.module';
import { LeasingModule } from './modules/leasing/leasing.module';
import { ResidencyModule } from './modules/residency/residency.module';
import { FinanceOpsModule } from './modules/finance-ops/finance-ops.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { SharedResourcesModule } from './modules/shared-resources/shared-resources.module';
import { OperationsModule } from './modules/operations/operations.module';
import { VisitsModule } from './modules/visits/visits.module';
import { VacancyModule } from './modules/vacancy/vacancy.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FilesModule } from './modules/files/files.module';
import { InvestmentModule } from './modules/investment/investment.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AutomationModule } from './modules/automation/automation.module';
import { IntelligenceModule } from './modules/intelligence/intelligence.module';
import { ConfigDomainModule } from './modules/config/config.module';
import { UnderwritingModule } from './modules/underwriting/underwriting.module';
import { AmenitiesModule } from './modules/amenities/amenities.module';
import { EvaluationsModule } from './modules/evaluations/evaluations.module';
import { AcquisitionsModule } from './modules/acquisitions/acquisitions.module';
import { NotifyModule } from './common/notify/notify.module';
import { EmailModule } from './common/email/email.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1_000,  limit: process.env.THROTTLE_LIMIT ? parseInt(process.env.THROTTLE_LIMIT) : 10 },
      { name: 'long',  ttl: 60_000, limit: process.env.THROTTLE_LIMIT ? parseInt(process.env.THROTTLE_LIMIT) * 100 : 100 },
    ]),
    DatabaseModule,
    NotifyModule,
    EmailModule,
    TenancyModule,
    EventsModule,
    AuthModule,
    SchedulerModule,
    AuditModule,
    IdentityModule,
    PropertyModule,
    CrmModule,
    LeasingModule,
    ResidencyModule,
    FinanceOpsModule,
    ComplianceModule,
    SharedResourcesModule,
    OperationsModule,
    VisitsModule,
    VacancyModule,
    NotificationsModule,
    FilesModule,
    InvestmentModule,
    AnalyticsModule,
    AutomationModule,
    IntelligenceModule,
    ConfigDomainModule,
    UnderwritingModule,
    AmenitiesModule,
    EvaluationsModule,
    AcquisitionsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .exclude(
        'api/v1/auth/login',
        { path: 'api/v1/auth/claim-info/:token', method: RequestMethod.GET },
        { path: 'api/v1/auth/claim-account', method: RequestMethod.POST },
        { path: 'api/v1/auth/request-pin-reset', method: RequestMethod.POST },
        { path: 'api/v1/auth/reset-pin', method: RequestMethod.POST },
        { path: 'api/v1/apply', method: RequestMethod.POST },
        { path: 'api/v1/company/default', method: RequestMethod.GET },
        { path: 'api/v1/visit-slots/public', method: RequestMethod.GET },
        { path: 'api/v1/visit-slots/:slotId/confirm', method: RequestMethod.POST },
        { path: 'api/v1/visit-bookings/cancel', method: RequestMethod.GET },
        { path: 'api/v1/visit-bookings/confirm', method: RequestMethod.GET },
        { path: 'api/v1/visit-bookings/reschedule', method: RequestMethod.GET },
        { path: 'api/v1/onboarding/offer', method: RequestMethod.GET },
        { path: 'api/v1/onboarding/submit', method: RequestMethod.POST },
        { path: 'api/v1/onboarding/request-otp', method: RequestMethod.POST },
        { path: 'api/v1/onboarding/sign', method: RequestMethod.POST },
      )
      .forRoutes('api/v1');
  }
}
