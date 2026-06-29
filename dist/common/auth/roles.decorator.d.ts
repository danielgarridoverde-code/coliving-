import { TenantContext } from '../tenancy/tenant-context';
export declare const ROLES_KEY = "roles";
/** Restricts a controller/handler to the given TenantContext roles. SYSTEM always passes. */
export declare const Roles: (...roles: TenantContext["role"][]) => import("@nestjs/common").CustomDecorator<string>;
export declare const PUBLIC_KEY = "isPublic";
/** Marks a route as not requiring an authenticated TenantContext (e.g. login). */
export declare const Public: () => import("@nestjs/common").CustomDecorator<string>;
