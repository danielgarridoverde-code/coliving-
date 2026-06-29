import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL, READ_PG_POOL, DatabaseService } from './database.service';
import { SystemDatabaseService, SYS_PG_POOL } from './system-database.service';

// Dedicated pool token for the notification dispatcher (B-017).
// Isolated from SYS_PG_POOL so high-volume notification writes (up to 9 queries
// per prioritized event × N concurrent events) cannot starve domain event handlers.
export const NOTIF_PG_POOL = 'NOTIF_PG_POOL';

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

@Global()
@Module({
  providers: [
    {
      provide: READ_PG_POOL,
      useFactory: () => new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 30,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      }),
    },
    {
      provide: PG_POOL,
      useFactory: () => new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 20,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      }),
    },
    {
      provide: SYS_PG_POOL,
      useFactory: () => new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 20,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      }),
    },
    {
      provide: NOTIF_PG_POOL,
      useFactory: () => new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      }),
    },
    DatabaseService,
    SystemDatabaseService,
  ],
  exports: [PG_POOL, READ_PG_POOL, SYS_PG_POOL, NOTIF_PG_POOL, DatabaseService, SystemDatabaseService],
})
export class DatabaseModule {}
