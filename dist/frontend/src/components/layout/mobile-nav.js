"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobileNav = MobileNav;
const sheet_1 = require("@/components/ui/sheet");
const admin_sidebar_1 = require("./admin-sidebar");
/** Slide-in drawer used by the admin shell on mobile (replaces the persistent sidebar). */
function MobileNav({ open, onOpenChange }) {
    return (<sheet_1.Sheet open={open} onOpenChange={onOpenChange}>
      <sheet_1.SheetContent side="left" className="w-72 p-0">
        <sheet_1.SheetHeader className="h-14 justify-center border-b px-4">
          <sheet_1.SheetTitle>COLIVING</sheet_1.SheetTitle>
        </sheet_1.SheetHeader>
        <admin_sidebar_1.AdminSidebarContent />
      </sheet_1.SheetContent>
    </sheet_1.Sheet>);
}
//# sourceMappingURL=mobile-nav.js.map