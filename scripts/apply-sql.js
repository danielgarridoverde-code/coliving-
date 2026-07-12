#!/usr/bin/env node
'use strict';
/**
 * Apply a single SQL file to the database in one transaction.
 * Usage: DATABASE_URL=... node scripts/apply-sql.js <file.sql>
 */
const { Client } = require('pg');
const fs = require('fs');

(async () => {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/apply-sql.js <file.sql>'); process.exit(1); }
  const sql = fs.readFileSync(file, 'utf8');

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log(`OK   ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(`FAIL ${file}: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
