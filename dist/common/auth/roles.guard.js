"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RolesGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const roles_decorator_1 = require("./roles.decorator");
const tenant_context_1 = require("../tenancy/tenant-context");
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
let RolesGuard = class RolesGuard {
    constructor(tenant) {
        this.tenant = tenant;
    }
    canActivate(context) {
        const reflector = new core_1.Reflector();
        const isPublic = reflector.getAllAndOverride(roles_decorator_1.PUBLIC_KEY, [context.getHandler(), context.getClass()]);
        if (isPublic)
            return true;
        const required = reflector.getAllAndOverride(roles_decorator_1.ROLES_KEY, [context.getHandler(), context.getClass()]);
        if (!required || required.length === 0)
            return true;
        // OWNER (Daniel/Leonela) has unrestricted access to all platform
        // capabilities, same as SYSTEM — never narrowed by @Roles().
        if (this.tenant.role === 'SYSTEM' || this.tenant.role === 'OWNER')
            return true;
        if (!required.includes(this.tenant.role)) {
            throw new common_1.ForbiddenException(`Requires role: ${required.join(', ')}`);
        }
        return true;
    }
};
exports.RolesGuard = RolesGuard;
exports.RolesGuard = RolesGuard = __decorate([
    (0, common_1.Injectable)({ scope: common_1.Scope.REQUEST }),
    __metadata("design:paramtypes", [tenant_context_1.TenantContext])
], RolesGuard);
//# sourceMappingURL=roles.guard.js.map