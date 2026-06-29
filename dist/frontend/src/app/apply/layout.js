"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ApplyLayout;
const route_guard_1 = require("@/components/auth/route-guard");
function ApplyLayout({ children }) {
    return (<route_guard_1.RouteGuard allow={['PROSPECT']}>
      <div className="container max-w-2xl py-6">{children}</div>
    </route_guard_1.RouteGuard>);
}
//# sourceMappingURL=layout.js.map