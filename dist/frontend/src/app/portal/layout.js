"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = PortalLayout;
const route_guard_1 = require("@/components/auth/route-guard");
const portal_shell_1 = require("@/components/layout/portal-shell");
function PortalLayout({ children }) {
    return (<route_guard_1.RouteGuard allow={['RESIDENT']}>
      <portal_shell_1.PortalShell>{children}</portal_shell_1.PortalShell>
    </route_guard_1.RouteGuard>);
}
//# sourceMappingURL=layout.js.map