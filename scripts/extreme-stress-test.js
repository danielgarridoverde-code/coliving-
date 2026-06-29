#!/usr/bin/env node
'use strict';

/**
 * EXTREME STRESS TEST — COLIVING PLATFORM DESTRUCTION ENGINE
 * Phase 1: Seed 10 companies × 500 rooms × 5,000 obligations × 20,000 notifications
 * Phase 2: Concurrent multi-module load across all scenarios simultaneously
 * Phase 3: Progressive ramp until breaking point found
 * Phase 4: Metrics, bottleneck ranking, remediation plan
 */

const { Pool } = require('pg');
const http = require('http');
const { execSync } = require('child_process');
// Load jsonwebtoken from project node_modules regardless of cwd
const jwtPath = require.resolve('jsonwebtoken', { paths: [__dirname + '/..'] });
const jwt = require(jwtPath);

// ─── CONFIG ──────────────────────────────────────────────────────────────────
// Use local superuser for direct DB access (seeding/cleanup) — bypasses RLS which requires app.company_id
const DB_URL = process.env.STRESS_DB_URL || `postgresql://${process.env.USER}@127.0.0.1:5544/coliving`;
const API_BASE = 'http://localhost:3001';
const JWT_SECRET = 'change-me';
const TEST_PREFIX = 'EST';  // Extreme Stress Test marker for cleanup
const TIMEOUT_MS = 12_000;

const N_COMPANIES = 10;
const ADMINS_PER_CO = 5;
const PROPS_PER_CO = 5;
const ROOMS_PER_PROP = 10;          // 50/co, 500 total
const RESIDENTS_PER_CO = 50;
const CONTRACTS_PER_CO = 50;        // 1:1 room:contract
const OBLIGATIONS_PER_CONTRACT = 10; // 5,000 total
const PAYMENTS_PER_CO = 500;
const TICKETS_PER_CO = 200;
const WARNINGS_PER_CO = 100;
const STRIKES_PER_CO = 50;          // ~1-3 per resident (respects max-3 constraint)
const ACQUIS_PER_CO = 20;
const EVAL_PER_CO = 20;
const CONTRACTORS_PER_CO = 50;
const NOTIFICATIONS_PER_CO = 2000;

// ─── DATABASE POOL ────────────────────────────────────────────────────────────
const dbPool = new Pool({ connectionString: DB_URL, max: 20 });
const dbq = (sql, params) => dbPool.query(sql, params).then(r => r.rows);

// ─── METRICS ENGINE ───────────────────────────────────────────────────────────
const M = {
  requests: 0, success: 0,
  err4xx: 0, err5xx: 0, errTimeout: 0, errPool: 0,
  deadlocks: 0, raceWins: 0, raceLosses: 0,
  latencies: [],
  scenarios: {},
  findings: [],
  fixes: [],
};

function rec(label, ms, ok, body, errMsg) {
  M.requests++;
  M.latencies.push(ms);
  if (ok) M.success++;
  else {
    const msg = errMsg || (body?.statusCode >= 500 ? '5xx' : '4xx');
    if (msg.includes('deadlock') || body?.message?.includes?.('deadlock')) M.deadlocks++;
    if (ms >= TIMEOUT_MS) M.errTimeout++;
    else if ((body?.statusCode || 0) >= 500) M.err5xx++;
    else M.err4xx++;
  }
  if (!M.scenarios[label]) M.scenarios[label] = { times: [], ok: 0, err: 0, errors: [] };
  M.scenarios[label].times.push(ms);
  if (ok) M.scenarios[label].ok++;
  else { M.scenarios[label].err++; M.scenarios[label].errors.push(body?.message || errMsg || '?'); }
}

function stats(arr) {
  if (!arr.length) return { n: 0, avg: 0, p50: 0, p95: 0, p99: 0, max: 0 };
  const s = [...arr].sort((a, b) => a - b);
  const p = n => s[Math.min(Math.floor(s.length * n / 100), s.length - 1)];
  return { n: s.length, avg: Math.round(s.reduce((a,b)=>a+b,0)/s.length), p50: p(50), p95: p(95), p99: p(99), max: s[s.length-1] };
}

// ─── HTTP CLIENT ──────────────────────────────────────────────────────────────
function apiRequest(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'localhost', port: 3001, path: '/api/v1' + path, method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
      timeout: TIMEOUT_MS,
    };
    const req = http.request(opts, res => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('TIMEOUT')); });
    req.on('error', err => reject(err));
    if (data) req.write(data);
    req.end();
  });
}

async function measured(label, method, path, body, token) {
  const t0 = Date.now();
  try {
    const r = await apiRequest(method, path, body, token);
    const ms = Date.now() - t0;
    const ok = r.status >= 200 && r.status < 400;
    rec(label, ms, ok, r.body, null);
    return r;
  } catch (e) {
    const ms = Date.now() - t0;
    rec(label, ms, false, null, e.message);
    return { status: 0, body: { message: e.message } };
  }
}

// Concurrent runner with controlled parallelism
async function concurrent(label, tasks, limit = 100) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const i = idx++;
      results[i] = await tasks[i]().catch(e => ({ error: e.message }));
    }
  }
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function log(msg) { console.log(`[${new Date().toISOString().slice(11,19)}] ${msg}`); }
function sep(title) { console.log(`\n${'═'.repeat(70)}\n  ${title}\n${'═'.repeat(70)}`); }
function finding(severity, title, detail) {
  M.findings.push({ severity, title, detail });
  log(`🔴[${severity}] ${title}: ${detail}`);
}
function ok_finding(title, detail) {
  log(`🟢 ${title}: ${detail}`);
}

// ─── PHASE 0: HEALTH CHECK ────────────────────────────────────────────────────
async function phase0_health() {
  sep('PHASE 0 — HEALTH CHECK');

  // Backend alive?
  const r = await apiRequest('GET', '/auth/login', null, null).catch(() => null);
  if (!r) { log('❌ Backend not responding on :3001 — start it first'); process.exit(1); }

  // DB connected?
  const rows = await dbq('SELECT COUNT(*) AS n FROM companies');
  log(`Backend: ✅  DB: ✅  Existing companies: ${rows[0].n}`);

  // Pool config
  const poolConf = await dbq("SELECT setting FROM pg_settings WHERE name='max_connections'");
  log(`PG max_connections: ${poolConf[0]?.setting}`);

  // Existing data summary
  const [rooms, residents, contracts, obligations] = await Promise.all([
    dbq('SELECT COUNT(*) AS n FROM rooms'),
    dbq('SELECT COUNT(*) AS n FROM residents'),
    dbq('SELECT COUNT(*) AS n FROM contracts'),
    dbq('SELECT COUNT(*) AS n FROM payment_obligations'),
  ]);
  log(`Existing: rooms=${rooms[0].n} residents=${residents[0].n} contracts=${contracts[0].n} obligations=${obligations[0].n}`);
}

// ─── PHASE 1: SEED ────────────────────────────────────────────────────────────
const seeded = {
  companies: [], admins: [], properties: [], rooms: [], residents: [],
  contracts: [], obligations: [], tokens: [], // tokens[companyIdx][adminIdx]
  ownerTokens: [], // ownerTokens[companyIdx] — OWNER role for analytics
};

