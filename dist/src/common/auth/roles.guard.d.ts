import { CanActivate, ExecutionContext } from '@nestjs/common';
import { TenantContext } from '../tenancy/tenant-context';
/**
 * Enforces @Roles() metadata against the request-scoped TenantContext
 * populated by TenantMiddleware. Routes with no @Roles() are allowed for
 * any authenticated user; @Public() routes (e.g. login) skip the check
 * entirely (TenantMiddleware also excludes them, so tenant is unset).
 *
 * Reflector is instantiated directly rather than injected: this guard is
 * request-scoped (it depends on TenantContext), and in that DI subtree
 * neither constructor injection nor ModuleRef#get resolves the global
 * Reflector provider. Reflector has no constructor deps and only reads
 * reflect-metadata attached by @SetMetadata at class-definition time, so a
 * fresh instance behaves identically to Nest's managed singleton.
 */
export declare class RolesGuard implements CanActivate {
    private readonly tenant;
    constructor(tenant: TenantContext);
    canActivate(context: ExecutionContext): boolean;
}
