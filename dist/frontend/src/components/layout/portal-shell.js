"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortalShell = PortalShell;
const resident_tab_bar_1 = require("./resident-tab-bar");
const top_bar_1 = require("./top-bar");
function PortalShell({ children }) {
    return (<div className="flex min-h-screen flex-col">
      <top_bar_1.TopBar />
      <resident_tab_bar_1.ResidentTabBar />
      <main className="container flex-1 py-4 pb-20 lg:pb-6">{children}</main>
    </div>);
}
//# sourceMappingURL=portal-shell.js.map