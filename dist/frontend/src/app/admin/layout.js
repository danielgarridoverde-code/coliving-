"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AdminLayout;
const route_guard_1 = require("@/components/auth/route-guard");
const admin_shell_1 = require("@/components/layout/admin-shell");
function AdminLayout({ children }) {
    return (<route_guard_1.RouteGuard allow={['ADMIN']}>
      <admin_shell_1.AdminShell>{children}</admin_shell_1.AdminShell>
    </route_guard_1.RouteGuard>);
}
//# sourceMappingURL=layout.js.map