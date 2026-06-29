"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionCache = void 0;
const TTL_MS = 60_000;
const cache = new Map();
let sweepScheduled = false;
function scheduleSweep() {
    if (sweepScheduled)
        return;
    sweepScheduled = true;
    setTimeout(() => {
        const now = Date.now();
        for (const [sid, e] of cache)
            if (now > e.expiresAt)
                cache.delete(sid);
        sweepScheduled = false;
    }, TTL_MS).unref();
}
exports.SessionCache = {
    has(sid) {
        const e = cache.get(sid);
        if (!e)
            return false;
        if (Date.now() > e.expiresAt) {
            cache.delete(sid);
            return false;
        }
        return true;
    },
    set(sid) {
        cache.set(sid, { expiresAt: Date.now() + TTL_MS });
        scheduleSweep();
    },
    invalidate(sid) {
        cache.delete(sid);
    },
    size() { return cache.size; },
};
//# sourceMappingURL=session-cache.js.map