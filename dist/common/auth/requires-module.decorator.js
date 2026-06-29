"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequiresModule = exports.REQUIRES_MODULE_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.REQUIRES_MODULE_KEY = 'requiresModule';
/**
 * Narrows an ADMIN-accessible route to admins holding a matching
 * admin_module_permissions grant. OWNER/SYSTEM always pass; non-ADMIN
 * roles are unaffected (see AdminModulePermissionGuard).
 */
const RequiresModule = (module) => (0, common_1.SetMetadata)(exports.REQUIRES_MODULE_KEY, module);
exports.RequiresModule = RequiresModule;
//# sourceMappingURL=requires-module.decorator.js.map