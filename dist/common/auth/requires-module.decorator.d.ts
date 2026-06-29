export declare const REQUIRES_MODULE_KEY = "requiresModule";
/**
 * Narrows an ADMIN-accessible route to admins holding a matching
 * admin_module_permissions grant. OWNER/SYSTEM always pass; non-ADMIN
 * roles are unaffected (see AdminModulePermissionGuard).
 */
export declare const RequiresModule: (module: string) => import("@nestjs/common").CustomDecorator<string>;
