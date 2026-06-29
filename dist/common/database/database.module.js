"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseModule = exports.NOTIF_PG_POOL = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const database_service_1 = require("./database.service");
const system_database_service_1 = require("./system-database.service");
// Dedicated pool token for the notification dispatcher (B-017).
// Isolated from SYS_PG_POOL so high-volume notification writes (up to 9 queries
// per prioritized event × N concurrent events) cannot starve domain event handlers.
exports.NOTIF_PG_POOL = 'NOTIF_PG_POOL';
// Pool budget summary (max_connections=100):
//   READ_PG_POOL(30): withTenantReadClient — read-only request handlers (~80% of traffic)
//   PG_POOL(20):      withTenantClient / withSystemClient — write request handlers
//   SYS_PG_POOL(20):  SystemDatabaseService — background tasks (scheduler, listeners)
//   AuditPool(5):     fire-and-forget audit writes (owned by AuditService)
//   NOTIF_PG_POOL(10): notification dispatcher (@OnEvent('*'))
//   Reserve(15):      stress-test script, migrations, psql admin
//   Total reserved: 100
//
// Sizing rationale: reads use BEGIN READ ONLY (no WAL / lock-conflict tracking),
// so 30 read slots with ~5ms avg hold ≈ 6 000 read ops/sec at saturation.
// 20 write slots with ~20ms avg hold ≈ 1 000 write ops/sec — safely above peak.
let DatabaseModule = class DatabaseModule {
};
exports.DatabaseModule = DatabaseModule;
exports.DatabaseModule = DatabaseModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            {
                provide: database_service_1.READ_PG_POOL,
                useFactory: () => new pg_1.Pool({
                    connectionString: process.env.DATABASE_URL,
                    max: 30,
                    idleTimeoutMillis: 30_000,
                    connectionTimeoutMillis: 5_000,
                }),
            },
            {
                provide: database_service_1.PG_POOL,
                useFactory: () => new pg_1.Pool({
                    connectionString: process.env.DATABASE_URL,
                    max: 20,
                    idleTimeoutMillis: 30_000,
                    connectionTimeoutMillis: 5_000,
                }),
            },
            {
                provide: system_database_service_1.SYS_PG_POOL,
                useFactory: () => new pg_1.Pool({
                    connectionString: process.env.DATABASE_URL,
                    max: 20,
                    idleTimeoutMillis: 30_000,
                    connectionTimeoutMillis: 5_000,
                }),
            },
            {
                provide: exports.NOTIF_PG_POOL,
                useFactory: () => new pg_1.Pool({
                    connectionString: process.env.DATABASE_URL,
                    max: 10,
                    idleTimeoutMillis: 30_000,
                    connectionTimeoutMillis: 5_000,
                }),
            },
            database_service_1.DatabaseService,
            system_database_service_1.SystemDatabaseService,
        ],
        exports: [database_service_1.PG_POOL, database_service_1.READ_PG_POOL, system_database_service_1.SYS_PG_POOL, exports.NOTIF_PG_POOL, database_service_1.DatabaseService, system_database_service_1.SystemDatabaseService],
    })
], DatabaseModule);
//# sourceMappingURL=database.module.js.map