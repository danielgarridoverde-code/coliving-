#!/usr/bin/env node
'use strict';
/**
 * Idempotent local dev DB setup.
 * Drops + recreates the `coliving` role and database, runs all migrations in
 * order, and grants table/sequence privileges to both app roles.
 *
 * Run: node scripts/setup-db.js   (or: npm run db:setup)
 *
 * Optional env vars (defaults match the portable local Postgres setup):
 *   PGHOST     — default 127.0.0.1
 *   PGPORT     — default 5544
 *   PGUSER     — default $USER  (must be a Postgres superuser)
 *   MIGRATIONS — path to migrations dir (default: db/migrations/ relative to repo root)
 */
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const HOST = process.env.PGHOST ?? '127.0.0.1';
const PORT = Number(process.env.PGPORT ?? 5544);
const SUPERUSER = process.env.PGUSER ?? process.env.USER;
const MIGRATIONS_DIR = process.env.MIGRATIONS
  ? path.resolve(process.env.MIGRATIONS)
  : path.join(__dirname, '..', 'db', 'migrations');

async function run() {
  // Step 1: recreate role + database
  const admin = new Client({ host: HOST, port: PORT, user: SUPERUSER, database: 'postgres' });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS coliving`);
  await admin.query(`DROP ROLE IF EXISTS coliving`);
  await admin.query(`CREATE ROLE coliving LOGIN PASSWORD 'coliving'`);
  await admin.query(`CREATE DATABASE coliving`);
  await admin.end();
  console.log('Created role+database: coliving');

  // Step 2: run migrations in order
  const db = new Client({ host: HOST, port: PORT, user: SUPERUSER, database: 'coliving' });
  await db.connect();
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');
    try {
      await db.query(sql);
      console.log(`OK   ${f}`);
    } catch (err) {
      console.error(`FAIL ${f}: ${err.message}`);
      await db.end();
      process.exit(1);
    }
  }

  // Step 3: grant privileges to both app roles.
  // BYPASSRLS (system_worker) only exempts from RLS policies — standard table
  // privileges are still required. Both roles need explicit grants since migrations
  // never contain app-role GRANTs (infra/ops concern, not migration concern).
  await db.query(`GRANT system_worker TO coliving`);
  await db.query(`GRANT USAGE ON SCHEMA public TO coliving`);
  await db.query(`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO coliving`);
  await db.query(`GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO coliving`);
  await db.query(`GRANT USAGE ON SCHEMA public TO system_worker`);
  await db.query(`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO system_worker`);
  await db.query(`GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO system_worker`);
  console.log('Granted privileges to coliving and system_worker');

  await db.end();
}

run().catch(err => { console.error(err.message); process.exit(1); });
