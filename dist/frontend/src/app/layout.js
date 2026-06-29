"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.metadata = void 0;
exports.default = RootLayout;
require("./globals.css");
const providers_1 = require("./providers");
exports.metadata = {
    title: 'COLIVING',
    description: 'Multi-tenant coliving operations platform',
};
function RootLayout({ children }) {
    return (<html lang="en">
      <body className="font-sans antialiased">
        <providers_1.Providers>{children}</providers_1.Providers>
      </body>
    </html>);
}
//# sourceMappingURL=layout.js.map