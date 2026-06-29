/**
 * In-memory per-username PIN brute-force guard.
 * 5 failures within a 15-minute window triggers a 15-minute lockout.
 * Single-process only — replace the Map with Redis for multi-instance deployments.
 */
export declare class PinRateLimiter {
    private readonly store;
    /** Call before validating the PIN. Throws 429 if the user is locked out. */
    check(username: string): void;
    /** Call after a failed PIN attempt. */
    recordFailure(username: string): void;
    /** Call after a successful login. Clears any accumulated failure state. */
    recordSuccess(username: string): void;
}
