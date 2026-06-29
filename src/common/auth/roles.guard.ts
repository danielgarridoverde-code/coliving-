import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Scope } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, PUBLIC_KEY } from './roles.decorator';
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
@Injectable({ scope: Scope.REQUEST })
export class RolesGuard implements CanActivate {
  constructor(private readonly tenant: TenantContext) {}

  canActivate(context: ExecutionContext): boolean {
    const reflector = new Reflector();
    const isPublic = reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const required = reflector.getAllAndOverride<TenantContext['role'][]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!required || required.length === 0) return true;

    // OWNER (Daniel/Leonela) has unrestricted access to all platform
    // capabilities, same as SYSTEM — never narrowed by @Roles().
    if (this.tenant.role === 'SYSTEM' || this.tenant.role === 'OWNER') return true;
    if (!required.includes(this.tenant.role)) {
      throw new ForbiddenException(`Requires role: ${required.join(', ')}`);
    }
    return true;
  }
}
