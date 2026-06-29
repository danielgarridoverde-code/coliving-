"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminSidebarContent = AdminSidebarContent;
exports.AdminSidebar = AdminSidebar;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const utils_1 = require("@/lib/utils");
const nav_config_1 = require("./nav-config");
function AdminSidebarContent() {
    const pathname = (0, navigation_1.usePathname)();
    return (<nav className="flex flex-col gap-4 overflow-y-auto px-3 py-4">
      {nav_config_1.adminNavGroups.map((group) => (<div key={group.label}>
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group.label}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (<link_1.default key={item.href} href={item.href} className={(0, utils_1.cn)('flex items-center gap-3 rounded-md px-2 py-1.5 text-sm font-medium transition-colors', active ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground')}>
                  <Icon className="h-4 w-4 shrink-0"/>
                  {item.label}
                </link_1.default>);
            })}
          </div>
        </div>))}
    </nav>);
}
function AdminSidebar() {
    return (<aside className="hidden w-64 shrink-0 border-r bg-background lg:block">
      <div className="flex h-14 items-center border-b px-4 text-lg font-bold">COLIVING</div>
      <div className="h-[calc(100vh-3.5rem)]">
        <AdminSidebarContent />
      </div>
    </aside>);
}
//# sourceMappingURL=admin-sidebar.js.map