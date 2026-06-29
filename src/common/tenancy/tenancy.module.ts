import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TenantContext } from './tenant-context';
import { TenantMiddleware } from './tenant.middleware';

@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change-me',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN ?? '8h' },
    }),
  ],
  providers: [TenantContext, TenantMiddleware],
  exports: [TenantContext, TenantMiddleware, JwtModule],
})
export class TenancyModule {}
