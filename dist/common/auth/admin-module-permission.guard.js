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
exports.AdminModulePermissionGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const requires_module_decorator_1 = require("./requires-module.decorator");
const tenant_context_1 = require("../tenancy/tenant-context");
const database_service_1 = require("../database/database.service");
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
let AdminModulePermissionGuard = class AdminModulePermissionGuard {
    constructor(tenant, db) {
        this.tenant = tenant;
        this.db = db;
    }
    async canActivate(context) {
        const reflector = new core_1.Reflector();
        const requiredModule = reflector.getAllAndOverride(requires_module_decorator_1.REQUIRES_MODULE_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!requiredModule)
            return true;
        if (this.tenant.role === 'SYSTEM' || this.tenant.role === 'OWNER')
            return true;
        if (this.tenant.role !== 'ADMIN')
            return true;
        const granted = await this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT 1 FROM admin_module_permissions WHERE admin_user_id=$1 AND module=$2`, [this.tenant.userId, requiredModule]);
            return rows.length > 0;
        });
        if (!granted) {
            throw new common_1.ForbiddenException(`Requires module permission: ${requiredModule}`);
        }
        return true;
    }
};
exports.AdminModulePermissionGuard = AdminModulePermissionGuard;
exports.AdminModulePermissionGuard = AdminModulePermissionGuard = __decorate([
    (0, common_1.Injectable)({ scope: common_1.Scope.REQUEST }),
    __metadata("design:paramtypes", [tenant_context_1.TenantContext,
        database_service_1.DatabaseService])
], AdminModulePermissionGuard);
//# sourceMappingURL=admin-module-permission.guard.js.map