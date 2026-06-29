"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemDatabaseService = exports.SYS_PG_POOL = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
// Dedicated pool token for system/background work (B-011).
// Isolated from PG_POOL (request handlers) so event listeners and cron jobs
// cannot exhaust connections and starve concurrent API requests.
exports.SYS_PG_POOL = 'SYS_PG_POOL';
/**
 * Singleton helper for queries that must bypass RLS (cron jobs, domain-event
 * listeners, login). Sets `SET LOCAL ROLE system_worker` inside a transaction
 * so BYPASSRLS applies for the duration of the callback only.
 *
 * Uses SYS_PG_POOL (max=20) rather than PG_POOL (max=50) so background tasks
 * cannot starve request-handling connections under write-storm conditions (B-011).
 */
let SystemDatabaseService = class SystemDatabaseService {
    constructor(pool) {
        this.pool = pool;
    }
    async withSystemClient(fn) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const result = await fn(client);
            await client.query('COMMIT');
            return result;
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
};
exports.SystemDatabaseService = SystemDatabaseService;
exports.SystemDatabaseService = SystemDatabaseService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(exports.SYS_PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool])
], SystemDatabaseService);
//# sourceMappingURL=system-database.service.js.map