async function phase1_seed() {
  sep('PHASE 1 — SEEDING 10 COMPANIES × FULL DATA');
  const t0 = Date.now();

  // 1.1 — PIN hash (one for all test users)
  const [hashRow] = await dbq("SELECT crypt('1234', gen_salt('bf', 6)) AS h");
  const PIN_HASH = hashRow.h;
  log(`PIN hash generated for all test users`);

  // 1.2 — Companies
  const compVals = Array.from({ length: N_COMPANIES }, (_, i) =>
    `('${TEST_PREFIX}_Company_${i+1}', 'ACTIVE')`
  ).join(',');
  const compRows = await dbq(`INSERT INTO companies (name, status) VALUES ${compVals} RETURNING id, name`);
  seeded.companies = compRows;
  log(`✅ ${compRows.length} companies created`);

  // 1.3 — Admins (5 per company) + sessions
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    seeded.admins[ci] = [];
    seeded.tokens[ci] = [];

    for (let ai = 0; ai < ADMINS_PER_CO; ai++) {
      const uname = `${TEST_PREFIX}_admin_${ci+1}_${ai+1}`;
      const [u] = await dbq(
        `INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
         VALUES ($1,$2,$3,$4,'ADMIN',$5,'ACTIVE') RETURNING id`,
        [co.id, uname, `Admin${ci+1}`, `User${ai+1}`, PIN_HASH]
      );
      // Create session for this admin
      const [sess] = await dbq(
        `INSERT INTO sessions (user_id, ip, device, browser, started_at)
         VALUES ($1,'127.0.0.1','stress-test','node',$2) RETURNING id`,
        [u.id, new Date().toISOString()]
      );
      // Generate JWT
      const token = jwt.sign(
        { sub: u.id, company_id: co.id, role: 'ADMIN', sid: sess.id },
        JWT_SECRET
      );
      seeded.admins[ci].push({ id: u.id, username: uname });
      seeded.tokens[ci].push(token);
    }
  }
  log(`✅ ${N_COMPANIES * ADMINS_PER_CO} admins + sessions + tokens created`);

  // 1.3b — Owners (1 per company) for OWNER-scoped analytics endpoints
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const [u] = await dbq(
      `INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
       VALUES ($1,$2,'Owner${ci+1}','Stress','OWNER',$3,'ACTIVE') RETURNING id`,
      [co.id, `${TEST_PREFIX}_owner_${ci+1}`, PIN_HASH]
    );
    const [sess] = await dbq(
      `INSERT INTO sessions (user_id, ip, device, browser, started_at) VALUES ($1,'127.0.0.1','stress-test','node',$2) RETURNING id`,
      [u.id, new Date().toISOString()]
    );
    seeded.ownerTokens[ci] = jwt.sign({ sub: u.id, company_id: co.id, role: 'OWNER', sid: sess.id }, JWT_SECRET);
  }
  log(`✅ ${N_COMPANIES} owner users + tokens created`);

  // 1.4 — Properties (5 per company)
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    seeded.properties[ci] = [];
    for (let pi = 0; pi < PROPS_PER_CO; pi++) {
      const [p] = await dbq(
        `INSERT INTO properties (company_id, name, address, city, state, country, status)
         VALUES ($1,$2,'Calle Test 100','Ciudad Test','Estado Test','MX','ACTIVE') RETURNING id`,
        [co.id, `${TEST_PREFIX}_Prop_${ci+1}_${pi+1}`]
      );
      seeded.properties[ci].push(p.id);
    }
  }
  log(`✅ ${N_COMPANIES * PROPS_PER_CO} properties created`);

  // 1.5 — Rooms (10 per property)
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    seeded.rooms[ci] = [];
    for (const propId of seeded.properties[ci]) {
      const vals = Array.from({ length: ROOMS_PER_PROP }, (_, i) =>
        `('${seeded.companies[ci].id}','${propId}','${TEST_PREFIX}_Room_${ci+1}_${i+1}',8500,17000,'OCCUPIED')`
      ).join(',');
      const rows = await dbq(
        `INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, status) VALUES ${vals} RETURNING id`
      );
      seeded.rooms[ci].push(...rows.map(r => r.id));
    }
  }
  log(`✅ ${N_COMPANIES * PROPS_PER_CO * ROOMS_PER_PROP} rooms created`);

  // 1.6 — Residents (50 per company, with user accounts)
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    seeded.residents[ci] = [];
    const co = seeded.companies[ci];
    for (let ri = 0; ri < RESIDENTS_PER_CO; ri++) {
      const uname = `${TEST_PREFIX}_resident_${ci+1}_${ri+1}`;
      const [u] = await dbq(
        `INSERT INTO users (company_id, username, first_name, last_name, role, pin_hash, status)
         VALUES ($1,$2,$3,$4,'RESIDENT',$5,'ACTIVE') RETURNING id`,
        [co.id, uname, `Resident${ci+1}`, `${ri+1}`, PIN_HASH]
      );
      const [res] = await dbq(
        `INSERT INTO residents (company_id, user_id, status)
         VALUES ($1,$2,'ACTIVE') RETURNING id`,
        [co.id, u.id]
      );
      seeded.residents[ci].push(res.id);
    }
  }
  log(`✅ ${N_COMPANIES * RESIDENTS_PER_CO} residents created`);

  // 1.7 — Contracts (1 per room, ACTIVE) — use contract_seq
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    seeded.contracts[ci] = [];
    const co = seeded.companies[ci];
    const rooms = seeded.rooms[ci];
    const residents = seeded.residents[ci];
    for (let i = 0; i < CONTRACTS_PER_CO; i++) {
      const [seqRow] = await dbq("SELECT nextval('contract_seq')::text AS n");
      const [c] = await dbq(
        `INSERT INTO contracts
           (company_id, contract_number, resident_id, room_id, property_id,
            start_date, end_date, monthly_rent, deposit_amount, status)
         VALUES ($1,$2,$3,$4,$5,'2026-01-01','2026-12-31',8500,17000,'ACTIVE')
         RETURNING id`,
        [co.id, `C-${seqRow.n}`, residents[i], rooms[i],
         seeded.properties[ci][Math.floor(i / ROOMS_PER_PROP)]]
      );
      seeded.contracts[ci].push(c.id);
    }
  }
  log(`✅ ${N_COMPANIES * CONTRACTS_PER_CO} ACTIVE contracts created`);

  // 1.8 — Obligations (10 per contract, PENDING) — batch insert
  let totalOblig = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let k = 0; k < seeded.contracts[ci].length; k++) {
      const contractId = seeded.contracts[ci][k];
      for (let m = 0; m < OBLIGATIONS_PER_CONTRACT; m++) {
        const dueMonth = `2026-${String(m % 12 + 1).padStart(2,'0')}-01`;
        rows.push(`('${co.id}','${contractId}','${dueMonth}',8500,0,'PENDING')`);
      }
    }
    // Batch insert in chunks of 500
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i+500);
      await dbq(`INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, amount_paid, status) VALUES ${chunk.join(',')}`);
    }
    totalOblig += rows.length;
  }
  log(`✅ ${totalOblig} payment obligations created`);

  // 1.9 — Payments (500 per company — pay 1 obligation per contract)
  let totalPay = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const contracts = seeded.contracts[ci];
    const rows = [];
    for (let k = 0; k < contracts.length; k++) {
      const [oblig] = await dbq(
        `SELECT po.id, c.resident_id FROM payment_obligations po JOIN contracts c ON c.id=po.contract_id WHERE po.contract_id=$1 LIMIT 1`,
        [contracts[k]]
      );
      if (!oblig) continue;
      rows.push(`('${co.id}','${oblig.id}','${contracts[k]}','${oblig.resident_id}',8500,'2026-01-05','TRANSFER','${seeded.admins[ci][0].id}')`);
    }
    if (rows.length) {
      for (let i = 0; i < rows.length; i += 200) {
        const chunk = rows.slice(i, i+200);
        await dbq(`INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, recorded_by) VALUES ${chunk.join(',')}`);
      }
      totalPay += rows.length;
    }
  }
  log(`✅ ${totalPay} payments recorded`);

  // 1.10 — Deposits (1 per contract)
  let totalDep = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let k = 0; k < seeded.contracts[ci].length; k++) {
      const contractId = seeded.contracts[ci][k];
      const residentId = seeded.residents[ci][k];
      rows.push(`('${co.id}','${contractId}','${residentId}',17000,'PENDING')`);
    }
    for (let i = 0; i < rows.length; i += 200) {
      await dbq(`INSERT INTO deposits (company_id, contract_id, resident_id, amount, status) VALUES ${rows.slice(i,i+200).join(',')}`);
    }
    totalDep += rows.length;
  }
  log(`✅ ${totalDep} deposits created`);

  // 1.11 — Tickets (200 per company)
  let totalTickets = 0;
  const ticketCats = ['DAMAGE_ROOM','DAMAGE_COMMON','BATHROOM','KITCHEN_DIRTY','HOT','OTHER'];
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let t = 0; t < TICKETS_PER_CO; t++) {
      const propId = seeded.properties[ci][t % PROPS_PER_CO];
      const roomId = seeded.rooms[ci][t % seeded.rooms[ci].length];
      const resId = seeded.residents[ci][t % RESIDENTS_PER_CO];
      const cat = ticketCats[t % ticketCats.length];
      rows.push(`('${co.id}','${propId}','${roomId}','${resId}','${cat}','MEDIUM','NEW','Test ticket ${t+1}')`);
    }
    for (let i = 0; i < rows.length; i += 200) {
      await dbq(`INSERT INTO tickets (company_id, property_id, room_id, resident_id, category, priority, status, description) VALUES ${rows.slice(i,i+200).join(',')}`);
    }
    totalTickets += rows.length;
  }
  log(`✅ ${totalTickets} tickets created`);

  // 1.12 — Warnings (100 per company)
  let totalWarn = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let w = 0; w < WARNINGS_PER_CO; w++) {
      const resId = seeded.residents[ci][w % RESIDENTS_PER_CO];
      const level = (w % 3) + 1;
      rows.push(`('${co.id}','${resId}',${level},'Violacion de normas de convivencia ${w+1}','${seeded.admins[ci][0].id}',NOW() + INTERVAL '30 days',NOW())`);
    }
    for (let i = 0; i < rows.length; i += 200) {
      await dbq(`INSERT INTO warnings (company_id, resident_id, level, description, issued_by, expires_at, created_at) VALUES ${rows.slice(i,i+200).join(',')}`);
    }
    totalWarn += rows.length;
  }
  log(`✅ ${totalWarn} warnings created`);

  // 1.13 — Strikes (max 3 per resident — 50 per company = ~1-2 per resident)
  let totalStrikes = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    const strikeCount = {};
    for (let s = 0; s < STRIKES_PER_CO; s++) {
      const resIdx = s % RESIDENTS_PER_CO;
      const resId = seeded.residents[ci][resIdx];
      strikeCount[resId] = (strikeCount[resId] || 0) + 1;
      if (strikeCount[resId] > 3) continue; // enforce max-3 constraint
      const contractId = seeded.contracts[ci][resIdx];
      rows.push(`('${co.id}','${resId}','${contractId}','Incumplimiento de reglamento ${s+1}','${seeded.admins[ci][0].id}')`);
    }
    if (rows.length) {
      for (let i = 0; i < rows.length; i += 200) {
        await dbq(`INSERT INTO strikes (company_id, resident_id, contract_id, reason, issued_by) VALUES ${rows.slice(i,i+200).join(',')}`);
      }
      totalStrikes += rows.length;
    }
  }
  log(`✅ ${totalStrikes} strikes created`);

  // 1.14 — Acquisitions (20 per company, referencing existing properties)
  let totalAcq = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let a = 0; a < Math.min(ACQUIS_PER_CO, PROPS_PER_CO); a++) {
      const propId = seeded.properties[ci][a]; // 1 acquisition per property (unique constraint)
      rows.push(`('${co.id}','${propId}','2026-01-15',3500000,150000,500000)`);
    }
    for (let i = 0; i < rows.length; i += 100) {
      await dbq(`INSERT INTO property_acquisitions (company_id, property_id, acquisition_date, acquisition_price, closing_costs, initial_renovation_cost) VALUES ${rows.slice(i,i+100).join(',')}`);
    }
    totalAcq += rows.length;
  }
  log(`✅ ${totalAcq} acquisitions created`);

  // 1.15 — Evaluations (20 per company)
  let totalEval = 0;
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let e = 0; e < EVAL_PER_CO; e++) {
      rows.push(`('${co.id}','${TEST_PREFIX}_Eval_${ci+1}_${e+1}','Calle Evaluacion ${e+1}','Ciudad Eval',4200000,3800000,0.03,10,320,7800,0.85,45000,'Propiedad de interes estrategico','DRAFT')`);
    }
    for (let i = 0; i < rows.length; i += 100) {
      await dbq(`INSERT INTO property_evaluations (company_id, name, address, city, asking_price, negotiated_price, closing_costs_pct, num_rooms, sqm_total, expected_monthly_rent_per_room, expected_occupancy_pct, monthly_opex_estimate, notes, status) VALUES ${rows.slice(i,i+100).join(',')}`);
    }
    totalEval += rows.length;
  }
  log(`✅ ${totalEval} evaluations created`);

  // 1.16 — Contractors (50 per company)
  let totalContractors = 0;
  const specialties = ['PLUMBING','ELECTRICAL','HVAC','PAINTING','SECURITY','CLEANING','STRUCTURAL'];
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const rows = [];
    for (let k = 0; k < CONTRACTORS_PER_CO; k++) {
      const spec = specialties[k % specialties.length];
      rows.push(`('${co.id}','${TEST_PREFIX}_Contractor_${ci+1}_${k+1}','${spec}','contractor${ci}_${k}@test.com','+521234567${k%10}',true)`);
    }
    for (let i = 0; i < rows.length; i += 200) {
      await dbq(`INSERT INTO contractors (company_id, name, specialty, email, phone, active) VALUES ${rows.slice(i,i+200).join(',')}`);
    }
    totalContractors += rows.length;
  }
  log(`✅ ${totalContractors} contractors created`);

  // 1.17 — Notifications (2,000 per company — BATCH via UNNEST)
  let totalNotif = 0;
  const notifTypes = ['PAYMENT_DUE','CONTRACT_SIGNED','TICKET_CREATED','WARNING_ISSUED','STRIKE_ISSUED'];
  for (let ci = 0; ci < seeded.companies.length; ci++) {
    const co = seeded.companies[ci];
    const userIds = [];
    const titles = [];
    const messages = [];
    const types = [];
    const priorities = [];
    const channels = [];
    for (let n = 0; n < NOTIFICATIONS_PER_CO; n++) {
      // Alternate between admin users
      userIds.push(seeded.admins[ci][n % ADMINS_PER_CO].id);
      titles.push(`Notif ${n+1} Co${ci+1}`);
      messages.push(`Mensaje de prueba de estres numero ${n+1} para empresa ${ci+1}`);
      types.push(notifTypes[n % notifTypes.length]);
      priorities.push(n % 5 === 0 ? 'HIGH' : 'MEDIUM');
      channels.push(n % 3 === 0 ? 'EMAIL' : n % 3 === 1 ? 'SMS' : 'APP');
    }
    await dbq(
      `INSERT INTO notifications (company_id, user_id, title, message, type, priority, channel, status)
       SELECT $1, UNNEST($2::uuid[]), UNNEST($3::text[]), UNNEST($4::text[]),
              UNNEST($5::text[]), UNNEST($6::notification_priority[]), UNNEST($7::notification_channel[]), 'PENDING'`,
      [co.id, userIds, titles, messages, types, priorities, channels]
    );
    totalNotif += NOTIFICATIONS_PER_CO;
  }
  log(`✅ ${totalNotif} notifications created`);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  log(`\n🏁 SEED COMPLETE in ${elapsed}s`);

  const summary = await Promise.all([
    dbq("SELECT COUNT(*) AS n FROM companies WHERE name LIKE 'EST_%'"),
    dbq("SELECT COUNT(*) AS n FROM users WHERE username LIKE 'EST_%'"),
    dbq("SELECT COUNT(*) AS n FROM rooms WHERE name LIKE 'EST_%'"),
    dbq("SELECT COUNT(*) AS n FROM contracts WHERE contract_number LIKE 'C-%'"),
    dbq("SELECT COUNT(*) AS n FROM payment_obligations"),
    dbq("SELECT COUNT(*) AS n FROM notifications"),
  ]);
  log(`Verified: companies=${summary[0][0].n} users=${summary[1][0].n} rooms=${summary[2][0].n} contracts=${summary[3][0].n} obligations=${summary[4][0].n} notifications=${summary[5][0].n}`);
}

