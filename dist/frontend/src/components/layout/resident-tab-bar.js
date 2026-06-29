"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResidentTabBar = ResidentTabBar;
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const utils_1 = require("@/lib/utils");
const nav_config_1 = require("./nav-config");
/** Bottom tab bar on mobile, top tab bar on desktop — per the resident portal spec. */
function ResidentTabBar() {
    const pathname = (0, navigation_1.usePathname)();
    return (<nav className={(0, utils_1.cn)('fixed inset-x-0 bottom-0 z-30 flex border-t bg-background', 'lg:static lg:border-b lg:border-t-0')}>
      <div className="container flex w-full justify-between lg:justify-start lg:gap-6">
        {nav_config_1.residentNavItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (<link_1.default key={item.href} href={item.href} className={(0, utils_1.cn)('flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium lg:flex-none lg:flex-row lg:gap-2 lg:py-3', active ? 'text-primary' : 'text-muted-foreground')}>
              <Icon className="h-5 w-5"/>
              {item.label}
            </link_1.default>);
        })}
      </div>
    </nav>);
}
//# sourceMappingURL=resident-tab-bar.js.map