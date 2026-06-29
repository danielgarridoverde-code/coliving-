import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Scope } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRES_MODULE_KEY } from './requires-module.decorator';
import { TenantContext } from '../tenancy/tenant-context';
import { DatabaseService } from '../database/database.service';

/**
 * Enforces @RequiresModule() metadata against admin_module_permissions.
 * Routes with no @RequiresModule() are unaffected. OWNER/SYSTEM bypass,
 * same as RolesGuard — module grants only ever narrow ADMIN, never OWNER.
 * Non-ADMIN roles (RESIDENT/PROSPECT) are unaffected; RolesGuard is the
 * authority for those.
 *
 * Reflector is instantiated directly rather than injected: this guard is
 * request-scoped (it depends on TenantContext/DatabaseService), and in that
 * DI subtree neither constructor injection nor ModuleRef#get resolves the
 * global Reflector provider. Reflector has no constructor deps and only
 * reads reflect-metadata attached by @SetMetadata at class-definition time,
 * so a fresh instance behaves identically to Nest's managed singleton.
 */
@Injectable({ scope: Scope.REQUEST })
export class AdminModulePermissionGuard implements CanActivate {
  constructor(
    private readonly tenant: TenantContext,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const reflector = new Reflector();
    const requiredModule = reflector.getAllAndOverride<string>(REQUIRES_MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredModule) return true;
    if (this.tenant.role === 'SYSTEM' || this.tenant.role === 'OWNER') return true;
    if (this.tenant.role !== 'ADMIN') return true;

    const granted = await this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT 1 FROM admin_module_permissions WHERE admin_user_id=$1 AND module=$2`,
        [this.tenant.userId, requiredModule],
      );
      return rows.length > 0;
    });

    if (!granted) {
      throw new ForbiddenException(`Requires module permission: ${requiredModule}`);
    }
    return true;
  }
}