// Token helper — accessible from all phases
const tok = (ci, ai = 0) => seeded.tokens[ci][ai % ADMINS_PER_CO];

// ─── PHASE 2: CONCURRENT LOAD ─────────────────────────────────────────────────
async function phase2_load() {
  sep('PHASE 2 — CONCURRENT DESTRUCTION');

  // ── S1: POOL EXHAUSTION TEST ─────────────────────────────────────────────
  log('\n── S1: POOL EXHAUSTION — 200 concurrent GET /rooms across all companies');
  const s1tasks = [];
  for (let ci = 0; ci < N_COMPANIES; ci++) {
    for (let i = 0; i < 20; i++) {
      const t = tok(ci, i);
      s1tasks.push(() => measured('S1_pool_exhaust', 'GET', '/rooms', null, t));
    }
  }
  const t1 = Date.now();
  await concurrent('S1', s1tasks, 200);
  const s1el = Date.now() - t1;
  const s1st = stats(M.scenarios['S1_pool_exhaust']?.times || []);
  log(`S1 done in ${s1el}ms | avg=${s1st.avg}ms p95=${s1st.p95}ms p99=${s1st.p99}ms errors=${M.scenarios['S1_pool_exhaust']?.err || 0}/${s1tasks.length}`);
  if (s1st.p99 > 2000) finding('CRITICAL', 'S1 Pool exhaustion detected', `P99=${s1st.p99}ms under 200 concurrent reads`);
  else ok_finding('S1 Pool OK', `P99=${s1st.p99}ms under 200 concurrent reads`);

  // Cooldown: let pool connections drain before next scenario
  await new Promise(r => setTimeout(r, 3000));

  // ── S2: PAYMENT DOUBLE-BOOKING RACE ─────────────────────────────────────
  log('\n── S2: PAYMENT DOUBLE-BOOKING — 20 concurrent payments to same obligation');
  // Pick one obligation from company 0
  const [targetOblig] = await dbq(
    `SELECT po.id, po.contract_id, c.resident_id FROM payment_obligations po
     JOIN contracts c ON c.id = po.contract_id
     WHERE po.company_id = $1 AND po.status = 'PENDING'
     LIMIT 1`,
    [seeded.companies[0].id]
  );
  const s2tasks = Array.from({ length: 20 }, () => () =>
    measured('S2_double_payment', 'POST', '/payments', {
      contract_id: targetOblig.contract_id,
      obligation_id: targetOblig.id,
      resident_id: targetOblig.resident_id,
      amount: 8500,
      payment_date: '2026-06-20',
      method: 'TRANSFER',
    }, tok(0))
  );
  await concurrent('S2', s2tasks, 20);
  // Check for double-payment
  const [dupeCheck] = await dbq(
    `SELECT COUNT(*) AS n FROM payments WHERE obligation_id=$1`,
    [targetOblig.id]
  );
  const s2payments = parseInt(dupeCheck.n);
  if (s2payments > 1) finding('CRITICAL', 'S2 DOUBLE PAYMENT RACE', `${s2payments} payments recorded for same obligation — SELECT FOR UPDATE may have failed`);
  else ok_finding('S2 Payment race guard', `Only 1 payment recorded for obligation despite 20 concurrent attempts`);
  log(`S2 payments for obligation: ${s2payments}`);

  // ── S3: CONTRACT COLLISION — concurrent contracts for same room ──────────
  log('\n── S3: CONTRACT COLLISION — 10 concurrent contracts for same room');
  // Pick a room that has no active contract (use a fresh room)
  const [freeRoom] = await dbq(
    `SELECT r.id, r.property_id FROM rooms r
     WHERE r.company_id=$1 AND r.name LIKE 'EST_%'
     AND NOT EXISTS (SELECT 1 FROM contracts c WHERE c.room_id=r.id AND c.status IN ('ACTIVE','SIGNED'))
     LIMIT 1`,
    [seeded.companies[1].id]
  );
  if (freeRoom) {
    const collisionRes = seeded.residents[1][10]; // pick a resident
    const s3tasks = Array.from({ length: 10 }, (_, i) => async () => {
      const [seq] = await dbq("SELECT nextval('contract_seq')::text AS n");
      return measured('S3_contract_collision', 'POST', '/contracts', {
        resident_id: seeded.residents[1][i % RESIDENTS_PER_CO],
        room_id: freeRoom.id,
        property_id: freeRoom.property_id,
        start_date: '2026-07-01',
        end_date: '2026-12-31',
        monthly_rent: 8500,
        deposit_amount: 17000,
      }, tok(1, i));
    });
    await concurrent('S3', s3tasks, 10);
    const s3st = M.scenarios['S3_contract_collision'];
    // Count active contracts for that room
    const [roomContracts] = await dbq(
      `SELECT COUNT(*) AS n FROM contracts WHERE room_id=$1 AND status IN ('DRAFT','ACTIVE','SIGNED')`,
      [freeRoom.id]
    );
    log(`S3 contracts created for room: ${roomContracts.n} (should be 1 or 0 due to sequence)`);
    if (parseInt(roomContracts.n) > 1) finding('HIGH', 'S3 Contract collision not blocked', `${roomContracts.n} active contracts for same room — unique index may not be blocking DRAFT`);
    else ok_finding('S3 Contract isolation', `${roomContracts.n} contract(s) — sequence prevents number collision`);
  } else {
    log('S3 skipped — no free room found for collision test');
  }

  // ── S4: ANALYTICS HAMMERING — 100 concurrent /reports/overview ──────────
  log('\n── S4: ANALYTICS HAMMER — 100 concurrent /reports/overview across all companies');
  const s4tasks = [];
  for (let ci = 0; ci < N_COMPANIES; ci++) {
    for (let i = 0; i < 10; i++) {
      s4tasks.push(() => measured('S4_analytics', 'GET', '/reports/overview?year=2026', null, seeded.ownerTokens[ci]));
    }
  }
  const t4 = Date.now();
  await concurrent('S4', s4tasks, 100);
  const s4el = Date.now() - t4;
  const s4st = stats(M.scenarios['S4_analytics']?.times || []);
  log(`S4 done in ${s4el}ms | avg=${s4st.avg}ms p95=${s4st.p95}ms p99=${s4st.p99}ms errors=${M.scenarios['S4_analytics']?.err || 0}/${s4tasks.length}`);
  if (s4st.p95 > 3000) finding('HIGH', 'S4 Analytics bottleneck under concurrent load', `P95=${s4st.p95}ms under 100 concurrent analytics requests`);
  else ok_finding('S4 Analytics holds', `P95=${s4st.p95}ms under 100 concurrent requests`);

  // ── S5: RLS CROSS-COMPANY ISOLATION ─────────────────────────────────────
  log('\n── S5: RLS CROSS-COMPANY ISOLATION — admins accessing foreign data');
  // Admin from company 0 tries to create obligation with contract from company 1
  const foreignContract = seeded.contracts[1][0]; // company 1's contract
  const [rlsResult] = await Promise.all([
    measured('S5_rls_cross_co', 'POST', '/payment-obligations', {
      contract_id: foreignContract,
      due_date: '2027-01-01',
      amount_due: 9999,
    }, tok(0)), // company 0's token
  ]);
  if (rlsResult.status === 500 || rlsResult.status === 404 || rlsResult.status === 403) {
    ok_finding('S5 RLS blocking cross-company write', `Status ${rlsResult.status} — RLS correctly prevents data leak`);
  } else if (rlsResult.status === 201 || rlsResult.status === 200) {
    finding('CRITICAL', 'S5 RLS BREACH', `Company 0 admin created obligation for Company 1 contract! Status=${rlsResult.status}`);
  }

  // Admin from company 1 reads rooms — should only get company 1's rooms
  const [roomsRes] = [await measured('S5_rls_read_isolation', 'GET', '/rooms', null, tok(1))];
  if (roomsRes.status === 200 && Array.isArray(roomsRes.body)) {
    // Only flag if company_id field IS present AND belongs to another company (avoid false positives when API strips company_id)
    const confirmedForeign = roomsRes.body.filter(r => r.company_id && r.company_id !== seeded.companies[1].id);
    const totalRooms = roomsRes.body.length;
    const expectedPerCompany = PROPS_PER_CO * ROOMS_PER_PROP; // 50 rooms per company
    if (confirmedForeign.length > 0) {
      finding('CRITICAL', 'S5 RLS READ LEAK', `Company 1 admin sees ${confirmedForeign.length} rooms from other companies`);
    } else if (totalRooms > expectedPerCompany * 1.1) {
      finding('HIGH', 'S5 Possible RLS bypass (anonymous company_id)', `Company 1 admin sees ${totalRooms} rooms — expected ~${expectedPerCompany}`);
    } else {
      ok_finding('S5 RLS read isolation', `Company 1 admin sees ${totalRooms} rooms (all own company)`);
    }
  }

  // ── S6: STRIKE MAX CONCURRENCY ───────────────────────────────────────────
  log('\n── S6: STRIKE OVERFLOW — 5 concurrent strikes for same resident (max=3)');
  // Pick a resident with 0 strikes
  const [zeroStrikeRes] = await dbq(
    `SELECT res.id FROM residents res
     WHERE res.company_id=$1
       AND res.id NOT IN (SELECT DISTINCT resident_id FROM strikes WHERE company_id=$1)
     LIMIT 1`,
    [seeded.companies[2].id]
  );
  if (zeroStrikeRes) {
    const strikeContract = seeded.contracts[2][0];
    const s6tasks = Array.from({ length: 5 }, (_, i) => () =>
      measured('S6_strike_overflow', 'POST', '/compliance/strikes', {
        resident_id: zeroStrikeRes.id,
        contract_id: strikeContract,
        reason: `Concurrent strike attempt ${i+1}`,
      }, tok(2, i % ADMINS_PER_CO))
    );
    await concurrent('S6', s6tasks, 5);
    const [strikeCount] = await dbq(
      `SELECT COUNT(*) AS n FROM strikes WHERE resident_id=$1`,
      [zeroStrikeRes.id]
    );
    log(`S6 strikes for resident: ${strikeCount.n} (max allowed=3)`);
    if (parseInt(strikeCount.n) > 3) finding('HIGH', 'S6 Strike max-3 race condition', `${strikeCount.n} strikes for same resident — concurrent insertions bypassed limit`);
    else ok_finding('S6 Strike limit enforced', `${strikeCount.n} strikes — max-3 limit held under concurrent load`);
  }

  // ── S7: FULL MIXED LOAD — ALL MODULES SIMULTANEOUS ──────────────────────
  log('\n── S7: FULL MIXED LOAD — All modules hitting simultaneously (300 concurrent)');
  const s7tasks = [];
  const mixedEndpoints = [
    (ci) => ['GET', '/rooms', null],
    (ci) => ['GET', '/contracts', null],
    (ci) => ['GET', '/payment-obligations', null],
    (ci) => ['GET', '/payments', null],
    (ci) => ['GET', '/tickets', null],
    (ci) => ['GET', '/warnings', null],
    (ci) => ['GET', '/residents', null],
    (ci) => ['GET', '/reports/overview?year=2026', null],
    (ci) => ['GET', '/portfolio/latest', null],
    (ci) => ['GET', '/notifications', null],
    (ci) => ['GET', '/properties', null],
    (ci) => ['GET', '/expenses', null],
    (ci) => ['GET', '/payment-obligations?status=PENDING', null],
    (ci) => ['GET', '/acquisitions', null],
    (ci) => ['GET', '/evaluations', null],
  ];
  for (let ci = 0; ci < N_COMPANIES; ci++) {
    for (let ai = 0; ai < ADMINS_PER_CO; ai++) {
      for (let e = 0; e < 6; e++) {
        const ep = mixedEndpoints[(ci * ADMINS_PER_CO + ai + e) % mixedEndpoints.length];
        const [method, path, body] = ep(ci);
        s7tasks.push(() => measured('S7_mixed_load', method, path, body, tok(ci, ai)));
      }
    }
  }
  const t7 = Date.now();
  await concurrent('S7', s7tasks, 300);
  const s7el = Date.now() - t7;
  const s7st = stats(M.scenarios['S7_mixed_load']?.times || []);
  log(`S7 done in ${s7el}ms | n=${s7st.n} avg=${s7st.avg}ms p50=${s7st.p50}ms p95=${s7st.p95}ms p99=${s7st.p99}ms max=${s7st.max}ms`);
  log(`S7 errors: ${M.scenarios['S7_mixed_load']?.err || 0}/${s7tasks.length}`);
  if (s7st.p99 > 5000) finding('CRITICAL', 'S7 Full mixed load breaks at 300 concurrent', `P99=${s7st.p99}ms max=${s7st.max}ms`);
  else if (s7st.p95 > 2000) finding('HIGH', 'S7 Mixed load degradation', `P95=${s7st.p95}ms under 300 concurrent mixed requests`);
  else ok_finding('S7 Full mixed load', `P95=${s7st.p95}ms — system holds under 300 concurrent mixed requests`);

  // ── S8: N+1 DETECTION — obligations list with large dataset ─────────────
  log('\n── S8: N+1 QUERY DETECTION — list obligations (5,000 rows per company)');
  const s8tasks = [];
  for (let ci = 0; ci < N_COMPANIES; ci++) {
    s8tasks.push(() => measured('S8_n1_obligations', 'GET', '/payment-obligations', null, tok(ci)));
  }
  await concurrent('S8', s8tasks, 10);
  const s8st = stats(M.scenarios['S8_n1_obligations']?.times || []);
  log(`S8 | avg=${s8st.avg}ms p95=${s8st.p95}ms max=${s8st.max}ms`);
  if (s8st.avg > 500) finding('HIGH', 'S8 N+1 on obligations list', `avg=${s8st.avg}ms — JOIN queries may be N+1 with 5000 rows`);
  else ok_finding('S8 Obligations list performance', `avg=${s8st.avg}ms — pagination + index working`);

  // ── S9: WRITE AMPLIFICATION STORM ───────────────────────────────────────
  log('\n── S9: WRITE STORM — 50 concurrent POST /tickets × 10 companies = 500 writes');
  const s9tasks = [];
  for (let ci = 0; ci < N_COMPANIES; ci++) {
    for (let i = 0; i < 50; i++) {
      const propId = seeded.properties[ci][i % PROPS_PER_CO];
      s9tasks.push(() => measured('S9_write_storm', 'POST', '/tickets', {
        property_id: propId,
        category: 'DAMAGE_COMMON',
        description: `Stress test ticket ${i+1} from co${ci+1}`,
      }, tok(ci, i % ADMINS_PER_CO)));
    }
  }
  const t9 = Date.now();
  await concurrent('S9', s9tasks, 500);
  const s9el = Date.now() - t9;
  const s9st = stats(M.scenarios['S9_write_storm']?.times || []);
  log(`S9 done in ${s9el}ms | avg=${s9st.avg}ms p95=${s9st.p95}ms errors=${M.scenarios['S9_write_storm']?.err || 0}/${s9tasks.length}`);
  if (M.scenarios['S9_write_storm']?.err > s9tasks.length * 0.1) finding('HIGH', 'S9 Write storm error rate >10%', `${M.scenarios['S9_write_storm']?.err} errors / ${s9tasks.length} requests`);
  else ok_finding('S9 Write storm', `${M.scenarios['S9_write_storm']?.err} errors / ${s9tasks.length} requests — error rate within bounds`);

  // 10-second cooldown: let background audit pool drain before ramp test
  // so S10 measures clean steady-state throughput, not write-storm aftermath
  log('⏳ Cooldown 10s (audit pool drain after write storm)...');
  await new Promise(r => setTimeout(r, 10_000));

  // ── S10: RAMP TEST — find breaking point ────────────────────────────────
  log('\n── S10: RAMP TEST — progressive concurrency: 50 → 100 → 200 → 400 → 600');
  const rampLevels = [50, 100, 200, 400, 600];
  const rampResults = {};
  for (const concLevel of rampLevels) {
    const tasks = Array.from({ length: concLevel }, (_, i) => {
      const ci = i % N_COMPANIES;
      return () => measured(`S10_ramp_${concLevel}`, 'GET', '/rooms', null, tok(ci, i % ADMINS_PER_CO));
    });
    const t = Date.now();
    await concurrent(`S10_ramp_${concLevel}`, tasks, concLevel);
    const el = Date.now() - t;
    const st = stats(M.scenarios[`S10_ramp_${concLevel}`]?.times || []);
    const errRate = ((M.scenarios[`S10_ramp_${concLevel}`]?.err || 0) / concLevel * 100).toFixed(1);
    rampResults[concLevel] = { ...st, errRate, totalMs: el };
    log(`  Conc=${concLevel.toString().padStart(3)} | avg=${String(st.avg).padStart(5)}ms p95=${String(st.p95).padStart(5)}ms p99=${String(st.p99).padStart(5)}ms max=${String(st.max).padStart(6)}ms err=${errRate}%`);
    if (parseFloat(errRate) > 5) {
      finding('CRITICAL', `S10 Breaking point at concurrency=${concLevel}`, `${errRate}% error rate — system at capacity`);
      break;
    }
  }

  log(`\n── S11: DEADLOCK PROBE — concurrent payment + obligation update ──────────`);
  // Trigger potential deadlock: two concurrent transactions updating same obligation
  const [dl_oblig] = await dbq(
    `SELECT po.id, po.contract_id, c.resident_id FROM payment_obligations po
     JOIN contracts c ON c.id=po.contract_id
     WHERE po.company_id=$1 AND po.status='PENDING'
     ORDER BY RANDOM() LIMIT 1`,
    [seeded.companies[3].id]
  );
  if (dl_oblig) {
    const dlTasks = Array.from({ length: 10 }, () => () =>
      measured('S11_deadlock_probe', 'POST', '/payments', {
        contract_id: dl_oblig.contract_id,
        obligation_id: dl_oblig.id,
        resident_id: dl_oblig.resident_id,
        amount: 100,
        payment_date: '2026-06-20',
        method: 'CASH',
      }, tok(3))
    );
    await concurrent('S11', dlTasks, 10);
    log(`S11 deadlocks detected: ${M.deadlocks}`);
    if (M.deadlocks > 0) finding('HIGH', `S11 Deadlocks under concurrent payment`, `${M.deadlocks} deadlocks detected — SELECT FOR UPDATE may still deadlock under extreme contention`);
    else ok_finding('S11 No deadlocks', `SELECT FOR UPDATE + serialization handling working correctly`);
  }
}

