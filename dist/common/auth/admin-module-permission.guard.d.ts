import { CanActivate, ExecutionContext } from '@nestjs/common';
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
export declare class AdminModulePermissionGuard implements CanActivate {
    private readonly tenant;
    private readonly db;
    constructor(tenant: TenantContext, db: DatabaseService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
