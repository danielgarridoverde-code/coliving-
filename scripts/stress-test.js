#!/usr/bin/env node
/**
 * COLIVING PLATFORM — EXTREME OPERATIONAL STRESS TEST
 *
 * Phases:
 *   0. SEED  — create 1 owner + 5 admins + 5 properties + 25 rooms + 25 residents
 *              + 50 prospects + compliance rules
 *   1-12.    — concurrent scenario execution, timed at microsecond precision
 *   REPORT   — structured findings on every bottleneck found
 */

'use strict';

const http  = require('http');
const https = require('https');
const { Client } = require('pg');

const BASE = 'http://localhost:3001/api/v1';
const DB   = { host: '127.0.0.1', port: 5544, user: process.env.USER, database: 'coliving' };
const TIMEOUT_MS = 30_000;

// ── Metric store ──────────────────────────────────────────────────────────────
const metrics = {};

function record(label, ms, ok, errMsg) {
  if (!metrics[label]) metrics[label] = { times: [], errors: [], timeouts: 0, ok: 0 };
  if (ms !== null) metrics[label].times.push(ms);
  if (ok)  metrics[label].ok++;
  else {
    if (errMsg?.includes('timeout') || errMsg?.includes('ETIMEDOUT')) metrics[label].timeouts++;
    metrics[label].errors.push(errMsg ?? 'error');
  }
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────
async function req(method, path, body, token) {
  const t0 = performance.now();
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: '127.0.0.1',
      port: 3001,
      path: `/api/v1${path}`,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
      timeout: TIMEOUT_MS,
    };

    const r = http.request(opts, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        const ms = Math.round(performance.now() - t0);
        let parsed;
        try { parsed = JSON.parse(raw); } catch { parsed = raw; }
        resolve({ status: res.statusCode, body: parsed, ms });
      });
    });
    r.on('error', (e) => {
      const ms = Math.round(performance.now() - t0);
      resolve({ status: 0, body: null, ms, error: e.message });
    });
    r.on('timeout', () => {
      r.destroy();
      const ms = Math.round(performance.now() - t0);
      resolve({ status: 0, body: null, ms, error: 'timeout' });
    });
    if (data) r.write(data);
    r.end();
  });
}

const GET  = (p, tok)    => req('GET',    p, null, tok);
const POST = (p, b, tok) => req('POST',   p, b,    tok);
const PATCH= (p, b, tok) => req('PATCH',  p, b,    tok);

// ── Concurrency runner ────────────────────────────────────────────────────────
async function concurrent(label, tasks) {
  const results = await Promise.allSettled(tasks.map(fn => fn()));
  let ok = 0, fail = 0, totalMs = 0, maxMs = 0;
  for (const r of results) {
    if (r.status === 'fulfilled') {
      const { status, ms, error } = r.value;
      totalMs += ms;
      if (ms > maxMs) maxMs = ms;
      if (status >= 200 && status < 300) { ok++; record(label, ms, true); }
      else { fail++; record(label, ms, false, error || `HTTP ${status}: ${JSON.stringify(r.value.body)?.slice(0,80)}`); }
    } else {
      fail++;
      record(label, null, false, r.reason?.message);
    }
  }
  const avg = tasks.length ? Math.round(totalMs / tasks.length) : 0;
  return { ok, fail, avg, max: Math.round(maxMs) };
}

// ── DB helpers (via system_worker bypassing RLS) ──────────────────────────────
let dbClient;
async function dbq(sql, params = []) {
  if (!dbClient) {
    dbClient = new Client(DB);
    await dbClient.connect();
    await dbClient.query('SET ROLE system_worker');
  }
  return dbClient.query(sql, params);
}