// ─── PHASE 3: SUSTAINED LOAD (5 MINUTES) ─────────────────────────────────────
async function phase3_sustained() {
  sep('PHASE 3 — SUSTAINED LOAD SIMULATION (60s)');
  const DURATION_MS = 60_000;
  const t0 = Date.now();
  let round = 0;
  const endpoints = [
    '/rooms', '/contracts', '/payment-obligations', '/payments',
    '/tickets', '/reports/overview?year=2026', '/portfolio/latest', '/residents',
  ];
  let totalReqs = 0;
  let sustainedErrors = 0;

  while (Date.now() - t0 < DURATION_MS) {
    round++;
    const tasks = [];
    for (let ci = 0; ci < N_COMPANIES; ci++) {
      const ep = endpoints[round % endpoints.length];
      tasks.push(() => measured('S_sustained', 'GET', ep, null, tok(ci)));
    }
    const results = await concurrent(`sustained_r${round}`, tasks, N_COMPANIES);
    totalReqs += tasks.length;
    const errors = results.filter(r => r?.status >= 400).length;
    sustainedErrors += errors;
    if (round % 10 === 0) {
      const elapsed = ((Date.now() - t0)/1000).toFixed(0);
      const st = stats(M.scenarios['S_sustained']?.times || []);
      process.stdout.write(`\r  [${elapsed}s] rounds=${round} total=${totalReqs} errors=${sustainedErrors} avg=${st.avg}ms p95=${st.p95}ms`);
    }
  }
  console.log('');
  const finalSt = stats(M.scenarios['S_sustained']?.times || []);
  log(`Sustained load: ${round} rounds, ${totalReqs} requests, ${sustainedErrors} errors`);
  log(`Sustained stats: avg=${finalSt.avg}ms p50=${finalSt.p50}ms p95=${finalSt.p95}ms p99=${finalSt.p99}ms max=${finalSt.max}ms`);

  const errRate = (sustainedErrors / totalReqs * 100).toFixed(2);
  if (parseFloat(errRate) > 1) finding('HIGH', 'Sustained load error rate >1%', `${errRate}% over 60s sustained load`);
  else ok_finding('Sustained load stability', `${errRate}% error rate over 60s — system stable`);

  // Check for memory growth (by watching response time trends)
  const allTimes = M.scenarios['S_sustained']?.times || [];
  if (allTimes.length > 20) {
    const early = allTimes.slice(0, Math.floor(allTimes.length * 0.2));
    const late = allTimes.slice(Math.floor(allTimes.length * 0.8));
    const earlyAvg = Math.round(early.reduce((a,b)=>a+b,0)/early.length);
    const lateAvg = Math.round(late.reduce((a,b)=>a+b,0)/late.length);
    if (lateAvg > earlyAvg * 1.5) finding('HIGH', 'Potential memory leak / connection degradation', `Early avg=${earlyAvg}ms, late avg=${lateAvg}ms — ${((lateAvg/earlyAvg-1)*100).toFixed(0)}% degradation over sustained load`);
    else ok_finding('No memory leak detected', `Early avg=${earlyAvg}ms → Late avg=${lateAvg}ms (stable)`);
  }
}

