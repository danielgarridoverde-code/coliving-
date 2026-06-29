import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1_000;   // 15 min sliding window
const LOCKOUT_MS = 15 * 60 * 1_000;  // 15 min lockout after MAX_FAILS

interface Entry {
  fails: number;
  resetAt: number;
  lockedUntil: number | null;
}

/**
 * In-memory per-username PIN brute-force guard.
 * 5 failures within a 15-minute window triggers a 15-minute lockout.
 * Single-process only — replace the Map with Redis for multi-instance deployments.
 */
@Injectable()
export class PinRateLimiter {
  private readonly store = new Map<string, Entry>();

  /** Call before validating the PIN. Throws 429 if the user is locked out. */
  check(username: string): void {
    const now = Date.now();
    const entry = this.store.get(username);
    if (!entry) return;

    if (entry.lockedUntil !== null && now < entry.lockedUntil) {
      const secsLeft = Math.ceil((entry.lockedUntil - now) / 1_000);
      throw new HttpException(
        `Demasiados intentos fallidos. Intenta de nuevo en ${secsLeft} segundos.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (now > entry.resetAt) {
      this.store.delete(username);
    }
  }

  /** Call after a failed PIN attempt. */
  recordFailure(username: string): void {
    const now = Date.now();
    const prev = this.store.get(username);

    if (!prev || now > prev.resetAt) {
      this.store.set(username, { fails: 1, resetAt: now + WINDOW_MS, lockedUntil: null });
      return;
    }

    prev.fails += 1;
    if (prev.fails >= MAX_FAILS) {
      prev.lockedUntil = now + LOCKOUT_MS;
    }
    this.store.set(username, prev);
  }

  /** Call after a successful login. Clears any accumulated failure state. */
  recordSuccess(username: string): void {
    this.store.delete(username);
  }
}
