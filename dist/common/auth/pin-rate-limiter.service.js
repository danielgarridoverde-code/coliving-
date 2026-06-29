"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PinRateLimiter = void 0;
const common_1 = require("@nestjs/common");
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1_000; // 15 min sliding window
const LOCKOUT_MS = 15 * 60 * 1_000; // 15 min lockout after MAX_FAILS
/**
 * In-memory per-username PIN brute-force guard.
 * 5 failures within a 15-minute window triggers a 15-minute lockout.
 * Single-process only — replace the Map with Redis for multi-instance deployments.
 */
let PinRateLimiter = class PinRateLimiter {
    constructor() {
        this.store = new Map();
    }
    /** Call before validating the PIN. Throws 429 if the user is locked out. */
    check(username) {
        const now = Date.now();
        const entry = this.store.get(username);
        if (!entry)
            return;
        if (entry.lockedUntil !== null && now < entry.lockedUntil) {
            const secsLeft = Math.ceil((entry.lockedUntil - now) / 1_000);
            throw new common_1.HttpException(`Demasiados intentos fallidos. Intenta de nuevo en ${secsLeft} segundos.`, common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        if (now > entry.resetAt) {
            this.store.delete(username);
        }
    }
    /** Call after a failed PIN attempt. */
    recordFailure(username) {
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
    recordSuccess(username) {
        this.store.delete(username);
    }
};
exports.PinRateLimiter = PinRateLimiter;
exports.PinRateLimiter = PinRateLimiter = __decorate([
    (0, common_1.Injectable)()
], PinRateLimiter);
//# sourceMappingURL=pin-rate-limiter.service.js.map