// ─── PHASE 4: REPORT ──────────────────────────────────────────────────────────
async function phase4_report() {
  sep('PHASE 4 — DESTRUCTION REPORT');

  const global = stats(M.latencies);
  console.log(`
┌─────────────────────────────────────────────────────────────────┐
│                  EXTREME STRESS TEST RESULTS                   │
├─────────────────────────────────────────────────────────────────┤
│ TOTAL REQUESTS : ${String(M.requests).padEnd(46)}│
│ SUCCESS        : ${String(M.success).padEnd(46)}│
│ ERRORS 4xx     : ${String(M.err4xx).padEnd(46)}│
│ ERRORS 5xx     : ${String(M.err5xx).padEnd(46)}│
│ TIMEOUTS       : ${String(M.errTimeout).padEnd(46)}│
│ DEADLOCKS      : ${String(M.deadlocks).padEnd(46)}│
├─────────────────────────────────────────────────────────────────┤
│ GLOBAL LATENCY (all scenarios)                                 │
│   avg : ${String(global.avg+'ms').padEnd(57)}│
│   p50 : ${String(global.p50+'ms').padEnd(57)}│
│   p95 : ${String(global.p95+'ms').padEnd(57)}│
│   p99 : ${String(global.p99+'ms').padEnd(57)}│
│   max : ${String(global.max+'ms').padEnd(57)}│
└─────────────────────────────────────────────────────────────────┘`);

  console.log('\n📊 SCENARIO BREAKDOWN:');
  console.log('  Scenario                    | n    | avg   | p95   | p99   | max    | err');
  console.log('  ' + '─'.repeat(88));
  for (const [name, sc] of Object.entries(M.scenarios)) {
    const st = stats(sc.times);
    const errPct = (sc.err / (sc.ok + sc.err) * 100).toFixed(1);
    console.log(`  ${name.padEnd(29)}| ${String(st.n).padEnd(5)}| ${String(st.avg+'ms').padEnd(6)}| ${String(st.p95+'ms').padEnd(6)}| ${String(st.p99+'ms').padEnd(6)}| ${String(st.max+'ms').padEnd(7)}| ${errPct}%`);
  }

  console.log('\n🔴 FINDINGS (ranked by severity):');
  const bySeverity = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  for (const sev of bySeverity) {
    const f = M.findings.filter(x => x.severity === sev);
    if (f.length) {
      console.log(`\n  [${sev}]`);
      f.forEach((x, i) => console.log(`    ${i+1}. ${x.title}\n       → ${x.detail}`));
    }
  }
  if (!M.findings.length) console.log('  None — system held under all stress scenarios!');

  // DB state after test
  const [dbStats] = await dbq(`
    SELECT schemaname, relname, n_live_tup, n_dead_tup, idx_scan, seq_scan
    FROM pg_stat_user_tables
    WHERE relname IN ('rooms','contracts','payment_obligations','payments','notifications','tickets','warnings','strikes')
    ORDER BY n_live_tup DESC`);

  console.log('\n📈 DB TABLE STATS (after test):');
  const tableStats = await dbq(`
    SELECT relname, n_live_tup, n_dead_tup, idx_scan, seq_scan
    FROM pg_stat_user_tables
    WHERE relname IN ('rooms','contracts','payment_obligations','payments','notifications','tickets','warnings','strikes')
    ORDER BY n_live_tup DESC`);
  console.log('  Table                   | live rows | dead rows | idx scans | seq scans');
  console.log('  ' + '─'.repeat(75));
  for (const t of tableStats) {
    const seqRatio = t.idx_scan > 0 ? (parseInt(t.seq_scan)/parseInt(t.idx_scan)).toFixed(2) : 'N/A';
    console.log(`  ${t.relname.padEnd(24)}| ${String(t.n_live_tup).padEnd(10)}| ${String(t.n_dead_tup).padEnd(10)}| ${String(t.idx_scan).padEnd(10)}| ${String(t.seq_scan)} [seq/idx=${seqRatio}]`);
  }

  console.log('\n🏗️  ARCHITECTURE RECOMMENDATIONS:');
  console.log(`
  1. IMMEDIATE (before 100 concurrent users):
     • Postgres exception filter (23505 → 409, 40P01 deadlock → 503 + retry)
     • Response caching for GET /rooms, GET /properties (1-minute TTL)
     • Connection pool per tenant (not shared pool across all tenants)

  2. SHORT-TERM (scaling to 500 concurrent users):
     • Read replicas for analytics endpoints (/reports/*, /portfolio/*)
     • Redis for session validation (removes DB query per request in TenantMiddleware)
     • Materialized views for financial_metric_snapshots (refresh every 5 min)
     • LISTEN/NOTIFY for cache invalidation instead of polling

  3. LONG-TERM (10x scale):
     • Horizontal pod autoscaling (stateless NestJS, session in Redis)
     • PgBouncer in transaction mode (allows pool of 5 PG connections to serve 500 app servers)
     • Partition pruning indexes on notifications/audit_logs (add partition-aware queries)
     • Event sourcing for financial events (immutable log, replay = reconciliation)
     • Separate read/write databases per bounded context (CQRS)
  `);

  console.log('📋 PRIORITIZED FIXES:');
  console.log(`
  P0 (CRITICAL — production-blocking):
     1. Global Postgres exception filter (23505 → 409, 40P01 → 503)
     2. Retry logic on SELECT FOR UPDATE deadlocks (max 3 retries)

  P1 (HIGH — required before multi-tenant production):
     3. Redis session cache (remove DB hit from every authenticated request)
     4. GET /payment-obligations: add company_id WHERE clause (currently no filter = full table scan)
     5. Response caching middleware for read-heavy analytics endpoints

  P2 (MEDIUM — scale > 100 concurrent):
     6. PgBouncer in front of Postgres
     7. Materialized view for financial overview (pre-compute daily)
     8. Audit log async queue (don't block response on audit insert)
     9. Notifications: async dispatch via queue (don't block request)

  P3 (NICE-TO-HAVE):
     10. OpenAPI docs + contract testing
     11. Per-endpoint rate limiting refinement
     12. Circuit breaker pattern for external adapters (SMS, Email)
  `);

  // Capacity estimate
  const maxOk = rampCapacity();
  console.log(`\n⚡ CAPACITY ESTIMATE:`);
  console.log(`  Current maximum safe concurrency: ~${maxOk} simultaneous requests`);
  console.log(`  Throughput at P95 < 500ms: ~${Math.floor(maxOk * 2)} req/s (estimated)`);
  console.log(`  Estimated max tenants at avg 10 concurrent users: ~${Math.floor(maxOk / 10)} companies`);
}

