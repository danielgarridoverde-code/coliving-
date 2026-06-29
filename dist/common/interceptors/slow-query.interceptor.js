"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlowQueryInterceptor = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const SLOW_THRESHOLD_MS = 500;
let SlowQueryInterceptor = class SlowQueryInterceptor {
    constructor() {
        this.logger = new common_1.Logger('SlowQuery');
    }
    intercept(ctx, next) {
        const req = ctx.switchToHttp().getRequest();
        const start = Date.now();
        return next.handle().pipe((0, rxjs_1.tap)(() => {
            const elapsed = Date.now() - start;
            if (elapsed >= SLOW_THRESHOLD_MS) {
                this.logger.warn(`SLOW ${req.method} ${req.url} — ${elapsed}ms`);
            }
        }));
    }
};
exports.SlowQueryInterceptor = SlowQueryInterceptor;
exports.SlowQueryInterceptor = SlowQueryInterceptor = __decorate([
    (0, common_1.Injectable)()
], SlowQueryInterceptor);
//# sourceMappingURL=slow-query.interceptor.js.map