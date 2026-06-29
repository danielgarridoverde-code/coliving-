#!/usr/bin/env node
'use strict';
/**
 * Smoke-test: E-tier (HTTP) + F-tier (RLS/DB) invariants.
 *
 * Prerequisites:
 *   1. DB running + initialized:  node scripts/setup-db.js   (or: npm run db:setup)
 *   2. App compiled + running:    npm run build && node --enable-source-maps dist/main.js
 *
 * Optional env vars:
 *   APP_URL  — default http://localhost:3001
 *   PGHOST   — default 127.0.0.1
 *   PGPORT   — default 5544
 *   PGUSER   — default $USER  (must be a Postgres superuser)
 *
 * Exit 0 = all pass.  Exit 1 = any failure.
 */
const { Client } = require('pg');

const APP_URL = process.env.APP_URL ?? 'http://localhost:3001';
const SYS_PG = {
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5544),
  user: process.env.PGUSER ?? process.env.USER,
  database: 'coliving',
};
const APP_PG = { ...SYS_PG, user: 'coliving', password: 'coliving' };

let passed = 0;
let failed = 0;

function ok(label)         { console.log(`  ✓ ${label}`); passed++; }
function fail(label, detail) { console.error(`  ✗ ${label}: ${detail}`); failed++; }

// ── E-tier: HTTP ────────────────────────────────────────────────────────────

async function httpSmoke() {
  console.log(`\n[E] HTTP  (${APP_URL})`);

  // Login with wrong credentials → 401, not 500.
  // 500 here = RolesGuard/AdminModulePermissionGuard Reflector DI is broken
  // (new Reflector() in canActivate() is the fix — not constructor injection).
  try {
    const r = await fetch(`${APP_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact: 'nobody@smoke.test', pin: '0000' }),
    });
    r.status === 401
      ? ok('POST /api/v1/auth/login bad creds → 401')
      : fail('POST /api/v1/auth/login bad creds', `expected 401, got ${r.status}`);
  } catch (e) {
    fail('POST /api/v1/auth/login', `connection refused — is the app running? (${e.message})`);
  }

  // Protected route with a malformed Bearer token → 401, not 500.
  // 500 here = jwt.verify() synchronous throw is not caught in TenantMiddleware.
  try {
    const r = await fetch(`${APP_URL}/api/v1/contracts`, {
      headers: { Authorization: 'Bearer not.a.jwt' },
    });
    r.status === 401
      ? ok('GET /api/v1/contracts malformed JWT → 401')
      : fail('GET /api/v1/contracts malformed JWT', `expected 401, got ${r.status}`);
  } catch (e) {
    fail('GET /api/v1/contracts malformed JWT', e.message);
  }
}

// ── F-tier: DB / RLS ────────────────────────────────────────────────────────

async function dbSmoke() {
  console.log('\n[F] DB / RLS');

  const sys = new Client(SYS_PG);
  await sys.connect();

  // Provision two test companies (idempotent — companies has no UNIQUE(name)).
  for (const name of ['smoke-test-A', 'smoke-test-B']) {
    const { rows } = await sys.query(`SELECT id FROM companies WHERE name=$1`, [name]);
    if (rows.length === 0) await sys.query(`INSERT INTO companies (name) VALUES ($1)`, [name]);
  }
  const { rows: companies } = await sys.query(
    `SELECT id FROM companies WHERE name IN ('smoke-test-A','smoke-test-B') ORDER BY name`
  );
  const [cA, cB] = companies;

  // v_places must carry security_invoker=true (PG15+).
  // Without it a superuser-owned view silently bypasses RLS on underlying tables
  // and leaks cross-tenant data to any authenticated user who queries v_places.
  const { rows: vo } = await sys.query(
    `SELECT reloptions FROM pg_class WHERE relname='v_places'`
  );
  vo[0]?.reloptions?.includes('security_invoker=true')
    ? ok('v_places security_invoker=true')
    : fail('v_places security_invoker', `reloptions=${JSON.stringify(vo[0]?.reloptions)}`);

  await sys.end();

  // Cross-tenant INSERT via app role: set app.company_id=A, attempt INSERT company_id=B.
  // The RLS WITH CHECK clause must reject this — the app role must never bypass RLS.
  const app = new Client(APP_PG);
  await app.connect();
  await app.query('BEGIN');
  await app.query(`SELECT set_config('app.company_id', $1, true)`, [cA.id]);
  try {
    await app.query(
      `INSERT INTO settings (company_id, scope_type, key, value) VALUES ($1,'SMOKE','smoke-key','{}')`,
      [cB.id],
    );
    fail('settings cross-tenant INSERT', 'succeeded — RLS WITH CHECK not enforced');
  } catch (e) {
    e.message.includes('row-level security') || e.message.includes('permission denied')
      ? ok('settings cross-tenant INSERT → RLS rejected')
      : fail('settings cross-tenant INSERT', e.message);
  } finally {
    await app.query('ROLLBACK');
    await app.end();
  }
}

// ────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log('coliving smoke-test');
  await httpSmoke();
  await dbSmoke();
  const total = passed + failed;
  console.log(`\n${total} checks — ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
