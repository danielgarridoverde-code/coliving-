"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ForbiddenPage;
const link_1 = __importDefault(require("next/link"));
const button_1 = require("@/components/ui/button");
function ForbiddenPage() {
    return (<div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-3xl font-bold">403 — Forbidden</h1>
      <p className="text-muted-foreground">You don&apos;t have permission to view this page.</p>
      <button_1.Button asChild>
        <link_1.default href="/">Go home</link_1.default>
      </button_1.Button>
    </div>);
}
//# sourceMappingURL=page.js.map