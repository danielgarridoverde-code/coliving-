const TTL_MS = 60_000;

interface Entry { expiresAt: number }
const cache = new Map<string, Entry>();

let sweepScheduled = false;
function scheduleSweep() {
  if (sweepScheduled) return;
  sweepScheduled = true;
  setTimeout(() => {
    const now = Date.now();
    for (const [sid, e] of cache) if (now > e.expiresAt) cache.delete(sid);
    sweepScheduled = false;
  }, TTL_MS).unref();
}

export const SessionCache = {
  has(sid: string): boolean {
    const e = cache.get(sid);
    if (!e) return false;
    if (Date.now() > e.expiresAt) { cache.delete(sid); return false; }
    return true;
  },
  set(sid: string): void {
    cache.set(sid, { expiresAt: Date.now() + TTL_MS });
    scheduleSweep();
  },
  invalidate(sid: string): void {
    cache.delete(sid);
  },
  size(): number { return cache.size; },
};
