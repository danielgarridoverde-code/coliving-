"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminShell = AdminShell;
const react_1 = require("react");
const admin_sidebar_1 = require("./admin-sidebar");
const mobile_nav_1 = require("./mobile-nav");
const top_bar_1 = require("./top-bar");
function AdminShell({ children }) {
    const [navOpen, setNavOpen] = (0, react_1.useState)(false);
    return (<div className="flex min-h-screen">
      <admin_sidebar_1.AdminSidebar />
      <mobile_nav_1.MobileNav open={navOpen} onOpenChange={setNavOpen}/>
      <div className="flex min-w-0 flex-1 flex-col">
        <top_bar_1.TopBar onMenuClick={() => setNavOpen(true)}/>
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>);
}
//# sourceMappingURL=admin-shell.js.map