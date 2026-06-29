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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const identity_service_1 = require("./identity.service");
const identity_dto_1 = require("./dto/identity.dto");
const roles_decorator_1 = require("../../common/auth/roles.decorator");
let IdentityController = class IdentityController {
    constructor(identity) {
        this.identity = identity;
    }
    login(dto, req) {
        return this.identity.login(dto, { ip: req.ip, userAgent: req.headers['user-agent'] });
    }
    logout(auth) {
        return this.identity.logout(auth?.slice('Bearer '.length));
    }
    createUser(dto) {
        return this.identity.createUser(dto);
    }
    listUsers(role) {
        return this.identity.listUsers(role);
    }
    /** ADMIN can view any user; RESIDENT/PROSPECT only their own (enforced in service). */
    getUser(id) {
        return this.identity.getUser(id);
    }
    setStatus(id, status) {
        return this.identity.setUserStatus(id, status);
    }
    listSessions(id) {
        return this.identity.listSessions(id);
    }
    grantModulePermission(dto) {
        return this.identity.grantModulePermission(dto);
    }
    revokeModulePermission(adminUserId, module) {
        return this.identity.revokeModulePermission(adminUserId, module);
    }
    listModulePermissions(adminUserId) {
        return this.identity.listModulePermissions(adminUserId);
    }
};
exports.IdentityController = IdentityController;
__decorate([
    (0, roles_decorator_1.Public)(),
    (0, throttler_1.Throttle)({ short: { limit: 5, ttl: 60_000 } }),
    (0, common_1.Post)('auth/login'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [identity_dto_1.LoginDto, Object]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "login", null);
__decorate([
    (0, common_1.Post)('auth/logout'),
    __param(0, (0, common_1.Headers)('authorization')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "logout", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('users'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [identity_dto_1.CreateUserDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "createUser", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('users'),
    __param(0, (0, common_1.Query)('role')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "listUsers", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN', 'RESIDENT', 'PROSPECT'),
    (0, common_1.Get)('users/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "getUser", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Patch)('users/:id/status'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "setStatus", null);
__decorate([
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('users/:id/sessions'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "listSessions", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Post)('admin-module-permissions'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [identity_dto_1.GrantModulePermissionDto]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "grantModulePermission", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Delete)('admin-module-permissions'),
    __param(0, (0, common_1.Body)('admin_user_id')),
    __param(1, (0, common_1.Body)('module')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "revokeModulePermission", null);
__decorate([
    (0, roles_decorator_1.Roles)('OWNER'),
    (0, common_1.Get)('admin-module-permissions'),
    __param(0, (0, common_1.Query)('admin_user_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], IdentityController.prototype, "listModulePermissions", null);
exports.IdentityController = IdentityController = __decorate([
    (0, common_1.Controller)('api/v1'),
    __metadata("design:paramtypes", [identity_service_1.IdentityService])
], IdentityController);
//# sourceMappingURL=identity.controller.js.map