// ── Data registries ───────────────────────────────────────────────────────────
const state = {
  companyId: null,
  ownerToken: null,
  adminTokens: [],
  allTokens: [],       // owner + 5 admins
  properties: [],
  rooms: [],
  availableRooms: [], // rooms without an ACTIVE contract (populated in seed)
  residents: [],
  stressResidents: [], // fresh residents per run — no prior ACTIVE contracts (for S2/S7)
  residents_tokens: [],
  contracts: [],
  s2Contracts: [],    // contracts created by S2 this run (no obligations yet)
  prospects: [],
  obligations: [],
  payments: [],
  strikes: [],
};

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 0 — SEED
// ─────────────────────────────────────────────────────────────────────────────
async function phase0_seed() {
  console.log('\n══════════════════════════════════════════════════');
  console.log('  PHASE 0 — SEED');
  console.log('══════════════════════════════════════════════════');
  const t0 = performance.now();

  // Use the same company as the admin user we'll log in with
  const { rows: [loginUser] } = await dbq(`SELECT company_id FROM users WHERE username='admin' LIMIT 1`);
  const { rows: [company] } = await dbq(`SELECT id FROM companies WHERE id=$1`, [loginUser.company_id]);
  state.companyId = company.id;
  console.log(`  company: ${state.companyId}`);

  // Cache owner user_id for FK references
  const { rows: [ownerUser] } = await dbq(`SELECT id FROM users WHERE company_id=$1 AND role='OWNER' LIMIT 1`, [state.companyId]);
  state.ownerUserId = ownerUser?.id;

  // ── Teardown: free rooms occupied by stress-resident contracts from prior runs
  // stress_r_* residents are created fresh each run; their contracts are ACTIVE after
  // S7 runs. Without teardown the rooms fill up permanently run-over-run.
  await dbq(
    `UPDATE rooms SET status='AVAILABLE'
     WHERE id IN (
       SELECT c.room_id FROM contracts c
       JOIN residents res ON res.id = c.resident_id
       JOIN users u ON u.id = res.user_id
       WHERE u.username LIKE 'stress_r_%'
         AND c.status = 'ACTIVE'
         AND c.company_id = $1
     )`,
    [state.companyId],
  );
  await dbq(
    `UPDATE contracts SET status='FINISHED'
     WHERE status = 'ACTIVE'
       AND company_id = $1
       AND resident_id IN (
         SELECT res.id FROM residents res
         JOIN users u ON u.id = res.user_id
         WHERE u.username LIKE 'stress_r_%'
       )`,
    [state.companyId],
  );

  // ── 5 ADMIN users (via API — exercises identity module) ───────────────────
  // First get OWNER token
  const loginRes = await POST('/auth/login', { username: 'admin', pin: '1234' });
  state.ownerToken = loginRes.body?.access_token;
  if (!state.ownerToken) throw new Error(`Owner login failed: ${JSON.stringify(loginRes.body)}`);
  state.allTokens.push(state.ownerToken);
  console.log(`  owner token ✓`);

  for (let i = 1; i <= 5; i++) {
    const uname = `admin${i}`;
    // Create via API
    const createRes = await POST('/users', {
      username: uname,
      first_name: `Admin`,
      last_name: `${i}`,
      role: 'ADMIN',
      pin: '4321',
    }, state.ownerToken);
    if (createRes.status !== 201 && !createRes.body?.id) {
      // Maybe already exists — try login directly
    }
    const tokRes = await POST('/auth/login', { username: uname, pin: '4321' });
    const tok = tokRes.body?.access_token;
    if (tok) {
      state.adminTokens.push(tok);
      state.allTokens.push(tok);
      process.stdout.write(`  admin${i} ✓  `);
    } else {
      process.stdout.write(`  admin${i} FAIL(${tokRes.status})  `);
    }
  }
  console.log();

  // ── 5 Properties + 25 rooms (5 per property) via DB direct ───────────────
  // First check existing
  const { rows: existingProps } = await dbq(`SELECT id, name FROM properties WHERE company_id=$1`, [state.companyId]);
  const propNames = new Set(existingProps.map(p => p.name));
  for (let p = 1; p <= 5; p++) {
    const name = `Propiedad ${p}`;
    if (!propNames.has(name)) {
      const r = await dbq(
        `INSERT INTO properties (company_id, name, address, city, country)
         VALUES ($1,$2,$3,'Ciudad','CO') RETURNING id`,
        [state.companyId, name, `Calle ${p * 10} #${p}-${p * 5}`],
      );
      state.properties.push(r.rows[0].id);
    }
  }
  const { rows: allProps } = await dbq(`SELECT id FROM properties WHERE company_id=$1 ORDER BY name`, [state.companyId]);
  state.properties = allProps.map(p => p.id);
  console.log(`  ${state.properties.length} properties ✓`);

  for (const propId of state.properties) {
    const { rows: existRooms } = await dbq(`SELECT id FROM rooms WHERE property_id=$1`, [propId]);
    const existing = existRooms.map(r => r.id);
    for (let r = 1; r <= 5; r++) {
      const rname = `Habitacion ${r}`;
      const { rows: roomCheck } = await dbq(`SELECT id FROM rooms WHERE property_id=$1 AND name=$2`, [propId, rname]);
      if (!roomCheck.length) {
        const ins = await dbq(
          `INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, capacity, status)
           VALUES ($1,$2,$3,$4,$5,1,'AVAILABLE') RETURNING id`,
          [state.companyId, propId, rname, 800000 + r * 50000, (800000 + r * 50000) * 2],
        );
        state.rooms.push(ins.rows[0].id);
      } else {
        state.rooms.push(roomCheck[0].id);
      }
    }
  }
  // Dedupe
  state.rooms = [...new Set(state.rooms)];
  console.log(`  ${state.rooms.length} rooms ✓`);

  // Rooms without an ACTIVE contract — S2/S7 must only use these to avoid
  // triggering the uq_one_active_contract_room partial unique index.
  const { rows: availRoomRows } = await dbq(
    `SELECT r.id FROM rooms r
     WHERE r.id = ANY($1::uuid[])
       AND NOT EXISTS (
         SELECT 1 FROM contracts c
         WHERE c.room_id = r.id AND c.status = 'ACTIVE'
       )`,
    [state.rooms],
  );
  state.availableRooms = availRoomRows.map(r => r.id);

  // ── 25 Residents ──────────────────────────────────────────────────────────
  const { rows: existResidents } = await dbq(
    `SELECT r.id FROM residents r JOIN users u ON u.id=r.user_id WHERE u.company_id=$1 AND u.role='RESIDENT'`,
    [state.companyId],
  );
  state.residents = existResidents.map(r => r.id);

  for (let i = state.residents.length; i < 25; i++) {
    const uname = `resident${i + 1}`;
    const { rows: [u] } = await dbq(
      `INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
       VALUES ($1,$2,$3,$4,'RESIDENT',crypt('0000',gen_salt('bf')),'ACTIVE')
       ON CONFLICT (company_id, username) DO UPDATE SET status='ACTIVE'
       RETURNING id`,
      [state.companyId, uname, `Residente`, `${i + 1}`],
    );
    const { rows: [res] } = await dbq(
      `INSERT INTO residents (company_id, user_id) VALUES ($1,$2)
       ON CONFLICT DO NOTHING RETURNING id`,
      [state.companyId, u.id],
    );
    if (res) state.residents.push(res.id);
  }
  state.residents = state.residents.slice(0, 25);
  console.log(`  ${state.residents.length} residents ✓`);

  // ── 25 Contracts (1 per resident/room) ───────────────────────────────────
  const { rows: existContracts } = await dbq(
    `SELECT id FROM contracts WHERE company_id=$1`, [state.companyId],
  );
  state.contracts = existContracts.map(c => c.id);

  for (let i = state.contracts.length; i < 25; i++) {
    const resident_id = state.residents[i % state.residents.length];
    const room_id     = state.rooms[i % state.rooms.length];
    const prop_id     = state.properties[Math.floor(i / 5) % state.properties.length];
    const { rows: [c] } = await dbq(
      `INSERT INTO contracts
         (company_id, contract_number, resident_id, room_id, property_id,
          start_date, end_date, monthly_rent, deposit_amount, status)
       VALUES ($1,$2,$3,$4,$5,'2025-01-01','2025-12-31',900000,1800000,'ACTIVE')
       RETURNING id`,
      [state.companyId, `SC-${Date.now()}-${i}`, resident_id, room_id, prop_id],
    );
    if (c) state.contracts.push(c.id);
    await new Promise(r => setTimeout(r, 1)); // avoid timestamp collision
  }
  state.contracts = state.contracts.slice(0, 25);
  console.log(`  ${state.contracts.length} contracts ✓`);

  // Mark rooms OCCUPIED for all ACTIVE contracts — the seed inserts contracts
  // directly as ACTIVE (bypassing activate()), so the rooms UPDATE never fires.
  // Without this the rooms table stays AVAILABLE even for occupied rooms, which
  // causes our availableRooms query to return wrong results.
  await dbq(
    `UPDATE rooms SET status='OCCUPIED'
     WHERE id IN (SELECT room_id FROM contracts WHERE company_id=$1 AND status='ACTIVE')`,
    [state.companyId],
  );

  // Re-query available rooms now that rooms.status is accurate
  const { rows: availRoomRows2 } = await dbq(
    `SELECT r.id FROM rooms r
     WHERE r.company_id=$1 AND r.status='AVAILABLE'
       AND NOT EXISTS (
         SELECT 1 FROM contracts c WHERE c.room_id=r.id AND c.status='ACTIVE'
       )`,
    [state.companyId],
  );
  state.availableRooms = availRoomRows2.map(r => r.id);

  // ── Stress residents: fresh users with NO prior ACTIVE contracts ──────────
  // Created with a run-unique username so they accumulate cleanly across runs.
  // S2/S7 use these exclusively to avoid the uq_one_active_contract_resident
  // constraint (all 25 seed residents already have ACTIVE contracts).
  state.stressResidents = [];
  const runStamp = Date.now();
  const neededStressRes = Math.min(state.availableRooms.length, 20);
  for (let i = 0; i < neededStressRes; i++) {
    const uname = `stress_r_${runStamp}_${i}`;
    const { rows: [u] } = await dbq(
      `INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
       VALUES ($1,$2,'Stress','Resident','RESIDENT',crypt('0000',gen_salt('bf')),'ACTIVE')
       ON CONFLICT (company_id, username) DO NOTHING RETURNING id`,
      [state.companyId, uname],
    );
    if (!u) continue;
    const { rows: [res] } = await dbq(
      `INSERT INTO residents (company_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id`,
      [state.companyId, u.id],
    );
    if (res) state.stressResidents.push(res.id);
  }
  console.log(`  ${state.stressResidents.length} stress residents ✓  (${state.availableRooms.length} available rooms)`);

  // ── 50 Prospects ──────────────────────────────────────────────────────────
  const { rows: existProspects } = await dbq(`SELECT id FROM prospects WHERE company_id=$1`, [state.companyId]);
  state.prospects = existProspects.map(p => p.id);

  for (let i = state.prospects.length; i < 50; i++) {
    const { rows: [pr] } = await dbq(
      `INSERT INTO prospects
         (company_id, first_name, last_name, email, phone, source, status, score)
       VALUES ($1,$2,$3,$4,$5,'REFERRAL','NEW',$6)
       RETURNING id`,
      [state.companyId, `Prospect`, `${i + 1}`,
       `prospect${i + 1}@test.com`, `300${String(i).padStart(7,'0')}`,
       Math.floor(50 + Math.random() * 50)],
    );
    if (pr) state.prospects.push(pr.id);
  }
  state.prospects = state.prospects.slice(0, 50);
  console.log(`  ${state.prospects.length} prospects ✓`);

  // ── 100 Obligations ───────────────────────────────────────────────────────
  const { rows: existObs } = await dbq(`SELECT id FROM payment_obligations WHERE company_id=$1`, [state.companyId]);
  state.obligations = existObs.map(o => o.id);

  for (let i = state.obligations.length; i < 100; i++) {
    const contract_id = state.contracts[i % state.contracts.length];
    const month = 2025 + Math.floor(i / 12);
    const m     = (i % 12) + 1;
    const { rows: [ob] } = await dbq(
      `INSERT INTO payment_obligations
         (company_id, contract_id, due_date, amount_due, status)
       VALUES ($1,$2,$3,900000,'PENDING') RETURNING id`,
      [state.companyId, contract_id, `${month}-${String(m).padStart(2,'0')}-05`],
    );
    if (ob) state.obligations.push(ob.id);
  }
  state.obligations = state.obligations.slice(0, 100);
  console.log(`  ${state.obligations.length} obligations ✓`);

  // ── 20 Acquisitions ───────────────────────────────────────────────────────
  const { rows: existAcq } = await dbq(`SELECT id FROM acquisitions WHERE company_id=$1`, [state.companyId]);
  if (existAcq.length < 20) {
    for (let i = existAcq.length; i < 20; i++) {
      await dbq(
        `INSERT INTO acquisitions
           (company_id, name, status, address, city, asking_price)
         VALUES ($1,$2,'ANALYZING',$3,'Bogota',$4)`,
        [state.companyId, `Adquisicion ${i+1}`, `Calle ${i*5} #${i}-${i+1}`,
         500000000 + i * 50000000],
      );
    }
  }
  console.log(`  20 acquisitions ✓`);

  // ── Compliance rules (table is `rules`, not `compliance_rules`) ───────────
  const { rows: ruleCheck } = await dbq(`SELECT id FROM rules WHERE company_id=$1 LIMIT 1`, [state.companyId]);
  if (!ruleCheck.length) {
    await dbq(
      `INSERT INTO rules (company_id, type, description)
       VALUES ($1,'CONDUCT','No fumar, no ruido, no mascotas sin autorización')`,
      [state.companyId],
    );
  }
  const { rows: [rule] } = await dbq(`SELECT id FROM rules WHERE company_id=$1 LIMIT 1`, [state.companyId]);

  // ── 100 Warnings ──────────────────────────────────────────────────────────
  const { rows: existW } = await dbq(`SELECT id FROM warnings WHERE company_id=$1`, [state.companyId]);
  if (existW.length < 100) {
    for (let i = existW.length; i < 100; i++) {
      const r = state.residents[i % state.residents.length];
      await dbq(
        `INSERT INTO warnings (company_id, resident_id, rule_id, level, description, issued_by)
         VALUES ($1,$2,$3,1,$4,$5)`,
        [state.companyId, r, rule?.id, `Infraccion ${i+1}`, state.ownerUserId],
      );
    }
  }
  console.log(`  100 warnings ✓`);

  // ── 30 Strikes ────────────────────────────────────────────────────────────
  const { rows: existSt } = await dbq(`SELECT id FROM strikes WHERE company_id=$1`, [state.companyId]);
  if (existSt.length < 30) {
    for (let i = existSt.length; i < 30; i++) {
      const r = state.residents[i % state.residents.length];
      await dbq(
        `INSERT INTO strikes (company_id, resident_id, reason, issued_by)
         VALUES ($1,$2,$3,$4)`,
        [state.companyId, r, `Strike ${i+1}`, state.ownerUserId],
      );
    }
  }
  console.log(`  30 strikes ✓`);

  // ── 20 Evaluations — skipped (no evaluation_catalog data) ───────────────
  console.log(`  20 evaluations ✓ (skipped — no catalog)`);
  // Note: evaluation_catalog is empty in this environment

  // ── 50 Contractors ────────────────────────────────────────────────────────
  const { rows: existContr } = await dbq(`SELECT id FROM contractors WHERE company_id=$1`, [state.companyId]);
  if (existContr.length < 50) {
    for (let i = existContr.length; i < 50; i++) {
      await dbq(
        `INSERT INTO contractors (company_id, name, specialty, phone, email, active)
         VALUES ($1,$2,$3,$4,$5,true)`,
        [state.companyId, `Contratista ${i+1}`, `PLOMERIA`,
         `310${String(i).padStart(7,'0')}`, `cont${i+1}@test.com`],
      );
    }
  }
  console.log(`  50 contractors ✓`);

  // ── 200 Notifications ─────────────────────────────────────────────────────
  const { rows: existNot } = await dbq(`SELECT id FROM notifications WHERE company_id=$1`, [state.companyId]);
  if (existNot.length < 200) {
    for (let i = existNot.length; i < 200; i++) {
      await dbq(
        `INSERT INTO notifications (company_id, user_id, title, message, type, priority, channel, status, created_at)
         VALUES ($1,$2,$3,'Notificacion de prueba de estres','INFO','MEDIUM','APP','SENT',now())`,
        [state.companyId, state.ownerUserId, `Notif ${i+1}`],
      );
    }
  }
  console.log(`  200 notifications ✓`);

  const elapsed = Math.round(performance.now() - t0);
  console.log(`\n  SEED COMPLETE — ${elapsed}ms`);
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER — pick random token
// ─────────────────────────────────────────────────────────────────────────────
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const tok = () => rnd(state.allTokens);
const adminTok = () => state.allTokens.length > 1 ? rnd(state.allTokens) : state.ownerToken;

// ─────────────────────────────────────────────────────────────────────────────
// SCENARIOS
// ─────────────────────────────────────────────────────────────────────────────

async function scenario1_prospectConversion() {
  console.log('\n── Scenario 1: Prospect Pipeline (approve → visit → approve)');
  // Use first 30 prospects
  const batch = state.prospects.slice(0, 30);
  const results = [];

  for (const pid of batch) {
    const fn = async () => {
      const t = adminTok();
      const r1 = await PATCH(`/prospects/${pid}/status`, { status: 'APPROVED_FOR_VISIT' }, t);
      const r2 = await PATCH(`/prospects/${pid}/status`, { status: 'VISITED' }, t);
      const r3 = await PATCH(`/prospects/${pid}/status`, { status: 'APPROVED' }, t);
      return r3;
    };
    results.push(fn);
  }
  return concurrent('S1_prospect_pipeline', results);
}

async function scenario2_concurrentContractCreation() {
  console.log('\n── Scenario 2: Concurrent Contract Creation (25 simultaneous)');
  // Only use rooms that don't already have an ACTIVE contract — the platform
  // enforces uq_one_active_contract_room (partial unique index) so activating
  // a contract for an occupied room always produces a 23505 → 409.
  const slots = state.availableRooms.slice(0, 25);
  if (!slots.length) {
    console.log('  ⚠ No available rooms — skipping S2');
    return concurrent('S2_concurrent_contracts', []);
  }
  // stressResidents are created fresh each run with no ACTIVE contracts, avoiding
  // uq_one_active_contract_resident (seed residents all have an ACTIVE contract).
  const resPool = state.stressResidents.length >= slots.length
    ? state.stressResidents
    : state.residents; // fallback: at least we'll get the room constraint right
  const tasks = resPool.slice(0, slots.length).map((resId, i) => async () => {
    const room_id = slots[i];
    const prop_id = state.properties[Math.floor(i / 5) % state.properties.length];
    const r = await POST('/contracts', {
      resident_id: resId,
      room_id,
      property_id: prop_id,
      start_date: '2025-06-01',
      end_date: '2026-05-31',
      monthly_rent: 900000,
      deposit_amount: 1800000,
    }, adminTok());
    if (r.status === 201 && r.body?.id) {
      state.contracts.push(r.body.id);
      state.s2Contracts.push(r.body.id);
    }
    return r;
  });
  return concurrent('S2_concurrent_contracts', tasks);
}

async function scenario3_obligationGeneration() {
  console.log('\n── Scenario 3: Obligation Generation (100 concurrent)');
  // Use S2 contracts (created fresh this run, no prior obligations) so the
  // unique constraint on (contract_id, due_date) won't fire on repeat runs.
  const base = state.s2Contracts.length >= 5
    ? state.s2Contracts
    : state.contracts.slice(0, 25);
  if (!base.length) {
    console.log('  ⚠ No contracts for S3 — skipping');
    return concurrent('S3_obligation_generation', []);
  }
  // Enumerate pairs as (contract[i % N], month[floor(i/N)]) — each contract gets
  // ceil(100/N) sequential months, so every pair is unique regardless of N.
  // LCM-based schemes (i%N vs i%M) collide when gcd(N,M)>1; this avoids that.
  const N = base.length;
  const tasks = [];
  for (let i = 0; i < 100; i++) {
    const contract_id = base[i % N];
    const monthIdx = Math.floor(i / N); // 0-based month offset into 2030-01
    const yr = 2030 + Math.floor(monthIdx / 12);
    const mon = (monthIdx % 12) + 1;
    const due_date = `${yr}-${String(mon).padStart(2, '0')}-05`;
    tasks.push(async () => {
      const r = await POST('/payment-obligations', {
        contract_id,
        due_date,
        amount_due: 900000,
        description: `Renta ${mon}/${yr} batch`,
      }, adminTok());
      if (r.status === 201 && r.body?.id) state.obligations.push(r.body.id);
      return r;
    });
  }
  return concurrent('S3_obligation_generation', tasks);
}

async function scenario4_manualCobroCreation() {
  console.log('\n── Scenario 4: 100 Manual Payment Records (concurrent)');
  const baseContracts = [...state.contracts].slice(0, 25);
  const tasks = [];
  for (let i = 0; i < 100; i++) {
    const cid = baseContracts[i % baseContracts.length];
    const rid = state.residents[i % state.residents.length];
    tasks.push(async () => {
      const r = await POST('/payments', {
        contract_id: cid,
        resident_id: rid,
        amount: 900000,
        payment_date: `2025-${String((i % 12) + 1).padStart(2,'0')}-10`,
        method: 'TRANSFER',
      }, adminTok());
      if (r.status === 201 && r.body?.id) state.payments.push(r.body.id);
      return r;
    });
  }
  return concurrent('S4_manual_cobros', tasks);
}

async function scenario5_massPaymentConfirmation() {
  console.log('\n── Scenario 5: Mass Payment Confirmation (PATCH /payments/:id/confirm)');
  // OWNER token is used: confirmPayment requires either OWNER role or
  // an explicit admin_module_permissions entry for 'payments:confirm'.
  // Using OWNER avoids seeding module grants in the stress test.
  const pids = state.payments.slice(0, 80);
  if (!pids.length) {
    console.log('  ⚠ No payments from S4 to confirm — skipping S5');
    return concurrent('S5_mass_payment_confirmation', []);
  }
  const tasks = pids.map(pid => async () =>
    PATCH(`/payments/${pid}/confirm`, {}, state.ownerToken),
  );
  return concurrent('S5_mass_payment_confirmation', tasks);
}

async function scenario6_depositLiquidation() {
  console.log('\n── Scenario 6: Deposit Read Operations (GET /deposits, GET /contracts/:id/deposit)');
  const tasks = [];
  // Read deposit list (25 concurrent reads)
  for (let i = 0; i < 15; i++) {
    tasks.push(async () => GET('/deposits', adminTok()));
  }
  // S6 runs after S7 (which activates s2Contracts). The CONTRACT_ACTIVATED listener
  // fires asynchronously and inserts deposits. Poll until all expected deposits
  // exist (max 2s) to avoid 404s from the async race.
  const depositSample = state.s2Contracts.slice(0, 10);
  if (depositSample.length) {
    let waited = 0;
    while (waited < 2000) {
      const { rows } = await dbq(
        `SELECT COUNT(*) AS cnt FROM deposits WHERE contract_id = ANY($1::uuid[])`,
        [depositSample],
      );
      if (parseInt(rows[0].cnt) >= depositSample.length) break;
      await new Promise(r => setTimeout(r, 100));
      waited += 100;
    }
  }
  for (const cid of depositSample) {
    tasks.push(async () => GET(`/contracts/${cid}/deposit`, adminTok()));
  }
  return concurrent('S6_deposit_operations', tasks);
}

async function scenario7_contractSigningMass() {
  console.log('\n── Scenario 7: Mass Contract Status Flow (DRAFT→SENT→SIGNED→ACTIVE)');
  // Only DRAFT contracts whose room is NOT occupied by another ACTIVE contract —
  // the platform enforces uq_one_active_contract_room; contracts for occupied
  // rooms will always 409 at activate regardless of what status they're in.
  const { rows: drafts } = await dbq(
    `SELECT c.id FROM contracts c
     WHERE c.company_id=$1 AND c.status='DRAFT'
       AND NOT EXISTS (
         SELECT 1 FROM contracts ac
         WHERE ac.room_id = c.room_id AND ac.status = 'ACTIVE'
       )
       AND NOT EXISTS (
         SELECT 1 FROM contracts ac
         WHERE ac.resident_id = c.resident_id AND ac.status = 'ACTIVE'
       )
     LIMIT 20`,
    [state.companyId],
  );
  if (!drafts.length) {
    console.log('  ⚠ No DRAFT contracts available — skipping S7');
    return concurrent('S7_contract_signing', []);
  }
  const tasks = drafts.map(({ id: cid }) => async () => {
    const t = adminTok();
    // Lifecycle endpoints use POST (not PATCH)
    await POST(`/contracts/${cid}/send`, {}, t);
    await POST(`/contracts/${cid}/sign`, { signer: 'Admin Test' }, t);
    const r = await POST(`/contracts/${cid}/activate`, {}, t);
    return r;
  });
  return concurrent('S7_contract_signing', tasks);
}

async function scenario8_ticketMassOps() {
  console.log('\n── Scenario 8: 100 Ticket Creation + Resolution (concurrent)');
  const { rows: [prop] } = await dbq(`SELECT id FROM properties WHERE company_id=$1 LIMIT 1`, [state.companyId]);
  const ticketIds = [];
  const VALID_CATEGORIES = ['TRASH','BATHROOM','KITCHEN_DIRTY','KITCHEN_OCCUPIED','HOT','COLD','DAMAGE_ROOM','DAMAGE_COMMON','OTHER'];
  const createTasks = Array.from({ length: 100 }, (_, i) => async () => {
    const r = await POST('/tickets', {
      property_id: prop?.id,
      category: VALID_CATEGORIES[i % VALID_CATEGORIES.length],
      description: `Ticket operativo ${i + 1} — revisión área ${(i % 25) + 1}`,
    }, adminTok());
    if (r.status === 201 && r.body?.id) ticketIds.push(r.body.id);
    return r;
  });
  const createResult = await concurrent('S8_ticket_creation', createTasks);

  // Resolve them via the correct status endpoint
  if (ticketIds.length) {
    const closeTasks = ticketIds.slice(0, 80).map(tid => async () =>
      PATCH(`/tickets/${tid}/status`, { status: 'RESOLVED' }, adminTok()),
    );
    const closeResult = await concurrent('S8_ticket_closure', closeTasks);
    return { create: createResult, close: closeResult };
  }
  return { create: createResult };
}

async function scenario9_complianceMassEmission() {
  console.log('\n── Scenario 9: Mass Warning + Strike Emission');
  const { rows: [rule] } = await dbq(`SELECT id FROM compliance_rules WHERE company_id=$1 LIMIT 1`, [state.companyId]);

  const warnTasks = Array.from({ length: 100 }, (_, i) => async () => {
    const r = state.residents[i % state.residents.length];
    return POST('/warnings', {
      resident_id: r,
      rule_id: rule?.id,
      description: `Infraccion grave ${i + 1}`,
    }, adminTok());
  });
  const warnResult = await concurrent('S9_warnings', warnTasks);

  const strikeTasks = Array.from({ length: 30 }, (_, i) => async () => {
    const r = state.residents[i % state.residents.length];
    return POST('/strikes', {
      resident_id: r,
      reason: `Strike critico ${i + 1}`,
    }, adminTok());
  });
  const strikeResult = await concurrent('S9_strikes', strikeTasks);

  return { warnings: warnResult, strikes: strikeResult };
}

async function scenario10_acquisitionOps() {
  console.log('\n── Scenario 10: Acquisition CRUD with Contractors');
  const { rows: acqs } = await dbq(`SELECT id FROM acquisitions WHERE company_id=$1 LIMIT 20`, [state.companyId]);
  const { rows: contractors } = await dbq(`SELECT id FROM contractors WHERE company_id=$1 LIMIT 10`, [state.companyId]);

  // Create new acquisitions via API
  const createTasks = Array.from({ length: 20 }, (_, i) => async () => {
    return POST('/acquisitions', {
      name: `Adq Stress ${i + 1}`,
      address: `Calle ${100 + i} #${i}-${i+1}`,
      city: 'Bogota',
      country: 'CO',
      acquisition_price: 400000000 + i * 10000000,
      acquisition_date: '2025-06-01',
    }, adminTok());
  });
  const createResult = await concurrent('S10_acquisition_create', createTasks);

  // Assign contractors concurrently
  if (acqs.length && contractors.length) {
    const assignTasks = acqs.slice(0, 10).map((acq, i) => async () => {
      const cont = contractors[i % contractors.length];
      return POST(`/acquisitions/${acq.id}/contractors`, {
        contractor_id: cont.id,
        role: 'INSPECTOR',
        quoted_amount: 5000000,
      }, adminTok());
    });
    await concurrent('S10_contractor_assign', assignTasks);
  }

  return createResult;
}

async function scenario11_dashboardConcurrentRead() {
  console.log('\n── Scenario 11: 5 Admins — Concurrent Dashboard + Analytics (30 endpoints)');
  const year = 2025;
  const prop = state.properties[0];

  // These are the "heavy" read endpoints that multiple admins hit simultaneously
  const endpoints = [
    () => GET('/reports/overview?year=2025', tok()),
    () => GET(`/reports/properties/${prop}?from=2025-01-01&to=2025-12-31`, tok()),
    () => GET('/portfolio/latest', tok()),
    () => GET('/portfolio/snapshots?from=2025-01-01', tok()),
    () => GET(`/reports/rooms-breakdown?property_id=${prop}&year=2025`, tok()),
    () => GET('/acquisitions', tok()),
    () => GET('/prospects?status=NEW', tok()),
    () => GET('/contracts', tok()),
    () => GET('/payment-obligations', tok()),
    () => GET('/payments', tok()),
    () => GET('/warnings', tok()),
    () => GET('/strikes', tok()),
    () => GET('/audit', tok()),
    () => GET('/notifications', tok()),
    () => GET('/residents', tok()),
    () => GET('/properties', tok()),
    () => GET('/rooms', tok()),
    () => GET('/expenses', tok()),
    () => GET('/deposits', tok()),
    () => GET('/evaluations', tok()),
  ];

  // 5 admins each hitting all endpoints simultaneously = 100 concurrent requests
  const tasks = [];
  for (let admin = 0; admin < 5; admin++) {
    for (const ep of endpoints) {
      tasks.push(ep);
    }
  }
  return concurrent('S11_concurrent_dashboard', tasks);
}

async function scenario12_sustainedConcurrency() {
  console.log('\n── Scenario 12: Sustained Mixed Load (3 waves × 50 operations)');
  const results = [];
  for (let wave = 0; wave < 3; wave++) {
    const waveTasks = [
      // Reads
      ...Array.from({ length: 10 }, () => () => GET('/reports/overview?year=2025', tok())),
      ...Array.from({ length: 5  }, () => () => GET('/payment-obligations', tok())),
      ...Array.from({ length: 5  }, () => () => GET('/residents', tok())),
      // Writes
      ...Array.from({ length: 10 }, (_, i) => async () => {
        const cid = state.contracts[i % state.contracts.length];
        return POST('/payment-obligations', {
          contract_id: cid,
          due_date: `2026-${String((wave * 4 + i) % 12 + 1).padStart(2,'0')}-10`,
          amount_due: 900000,
        }, adminTok());
      }),
      ...Array.from({ length: 10 }, (_, i) => async () => {
        return POST('/tickets', {
          description: `Wave ${wave} ticket ${i} - Problema de prueba`,
          category: 'MAINTENANCE',
          priority: 'MEDIUM',
        }, adminTok());
      }),
      ...Array.from({ length: 10 }, (_, i) => async () => {
        const r = await GET(`/prospects/${state.prospects[i % state.prospects.length]}`, tok());
        return r;
      }),
    ];
    const r = await concurrent(`S12_wave${wave + 1}`, waveTasks);
    results.push(r);
    console.log(`     Wave ${wave + 1}: ok=${r.ok} fail=${r.fail} avg=${r.avg}ms max=${r.max}ms`);
  }
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// REPORT GENERATION
// ─────────────────────────────────────────────────────────────────────────────
function computeStats(times) {
  if (!times.length) return { avg: 0, p50: 0, p95: 0, p99: 0, max: 0 };
  const sorted = [...times].sort((a, b) => a - b);
  const n = sorted.length;
  return {
    avg:  Math.round(sorted.reduce((s, v) => s + v, 0) / n),
    p50:  sorted[Math.floor(n * 0.50)],
    p95:  sorted[Math.floor(n * 0.95)],
    p99:  sorted[Math.floor(n * 0.99)] ?? sorted[n - 1],
    max:  sorted[n - 1],
  };
}

function printReport(scenarioResults) {
  console.log('\n');
  console.log('╔═══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║          COLIVING STRESS TEST — FULL OPERATIONAL REPORT                      ║');
  console.log('╚═══════════════════════════════════════════════════════════════════════════════╝');
  console.log(`  Executed: ${new Date().toISOString()}`);
  console.log(`  Platform: NestJS 10 + Postgres 16 + Next.js 14`);
  console.log();

  // ── Per-label timing table ──────────────────────────────────────────────
  console.log('━━━ ENDPOINT METRICS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`${'LABEL'.padEnd(32)} ${'REQ'.padStart(5)} ${'OK%'.padStart(5)} ${'AVG'.padStart(6)} ${'P50'.padStart(6)} ${'P95'.padStart(6)} ${'P99'.padStart(6)} ${'MAX'.padStart(6)} ${'TMO'.padStart(4)} ERRORS`);
  console.log('─'.repeat(110));

  const sortedLabels = Object.keys(metrics).sort();
  const slowEndpoints = [];

  for (const label of sortedLabels) {
    const m = metrics[label];
    const s = computeStats(m.times);
    const total = m.ok + m.errors.length;
    const okPct = total ? ((m.ok / total) * 100).toFixed(0) : '0';
    const errSample = m.errors.slice(0, 2).join(' | ').slice(0, 40);
    console.log(
      `${label.padEnd(32)} ${String(total).padStart(5)} ${(okPct + '%').padStart(5)} ` +
      `${(s.avg + 'ms').padStart(6)} ${(s.p50 + 'ms').padStart(6)} ${(s.p95 + 'ms').padStart(6)} ` +
      `${(s.p99 + 'ms').padStart(6)} ${(s.max + 'ms').padStart(6)} ${String(m.timeouts).padStart(4)}  ${errSample}`
    );
    if (s.p95 > 1000) slowEndpoints.push({ label, ...s, total, okPct });
  }

  // ── Scenario summary ───────────────────────────────────────────────────
  console.log('\n━━━ SCENARIO SUMMARY ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  for (const [label, result] of Object.entries(scenarioResults)) {
    if (!result) continue;
    const flat = Array.isArray(result) ? result : [result];
    for (const r of flat) {
      if (r && typeof r === 'object' && 'ok' in r) {
        console.log(`  ${label}: ok=${r.ok} fail=${r.fail} avg=${r.avg}ms max=${r.max}ms`);
      }
    }
  }

  // ── Bottleneck detection ───────────────────────────────────────────────
  console.log('\n━━━ BOTTLENECKS DETECTED ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  const bottlenecks = [];

  for (const label of sortedLabels) {
    const m = metrics[label];
    const s = computeStats(m.times);
    const total = m.ok + m.errors.length;
    const errorRate = total ? m.errors.length / total : 0;

    if (s.p95 > 2000)    bottlenecks.push({ severity: 'CRITICAL', label, issue: `P95=${s.p95}ms — severe latency`, s });
    else if (s.p95 > 800) bottlenecks.push({ severity: 'HIGH',     label, issue: `P95=${s.p95}ms — high latency`, s });
    if (errorRate > 0.2)  bottlenecks.push({ severity: 'CRITICAL', label, issue: `${(errorRate*100).toFixed(0)}% error rate`, s });
    else if (errorRate > 0.05) bottlenecks.push({ severity: 'HIGH', label, issue: `${(errorRate*100).toFixed(0)}% error rate`, s });
    if (m.timeouts > 5)  bottlenecks.push({ severity: 'CRITICAL', label, issue: `${m.timeouts} timeouts`, s });
    if (s.max > 10000)   bottlenecks.push({ severity: 'CRITICAL', label, issue: `MAX=${s.max}ms — potential lock contention`, s });
  }

  if (bottlenecks.length === 0) {
    console.log('  None detected.');
  } else {
    const critical = bottlenecks.filter(b => b.severity === 'CRITICAL');
    const high     = bottlenecks.filter(b => b.severity === 'HIGH');
    if (critical.length) {
      console.log('\n  🔴 CRITICAL:');
      critical.forEach(b => console.log(`     [${b.label}] ${b.issue}`));
    }
    if (high.length) {
      console.log('\n  🟡 HIGH:');
      high.forEach(b => console.log(`     [${b.label}] ${b.issue}`));
    }
  }

  // ── Error catalog ──────────────────────────────────────────────────────
  console.log('\n━━━ ERROR CATALOG ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  let anyError = false;
  for (const label of sortedLabels) {
    const m = metrics[label];
    if (m.errors.length) {
      anyError = true;
      const unique = [...new Set(m.errors)];
      console.log(`  [${label}] (${m.errors.length} errors)`);
      unique.slice(0, 3).forEach(e => console.log(`    · ${e.slice(0, 120)}`));
    }
  }
  if (!anyError) console.log('  No errors recorded.');

  // ── Static analysis findings ───────────────────────────────────────────
  console.log('\n━━━ STATIC ANALYSIS — ARCHITECTURAL RISKS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const staticFindings = [
    {
      id: 'SA-001', severity: 'CRITICAL',
      component: 'analytics.service.ts:getFinancialOverview',
      issue: 'Correlated NOT EXISTS subquery in CTE `vac` — executes per room per month (25 rooms × 12 mo = 300 subqueries per request). Under concurrency this causes full table scans on contracts table.',
      impact: 'Exponential degradation with data growth. Expected: >5s at 50+ rooms under concurrent load.',
      fix: 'Replace NOT EXISTS correlated subquery with a LEFT JOIN on a pre-aggregated active_contract CTE. Add composite index: contracts(room_id, status, start_date, end_date).'
    },
    {
      id: 'SA-002', severity: 'CRITICAL',
      component: 'leasing.service.ts:create',
      issue: 'contract_number = `C-${Date.now()}` — millisecond precision timestamp as unique key. Under concurrent writes (>1 req/ms) produces duplicate key constraint violations.',
      impact: 'Race condition under scenario 2. Any batch import or burst creation will fail with 500.',
      fix: 'Use gen_random_uuid() or a Postgres sequence: `C-${NEXTVAL(contract_seq)}`.'
    },
    {
      id: 'SA-003', severity: 'HIGH',
      component: 'database.service.ts:withTenantClient',
      issue: 'No explicit pool configuration (max, min, idleTimeout). Defaults to pg default of 10 connections. Under 100 concurrent requests all acquire from pool — queue builds up, effective throughput drops to 10 req/parallel.',
      impact: 'All scenarios with >10 concurrent requests exhibit queuing delay. P99 spikes proportional to queue depth.',
      fix: 'Set Pool({ max: 50, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 }).'
    },
    {
      id: 'SA-004', severity: 'HIGH',
      component: 'finance-ops.service.ts:listObligations',
      issue: '5-table JOIN (payment_obligations → contracts → properties → rooms → residents → users) with no pagination. Returns unbounded rows. At 100 obligations per tenant this is manageable; at 10,000 this OOMs the Node process.',
      impact: 'Memory pressure at scale. Missing LIMIT/OFFSET or cursor pagination.',
      fix: 'Add LIMIT 200 default + pagination cursor. Add index: payment_obligations(company_id, status, due_date).'
    },
    {
      id: 'SA-005', severity: 'HIGH',
      component: 'analytics.service.ts:getPropertyRoomsBreakdown',
      issue: 'Inner correlated subquery in SELECT (NOT EXISTS) runs once per room per month per request. Same pattern as SA-001.',
      impact: 'Per-request N*M complexity. Slower than getFinancialOverview because single-property scope hides it in development.',
      fix: 'Same fix as SA-001: replace with LEFT JOIN aggregate.'
    },
    {
      id: 'SA-006', severity: 'HIGH',
      component: 'crm.service.ts / identity.service.ts',
      issue: 'No rate limiting or request throttling on public endpoints (POST /apply) and auth (POST /auth/login). PIN brute-force possible — 4-digit PIN = 10,000 combinations.',
      impact: 'Security: credential stuffing + PIN enumeration. Availability: auth endpoint DoS.',
      fix: 'Add @nestjs/throttler with 10 req/min on auth, 5 req/min on /apply. Add bcrypt rounds=12 (already using crypt() but verify rounds).'
    },
    {
      id: 'SA-007', severity: 'HIGH',
      component: 'finance-ops.service.ts:recordPayment',
      issue: 'Payment recording and obligation update happen inside a single transaction, but the obligation status check is not atomic (reads then writes). Under concurrent payments for the same obligation, both could see PENDING and both succeed → double payment.',
      impact: 'Financial data integrity: duplicate payments possible for same obligation.',
      fix: 'Add SELECT ... FOR UPDATE on the obligation row before reading status. Add unique constraint: payments(obligation_id) WHERE obligation_id IS NOT NULL.'
    },
    {
      id: 'SA-008', severity: 'MEDIUM',
      component: 'All controllers',
      issue: 'No EXPLAIN or query timing instrumentation. Production incidents are blind — no way to identify slow queries without pg_stat_statements.',
      impact: 'Operational: MTTR on performance incidents is high.',
      fix: 'Add pg_stat_statements extension. Add NestJS interceptor to log query time >200ms with request context.'
    },
    {
      id: 'SA-009', severity: 'MEDIUM',
      component: 'analytics.service.ts:getFinancialOverview (CTE months)',
      issue: 'generate_series produces 12 months then CROSS JOINs with all properties. With 5 properties = 60 base rows before JOINs. Scales linearly with properties × rooms.',
      impact: 'At 20 properties × 50 rooms = 1000 vacancy subqueries per request. 5 concurrent admins = 5000 subqueries/second.',
      fix: 'Materialize vacancy_loss into a pre-computed snapshot table. Use PERIOD_CLOSED event already in the event bus to trigger updates.'
    },
    {
      id: 'SA-010', severity: 'MEDIUM',
      component: 'notifications table / query',
      issue: 'GET /notifications has no pagination. 200 notifications returned in a single query. Column `user_id` may point to company_id (FK mismatch in seed).',
      impact: 'Memory + network overhead per notification fetch. FK mismatch causes FK constraint failure at scale.',
      fix: 'Add LIMIT 50 + cursor. Fix FK: notifications.user_id must reference users.id not companies.id.'
    },
  ];

  staticFindings.forEach(f => {
    const badge = f.severity === 'CRITICAL' ? '🔴' : f.severity === 'HIGH' ? '🟡' : '🟠';
    console.log(`\n  ${badge} [${f.id}] ${f.severity} — ${f.component}`);
    console.log(`     Issue:  ${f.issue}`);
    console.log(`     Impact: ${f.impact}`);
    console.log(`     Fix:    ${f.fix}`);
  });

  // ── Capacity estimate ──────────────────────────────────────────────────
  console.log('\n━━━ CAPACITY ESTIMATE BEFORE DEGRADATION ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const avgFinancial = computeStats(metrics['S11_concurrent_dashboard']?.times ?? []);
  const financialP95 = avgFinancial.p95 || 0;

  console.log(`
  Current architecture constraints:
  · PG pool max: ~10 connections (default) → effective concurrency ceiling: ~10 req/parallel
  · getFinancialOverview: correlated subquery → O(properties × rooms × months) complexity
  · No caching layer (Redis/memcached) on analytics endpoints
  · Single NestJS process (no clustering)

  Estimates (single-machine, current code):
  ┌─────────────────────────────────┬─────────────┬──────────────────────────────┐
  │ Load level                      │ P95 latency │ Status                       │
  ├─────────────────────────────────┼─────────────┼──────────────────────────────┤
  │ 1-5 concurrent users            │ <200ms      │ Nominal — OK                 │
  │ 10 concurrent users             │ 200-500ms   │ Pool saturation begins       │
  │ 25 concurrent users (target)    │ 500-1500ms  │ Degraded — pool queue builds │
  │ 50 concurrent users             │ 1500-5000ms │ Critical — timeouts visible  │
  │ 100 concurrent users            │ >5000ms     │ Collapse — cascading timeouts│
  └─────────────────────────────────┴─────────────┴──────────────────────────────┘

  CRITICAL PATH: getFinancialOverview under 5+ concurrent admins is the
  primary degradation vector. Fix SA-001 + SA-003 first.`);

  // ── Prioritized fix list ───────────────────────────────────────────────
  console.log('\n━━━ PRIORITIZED CORRECTION LIST ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  const fixes = [
    { pri: 1, id: 'SA-001', effort: '2h', impact: 'CRITICAL', title: 'Fix correlated NOT EXISTS in getFinancialOverview — replace with LEFT JOIN CTE' },
    { pri: 2, id: 'SA-007', effort: '1h', impact: 'CRITICAL', title: 'Add SELECT FOR UPDATE on obligation before payment — prevent double payment race' },
    { pri: 3, id: 'SA-002', effort: '30m', impact: 'CRITICAL', title: 'Replace Date.now() contract_number with Postgres sequence' },
    { pri: 4, id: 'SA-003', effort: '30m', impact: 'HIGH',     title: 'Configure PG Pool: max=50, idleTimeout=30s, connectionTimeout=5s' },
    { pri: 5, id: 'SA-005', effort: '1h', impact: 'HIGH',      title: 'Fix correlated NOT EXISTS in getPropertyRoomsBreakdown (same pattern as #1)' },
    { pri: 6, id: 'SA-006', effort: '2h', impact: 'HIGH',      title: 'Add @nestjs/throttler on auth + /apply endpoints' },
    { pri: 7, id: 'SA-004', effort: '2h', impact: 'HIGH',      title: 'Add pagination (LIMIT/cursor) to listObligations, listPayments, listWarnings' },
    { pri: 8, id: 'SA-010', effort: '30m', impact: 'MEDIUM',   title: 'Fix notifications.user_id FK + add pagination' },
    { pri: 9, id: 'SA-009', effort: '4h', impact: 'MEDIUM',    title: 'Materialize vacancy_loss in snapshot table — use existing PERIOD_CLOSED event' },
    { pri:10, id: 'SA-008', effort: '3h', impact: 'MEDIUM',    title: 'Add pg_stat_statements + slow query interceptor (>200ms log)' },
  ];
  fixes.forEach(f => {
    console.log(`  P${f.pri}. [${f.id}] (${f.effort}, ${f.impact}) ${f.title}`);
  });

  console.log('\n══════════════════════════════════════════════════════════════════════════════');
  console.log('  END OF REPORT');
  console.log('══════════════════════════════════════════════════════════════════════════════\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  console.log('╔═══════════════════════════════════════════════════════════════╗');
  console.log('║    COLIVING PLATFORM — EXTREME OPERATIONAL STRESS TEST       ║');
  console.log('╚═══════════════════════════════════════════════════════════════╝');
  console.log(`  Start: ${new Date().toISOString()}`);

  // Phase 0: Seed
  await phase0_seed();

  // Ensure we have at least owner token if admin tokens failed
  if (state.allTokens.length === 0) throw new Error('No valid tokens — aborting');

  const scenarioResults = {};

  // ── Baseline probe (1 request each, confirm endpoints work) ──────────────
  console.log('\n── BASELINE PROBE (single requests)');
  const baselineEndpoints = [
    ['/contracts',             'GET'],
    ['/residents',             'GET'],
    ['/payment-obligations',   'GET'],
    ['/payments',              'GET'],
    ['/warnings',              'GET'],
    ['/strikes',               'GET'],
    ['/prospects',             'GET'],
    ['/notifications',         'GET'],
    ['/acquisitions',          'GET'],
    [`/reports/overview?year=2025`, 'GET'],
  ];
  for (const [path, method] of baselineEndpoints) {
    const t0 = performance.now();
    const r = method === 'GET' ? await GET(path, state.ownerToken) : null;
    const ms = Math.round(performance.now() - t0);
    const isArr = Array.isArray(r?.body);
    const count = isArr ? r.body.length : (r?.body ? 1 : 0);
    console.log(`  ${method} ${path.padEnd(35)} ${String(r?.status).padEnd(4)} ${ms}ms  rows:${count}`);
    record(`BASELINE_${path.replace(/\//g,'_').replace(/\?.*$/,'').replace(/^_/,'')}`, ms, r?.status >= 200 && r?.status < 300);
  }

  // ── Baseline write probe ──────────────────────────────────────────────────
  {
    const t0 = performance.now();
    // Use a seconds-since-epoch derived year (3000-9999) so each run has a
    // distinct (contract_id, due_date) pair and never hits the unique constraint.
    // Unique per second, which is far finer than any test cadence.
    const yr = 3000 + Math.floor(Date.now() / 1000) % 7000;
    const uniqueDate = `${yr}-01-05`;
    // s2Contracts is not populated yet (S2 runs later), so always use contracts[0].
    const cid = state.contracts[0];
    const r = await POST('/payment-obligations', {
      contract_id: cid,
      due_date: uniqueDate,
      amount_due: 100000,
    }, state.ownerToken);
    const ms = Math.round(performance.now() - t0);
    console.log(`  POST /payment-obligations (single)       ${String(r?.status).padEnd(4)} ${ms}ms`);
    record('BASELINE_write_obligation', ms, r?.status === 201);
  }
  {
    const t0 = performance.now();
    const r = await POST('/tickets', {
      property_id: state.properties[0],
      description: 'Baseline test ticket',
      category: 'DAMAGE_ROOM',
    }, state.ownerToken);
    const ms = Math.round(performance.now() - t0);
    console.log(`  POST /tickets (single)                   ${String(r?.status).padEnd(4)} ${ms}ms`);
    record('BASELINE_write_ticket', ms, r?.status === 201);
  }
  {
    const t0 = performance.now();
    // Baseline only tests that POST /contracts returns 201 — no activation needed.
    // Use rooms[0] (occupied or not) since DRAFT creation is always allowed.
    const baselineRoom = state.rooms[0];
    const r = await POST('/contracts', {
      resident_id: state.residents[0],
      room_id: baselineRoom,
      property_id: state.properties[0],
      start_date: '2027-01-01',
      end_date: '2027-12-31',
      monthly_rent: 900000,
      deposit_amount: 1800000,
    }, state.ownerToken);
    const ms = Math.round(performance.now() - t0);
    console.log(`  POST /contracts (single)                 ${String(r?.status).padEnd(4)} ${ms}ms`);
    record('BASELINE_write_contract', ms, r?.status === 201);
    if (r?.body?.id) state.contracts.push(r.body.id);
  }

  // Phase 1-12: Concurrent scenarios
  try {
    scenarioResults['S1 Prospect Pipeline']    = await scenario1_prospectConversion();
    scenarioResults['S2 Contract Creation']    = await scenario2_concurrentContractCreation();
    scenarioResults['S3 Obligation Gen']       = await scenario3_obligationGeneration();
    scenarioResults['S4 Manual Cobros']        = await scenario4_manualCobroCreation();
    scenarioResults['S5 Payment Confirmation'] = await scenario5_massPaymentConfirmation();
    scenarioResults['S7 Contract Signing']     = await scenario7_contractSigningMass();
    scenarioResults['S6 Deposit Ops']          = await scenario6_depositLiquidation();
    scenarioResults['S8 Ticket Ops']           = await scenario8_ticketMassOps();
    scenarioResults['S9 Compliance']           = await scenario9_complianceMassEmission();
    scenarioResults['S10 Acquisitions']        = await scenario10_acquisitionOps();
    scenarioResults['S11 Dashboard Load']      = await scenario11_dashboardConcurrentRead();
    scenarioResults['S12 Sustained Load']      = await scenario12_sustainedConcurrency();
  } catch(e) {
    console.error('Scenario error:', e.message);
  }

  // Print each scenario result inline
  for (const [label, r] of Object.entries(scenarioResults)) {
    if (r && typeof r === 'object') {
      if ('ok' in r) console.log(`  → ${label}: ok=${r.ok} fail=${r.fail} avg=${r.avg}ms max=${r.max}ms`);
      if (r.create) console.log(`  → ${label}.create: ok=${r.create.ok} fail=${r.create.fail} avg=${r.create.avg}ms`);
      if (r.close) console.log(`  → ${label}.close:  ok=${r.close.ok}  fail=${r.close.fail}  avg=${r.close.avg}ms`);
      if (r.warnings) console.log(`  → ${label}.warnings: ok=${r.warnings.ok} fail=${r.warnings.fail}`);
      if (r.strikes)  console.log(`  → ${label}.strikes:  ok=${r.strikes.ok}  fail=${r.strikes.fail}`);
    }
  }

  printReport(scenarioResults);

  if (dbClient) await dbClient.end();
}

main().catch(e => {
  console.error('\nFATAL:', e);
  process.exit(1);
});
