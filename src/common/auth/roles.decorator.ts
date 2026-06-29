import { SetMetadata } from '@nestjs/common';
import { TenantContext } from '../tenancy/tenant-context';

export const ROLES_KEY = 'roles';

/** Restricts a controller/handler to the given TenantContext roles. SYSTEM always passes. */
export const Roles = (...roles: TenantContext['role'][]) => SetMetadata(ROLES_KEY, roles);

export const PUBLIC_KEY = 'isPublic';

/** Marks a route as not requiring an authenticated TenantContext (e.g. login). */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
