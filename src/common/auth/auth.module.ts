import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { AdminModulePermissionGuard } from './admin-module-permission.guard';
import { PinRateLimiter } from './pin-rate-limiter.service';

@Module({
  providers: [
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: AdminModulePermissionGuard },
    PinRateLimiter,
  ],
  exports: [PinRateLimiter],
})
export class AuthModule {}
