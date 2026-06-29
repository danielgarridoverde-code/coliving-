"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.Providers = Providers;
const query_provider_1 = require("@/lib/query-provider");
function Providers({ children }) {
    return <query_provider_1.QueryProvider>{children}</query_provider_1.QueryProvider>;
}
//# sourceMappingURL=providers.js.map