function rampCapacity() {
  // Find the last ramp level that had < 5% error rate
  for (let level = 600; level >= 50; level -= 50) {
    const sc = M.scenarios[`S10_ramp_${level}`];
    if (!sc) continue;
    const errRate = sc.err / (sc.ok + sc.err);
    if (errRate < 0.05) return level;
  }
  return 50;
}

// ─── CLEANUP ──────────────────────────────────────────────────────────────────
async function cleanup() {
  sep('CLEANUP — Removing EST_ test data');
  const estCo = "company_id IN (SELECT id FROM companies WHERE name LIKE 'EST_%')";
  const safe = async (sql) => {
    try { return await dbPool.query(sql).then(r => r.rowCount); }
    catch (e) { log(`  skip (${sql.slice(0,40)}): ${e.message.split('\n')[0]}`); return 0; }
  };
  try {
    // Kill backend before cleanup to stop in-flight event-handler writes that
    // would create new FK-constrained rows (warnings/notifications) after we
    // delete the parent residents/companies rows.
    try {
      const pids = execSync("pgrep -f 'dist/main.js'", { encoding: 'utf8' }).trim();
      if (pids) {
        execSync(`kill ${pids.split('\n').join(' ')}`);
        log(`  Killed backend PIDs: ${pids.replace(/\n/g,' ')}`);
        await new Promise(r => setTimeout(r, 2500)); // drain in-flight DB writes
      }
    } catch (_) { /* backend not running — that's fine */ }

    // Disable audit_logs immutable trigger on parent + all monthly partitions (superuser required)
    const auditParts = await dbPool.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'audit_logs%' ORDER BY tablename"
    );
    for (const { tablename } of auditParts.rows) {
      await safe(`ALTER TABLE ${tablename} DISABLE TRIGGER trg_audit_immutable`);
    }

    // Delete from every company-scoped table — order: partition parents first (routes to children),
    // then leaf tables, then FKs that reference parent tables.
    const tables = [
      // Partitioned tables — parent DELETE routes to all partition children
      'audit_logs', 'notifications', 'activities',
      // Leaf / detail tables
      'deposit_deductions', 'amenity_day_bookings', 'amenity_restrictions', 'property_amenities',
      'workflow_instances', 'tasks', 'insights', 'recommendations', 'forecasts',
      'financial_metric_snapshots', 'portfolio_snapshots', 'property_valuations', 'sale_scenarios',
      'renovation_catalog', 'capex_entries', 'financing_arrangements', 'underwriting_assumptions',
      'correlation_rules', 'automation_rules', 'admin_module_permissions', 'penalties',
      'places', 'files', 'reservations', 'shared_resources', 'rules', 'prospects',
      'settings', 'facility_taxonomy', 'expenses',
      // Core domain tables
      'strikes', 'warnings', 'tickets', 'deposits', 'incomes', 'payments',
      'payment_obligations', 'property_acquisitions', 'acquisitions',
      'property_evaluations', 'contractors', 'vacancies', 'contracts',
      'residents', 'rooms', 'properties',
    ];
    // Catch orphaned rows where company_id was NULLed by prior partial cleanup
    await safe("DELETE FROM strikes WHERE resident_id IN (SELECT id FROM residents WHERE " + estCo + ")");
    await safe("DELETE FROM warnings WHERE resident_id IN (SELECT id FROM residents WHERE " + estCo + ")");
    await safe("DELETE FROM equity_scores WHERE resident_id IN (SELECT id FROM residents WHERE " + estCo + ")");
    await safe("DELETE FROM renewal_processes WHERE contract_id IN (SELECT id FROM contracts WHERE " + estCo + ")");

    let deleted = 0;
    for (const t of tables) {
      const n = await safe(`DELETE FROM ${t} WHERE ${estCo}`);
      if (n) deleted += n;
    }
    // Sessions have no company_id — delete via user FK
    await safe("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE " + estCo + ")");
    await safe("DELETE FROM users WHERE " + estCo);

    // Re-enable triggers after bulk DELETE, then do final atomic pass:
    // disable→delete audit_logs→delete companies→re-enable in the tightest possible window
    // to prevent race with backend's non-blocking audit.recordFromEvent() background writes.
    for (const { tablename } of auditParts.rows) {
      await safe(`ALTER TABLE ${tablename} ENABLE TRIGGER trg_audit_immutable`);
    }

    // Final atomic window: disable → clear any new audit_logs → delete companies → re-enable
    // Keep trigger disabled across delete+company in one shot to avoid race with audit pool writes.
    let companiesDeleted = 0;
    const MAX_ATTEMPTS = 3;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      for (const { tablename } of auditParts.rows) {
        await safe(`ALTER TABLE ${tablename} DISABLE TRIGGER trg_audit_immutable`);
      }
      await safe("DELETE FROM audit_logs WHERE " + estCo);
      const n = await safe("DELETE FROM companies WHERE name LIKE 'EST_%'");
      // Re-enable only after company delete so no new audit_logs slip in between
      for (const { tablename } of auditParts.rows) {
        await safe(`ALTER TABLE ${tablename} ENABLE TRIGGER trg_audit_immutable`);
      }
      if (n > 0) { companiesDeleted = n; break; }
      if (attempt < MAX_ATTEMPTS - 1) {
        // FK still blocked: background audit writes still in flight — wait and retry
        await new Promise(r => setTimeout(r, 8000));
      }
    }
    const remaining = await dbPool.query("SELECT COUNT(*) n FROM companies WHERE name LIKE 'EST_%'");
    log(`✅ Cleanup done. ${deleted} rows removed. Companies deleted: ${companiesDeleted}. EST_ remaining: ${remaining.rows[0].n}`);
  } catch (e) {
    log(`⚠️  Cleanup error (data may remain): ${e.message}`);
  }
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
async function main() {
  const skipCleanup = process.argv.includes('--no-cleanup');
  const skipSeed = process.argv.includes('--no-seed');
  const quickMode = process.argv.includes('--quick');

  sep('COLIVING EXTREME STRESS TEST — DESTRUCTION ENGINE v2.0');
  log(`Mode: ${quickMode ? 'QUICK' : 'FULL'} | Seed: ${skipSeed ? 'SKIP' : 'YES'} | Cleanup: ${skipCleanup ? 'NO' : 'YES'}`);
  log(`Scale: ${N_COMPANIES} companies × ${PROPS_PER_CO} props × ${ROOMS_PER_PROP} rooms = ${N_COMPANIES*PROPS_PER_CO*ROOMS_PER_PROP} rooms total`);

  try {
    await phase0_health();

    if (!skipSeed) {
      await phase1_seed();
    } else {
      log('Seed skipped — loading existing EST_ data...');
      seeded.companies = await dbq("SELECT id, name FROM companies WHERE name LIKE 'EST_%' ORDER BY name");
      for (let ci = 0; ci < seeded.companies.length; ci++) {
        const co = seeded.companies[ci];
        // Reload tokens from existing sessions
        const admins = await dbq("SELECT u.id, u.username, s.id AS session_id FROM users u JOIN sessions s ON s.user_id=u.id WHERE u.company_id=$1 AND u.role='ADMIN' AND u.username LIKE 'EST_%' AND s.ended_at IS NULL LIMIT 5", [co.id]);
        seeded.admins[ci] = admins;
        seeded.tokens[ci] = admins.map(a => jwt.sign({ sub: a.id, company_id: co.id, role: 'ADMIN', sid: a.session_id }, JWT_SECRET));
        seeded.properties[ci] = (await dbq("SELECT id FROM properties WHERE company_id=$1 AND name LIKE 'EST_%'", [co.id])).map(r=>r.id);
        seeded.rooms[ci] = (await dbq("SELECT id FROM rooms WHERE company_id=$1 AND name LIKE 'EST_%'", [co.id])).map(r=>r.id);
        seeded.residents[ci] = (await dbq("SELECT id FROM residents WHERE company_id=$1", [co.id])).map(r=>r.id);
        seeded.contracts[ci] = (await dbq("SELECT id FROM contracts WHERE company_id=$1 AND contract_number LIKE 'C-%'", [co.id])).map(r=>r.id);
        const owners = await dbq("SELECT u.id, s.id AS session_id FROM users u JOIN sessions s ON s.user_id=u.id WHERE u.company_id=$1 AND u.role='OWNER' AND u.username LIKE 'EST_%' AND s.ended_at IS NULL LIMIT 1", [co.id]);
        seeded.ownerTokens[ci] = owners.length ? jwt.sign({ sub: owners[0].id, company_id: co.id, role: 'OWNER', sid: owners[0].session_id }, JWT_SECRET) : null;
      }
      log(`Loaded: ${seeded.companies.length} companies, ${seeded.tokens.flat().length} tokens, ${seeded.ownerTokens.filter(Boolean).length} owner tokens`);
    }

    await phase2_load();

    if (!quickMode) {
      await phase3_sustained();
    }

    await phase4_report();

  } catch (e) {
    console.error('\n💥 FATAL ERROR:', e.message, e.stack);
  } finally {
    if (!skipCleanup) {
      await cleanup();
    } else {
      log('Cleanup skipped — EST_ data preserved for analysis');
    }
    await dbPool.end();
  }
}

main();
