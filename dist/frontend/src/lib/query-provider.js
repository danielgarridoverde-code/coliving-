"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryProvider = QueryProvider;
const react_query_1 = require("@tanstack/react-query");
const react_1 = require("react");
const api_client_1 = require("./api-client");
function QueryProvider({ children }) {
    const [client] = (0, react_1.useState)(() => new react_query_1.QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                retry: (failureCount, error) => {
                    if (error instanceof api_client_1.ApiError && (error.status === 401 || error.status === 403)) {
                        return false;
                    }
                    return failureCount < 2;
                },
            },
            mutations: {
                retry: false,
            },
        },
    }));
    return <react_query_1.QueryClientProvider client={client}>{children}</react_query_1.QueryClientProvider>;
}
//# sourceMappingURL=query-provider.js.map