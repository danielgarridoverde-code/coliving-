"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Public = exports.PUBLIC_KEY = exports.Roles = exports.ROLES_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.ROLES_KEY = 'roles';
/** Restricts a controller/handler to the given TenantContext roles. SYSTEM always passes. */
const Roles = (...roles) => (0, common_1.SetMetadata)(exports.ROLES_KEY, roles);
exports.Roles = Roles;
exports.PUBLIC_KEY = 'isPublic';
/** Marks a route as not requiring an authenticated TenantContext (e.g. login). */
const Public = () => (0, common_1.SetMetadata)(exports.PUBLIC_KEY, true);
exports.Public = Public;
//# sourceMappingURL=roles.decorator.js.map