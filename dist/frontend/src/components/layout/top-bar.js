"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TopBar = TopBar;
const lucide_react_1 = require("lucide-react");
const button_1 = require("@/components/ui/button");
const dropdown_menu_1 = require("@/components/ui/dropdown-menu");
const auth_store_1 = require("@/lib/auth-store");
const use_auth_1 = require("@/features/auth/use-auth");
const link_1 = __importDefault(require("next/link"));
function TopBar({ title, onMenuClick }) {
    const user = (0, auth_store_1.useAuthStore)((s) => s.user);
    const logout = (0, use_auth_1.useLogout)();
    return (<header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background px-4">
      {onMenuClick && (<button_1.Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="Open navigation">
          <lucide_react_1.Menu className="h-5 w-5"/>
        </button_1.Button>)}
      <div className="flex-1 truncate text-sm font-semibold">{title}</div>

      <link_1.default href={user?.role === 'ADMIN' ? '/admin/notifications' : `/${user?.role === 'RESIDENT' ? 'portal' : 'apply'}/notifications`}>
        <button_1.Button variant="ghost" size="icon" aria-label="Notifications">
          <lucide_react_1.Bell className="h-5 w-5"/>
        </button_1.Button>
      </link_1.default>

      <dropdown_menu_1.DropdownMenu>
        <dropdown_menu_1.DropdownMenuTrigger asChild>
          <button_1.Button variant="ghost" size="icon" aria-label="Account menu">
            <lucide_react_1.User className="h-5 w-5"/>
          </button_1.Button>
        </dropdown_menu_1.DropdownMenuTrigger>
        <dropdown_menu_1.DropdownMenuContent align="end">
          <dropdown_menu_1.DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user?.sub ?? 'Account'}</p>
              <p className="text-xs leading-none text-muted-foreground">{user?.role}</p>
            </div>
          </dropdown_menu_1.DropdownMenuLabel>
          <dropdown_menu_1.DropdownMenuSeparator />
          <dropdown_menu_1.DropdownMenuItem onClick={() => logout.mutate()}>
            <lucide_react_1.LogOut className="mr-2 h-4 w-4"/>
            Log out
          </dropdown_menu_1.DropdownMenuItem>
        </dropdown_menu_1.DropdownMenuContent>
      </dropdown_menu_1.DropdownMenu>
    </header>);
}
//# sourceMappingURL=top-bar.js.map