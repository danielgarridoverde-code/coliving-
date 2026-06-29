export declare const SessionCache: {
    has(sid: string): boolean;
    set(sid: string): void;
    invalidate(sid: string): void;
    size(): number;
};
