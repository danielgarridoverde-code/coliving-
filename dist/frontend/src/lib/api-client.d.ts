export declare class ApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, body: unknown, message: string);
}
interface RequestOptions extends Omit<RequestInit, 'body'> {
    body?: unknown;
    /** Skip attaching the Authorization header (e.g. /auth/login). */
    unauthenticated?: boolean;
}
export declare const apiClient: {
    get: <T>(path: string, options?: RequestOptions) => Promise<T>;
    post: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
    put: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
    delete: <T>(path: string, options?: RequestOptions) => Promise<T>;
};
export {};
