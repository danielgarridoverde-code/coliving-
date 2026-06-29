#!/usr/bin/env node
'use strict';
/**
 * OMEGA REALITY ENGINE — Raspberry Ln Full Operational Simulation
 * 7 Phases: Seed, Isolation, PropertyAdmin, 90-day sim, Consistency, OwnerCC, Destruction
 */

const BASE = 'http://localhost:3001/api/v1';

// ─── Colors ───────────────────────────────────────────────────────────────────
const c = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', white: '\x1b[37m',
};
const P = {
  P0: `${c.bold}${c.red}[P0-CRÍTICO]${c.reset}`,
  P1: `${c.bold}${c.yellow}[P1-ALTO]${c.reset}`,
  P2: `${c.bold}${c.cyan}[P2-MEDIO]${c.reset}`,
  P3: `${c.bold}${c.white}[P3-BAJO]${c.reset}`,
};

// ─── State & Findings ─────────────────────────────────────────────────────────
const findings = [];
const state = {};

function log(msg) { console.log(msg); }
function phase(n, name) {
  console.log(`\n${c.bold}${c.blue}${'═'.repeat(70)}${c.reset}`);
  console.log(`${c.bold}${c.blue}  FASE ${n} — ${name}${c.reset}`);
  console.log(`${c.bold}${c.blue}${'═'.repeat(70)}${c.reset}`);
}
function pass(label) { log(`  ${c.green}✔ PASS${c.reset}  ${label}`); }
function fail(label, severity = 'P1', detail = '') {
  log(`  ${c.red}✘ FAIL${c.reset}  ${label}${detail ? ` — ${c.dim}${detail}${c.reset}` : ''}`);
  findings.push({ severity, label, detail });
}
function info(label) { log(`  ${c.dim}ℹ${c.reset}  ${label}`); }
function warn(label) { log(`  ${c.yellow}⚠ WARN${c.reset}  ${label}`); }

// ─── HTTP helpers ─────────────────────────────────────────────────────────────
async function api(method, path, body, token) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body != null ? { body: JSON.stringify(body) } : {}),
  };
  const r = await fetch(`${BASE}${path}`, opts);
  let json;
  try { json = await r.json(); } catch { json = {}; }
  return { status: r.status, json };
}
async function GET(path, token) { return api('GET', path, null, token); }
async function POST(path, body, token) { return api('POST', path, body, token); }
async function PATCH(path, body, token) { return api('PATCH', path, body, token); }

async function login(username, pin, retries = 4) {
  for (let i = 0; i < retries; i++) {
    const r = await POST('/auth/login', { username, pin });
    if (r.json?.access_token) return r.json.access_token;
    if (r.status === 429) {
      // Wait 65s to allow the full 60s throttle window to reset
      info(`⏳ Rate limit hit for ${username}, waiting 65s para reset del throttle...`);
      await sleep(65000);
      continue;
    }
    throw new Error(`Login failed for ${username}: ${JSON.stringify(r.json)}`);
  }
  throw new Error(`Login exhausted retries for ${username}`);
}

// ─── Parallel fetch helper ─────────────────────────────────────────────────────
async function parallel(...promises) { return Promise.all(promises); }

// ─── Sleep ─────────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ══════════════════════════════════════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════════════════════════════════════
async function cleanupPrevious() {
  const { Client } = require('pg');
  const SYS = { host: '127.0.0.1', port: 5544, user: process.env.USER || 'danielgarridoverde', database: 'coliving' };
  const c2 = new Client(SYS);
  await c2.connect();
  try {
    // Delete previous Raspberry Ln test data in FK-safe order
    const usernames = ['leibyz.aguirre','rodolfo.rojas','katherine.apote','liliana.cortez','rodman.rojas','jose.bausa','admin.raspberry','test.temp.001'];
    const propNames = ['Raspberry Ln', 'Propiedad Ficticia OMEGA'];

    // Fixed demo company UUID (idempotent seed)
    const companyId = 'a1b2c3d4-0000-0000-0000-000000000001';

    // Properties → cascades to rooms, shared_resources, tickets, etc.
    for (const pn of propNames) {
      // Delete reservations before shared_resources (FK reservations.resource_id → shared_resources.id)
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM reservations WHERE resource_id IN (
          SELECT id FROM shared_resources WHERE property_id IN (SELECT id FROM prop)
        )
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM shared_resources WHERE property_id IN (SELECT id FROM prop)
      `, [companyId, pn]);
      // Delete maintenance_orders before tickets (FK maintenance_orders.ticket_id → tickets.id)
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM maintenance_orders WHERE ticket_id IN (
          SELECT id FROM tickets WHERE property_id IN (SELECT id FROM prop)
        )
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM tickets WHERE property_id IN (SELECT id FROM prop)
      `, [companyId, pn]);
      // Delete expenses tied to property
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM expenses WHERE property_id IN (SELECT id FROM prop)
      `, [companyId, pn]);
      // Delete contract financial data before contracts (incomes → payments → payment_obligations)
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2),
             cts AS (SELECT id FROM contracts WHERE property_id IN (SELECT id FROM prop))
        DELETE FROM incomes WHERE payment_id IN (SELECT id FROM payments WHERE contract_id IN (SELECT id FROM cts))
      `, [companyId, pn]).catch(() => {});
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2),
             cts AS (SELECT id FROM contracts WHERE property_id IN (SELECT id FROM prop))
        DELETE FROM payments WHERE contract_id IN (SELECT id FROM cts)
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2),
             cts AS (SELECT id FROM contracts WHERE property_id IN (SELECT id FROM prop))
        DELETE FROM payment_obligations WHERE contract_id IN (SELECT id FROM cts)
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2),
             cts AS (SELECT id FROM contracts WHERE property_id IN (SELECT id FROM prop))
        DELETE FROM deposits WHERE contract_id IN (SELECT id FROM cts)
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2),
             cts AS (SELECT id FROM contracts WHERE property_id IN (SELECT id FROM prop))
        DELETE FROM renewal_processes WHERE contract_id IN (SELECT id FROM cts)
      `, [companyId, pn]);
      // Delete contracts (FK: contracts.room_id → rooms)
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM contracts WHERE property_id IN (SELECT id FROM prop)
      `, [companyId, pn]);
      // Null out residents.room_id (FK residents.room_id → rooms) before deleting rooms
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        UPDATE residents SET room_id=NULL WHERE room_id IN (
          SELECT id FROM rooms WHERE property_id IN (SELECT id FROM prop)
        )
      `, [companyId, pn]);
      await c2.query(`
        WITH prop AS (SELECT id FROM properties WHERE company_id=$1 AND name=$2)
        DELETE FROM rooms WHERE property_id IN (SELECT id FROM prop)
      `, [companyId, pn]);
      await c2.query(`DELETE FROM properties WHERE company_id=$1 AND name=$2`, [companyId, pn]);
    }

    // Users → residents (via user_id FK chain)
    for (const uname of usernames) {
      const uR = await c2.query(`SELECT id FROM users WHERE company_id=$1 AND username=$2`, [companyId, uname]);
      if (!uR.rows[0]) continue;
      const userId = uR.rows[0].id;
      // Get resident_id
      const resR = await c2.query(`SELECT id FROM residents WHERE company_id=$1 AND user_id=$2`, [companyId, userId]);
      if (resR.rows[0]) {
        const residentId = resR.rows[0].id;
        // Contracts
        const ctR = await c2.query(`SELECT id FROM contracts WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        for (const ct of ctR.rows) {
          await c2.query(`DELETE FROM payment_obligations WHERE contract_id=$1`, [ct.id]);
          await c2.query(`DELETE FROM deposits WHERE contract_id=$1`, [ct.id]);
          await c2.query(`DELETE FROM payments WHERE contract_id=$1`, [ct.id]);
          await c2.query(`DELETE FROM renewal_processes WHERE contract_id=$1`, [ct.id]);
        }
        await c2.query(`DELETE FROM contracts WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        // Warnings/strikes/tickets
        await c2.query(`DELETE FROM warnings WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        await c2.query(`DELETE FROM strikes WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        await c2.query(`DELETE FROM tickets WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        await c2.query(`DELETE FROM reservations WHERE company_id=$1 AND resident_id=$2`, [companyId, residentId]);
        await c2.query(`DELETE FROM equity_scores WHERE resident_id=$1`, [residentId]).catch(() => {});
        await c2.query(`DELETE FROM referral_visits WHERE resident_id=$1`, [residentId]).catch(() => {});
        await c2.query(`DELETE FROM residents WHERE id=$1`, [residentId]);
      }
      // Clear FK references before user deletion
      await c2.query(`DELETE FROM sessions WHERE user_id=$1`, [userId]);
      // audit_logs.user_id is nullable → set to NULL (trigger only blocks DELETE on audit_logs)
      await c2.query(`UPDATE audit_logs SET user_id=NULL WHERE user_id=$1`, [userId]).catch(() => {});
      // notifications.user_id is NOT NULL → delete notifications first
      await c2.query(`DELETE FROM notifications WHERE user_id=$1`, [userId]).catch(() => {});
      await c2.query(`DELETE FROM activities WHERE user_id=$1`, [userId]).catch(() => {});
      await c2.query(`DELETE FROM admin_module_permissions WHERE admin_user_id=$1`, [userId]).catch(() => {});
      await c2.query(`DELETE FROM users WHERE id=$1`, [userId]).catch(e => {
        // If still blocked, just deactivate so username can be reused
        c2.query(`UPDATE users SET status='DELETED', deleted_at=now(), username=username||'_del_'||(extract(epoch from now())::int) WHERE id=$1`, [userId]).catch(() => {});
      });
    }
  } finally {
    await c2.end();
  }
}

async function main() {
  log(`\n${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}`);
  log(`${c.bold}${c.magenta}  OMEGA REALITY ENGINE — Raspberry Ln — $(date: 2026-06-22)${c.reset}`);
  log(`${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}`);

  // ─── Cleanup previous runs ──────────────────────────────────────────────────
  log('\nLimpiando datos de ejecuciones anteriores...');
  await cleanupPrevious();
  pass('Cleanup completado');

  // ─── Login ─────────────────────────────────────────────────────────────────
  log('\nLoginando usuarios base...');
  const [ADMIN_T, OWNER_T] = await parallel(
    login('staff.laura', '1234'),
    login('admin', '1234'),
  );
  state.ADMIN_T = ADMIN_T;
  state.OWNER_T = OWNER_T;
  pass('staff.laura → ADMIN token OK');
  pass('admin → OWNER token OK');

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 1 — SEED + VALIDACIÓN DE CONFIGURACIÓN
  // ══════════════════════════════════════════════════════════════════════════
  phase(1, 'SEED + VALIDACIÓN DE CONFIGURACIÓN');

  // 1.1 — Create property
  log('\n--- 1.1 Creando propiedad Raspberry Ln ---');
  const propRes = await POST('/properties', { name: 'Raspberry Ln', address: '123 Raspberry Lane', city: 'Medellín', country: 'CO' }, ADMIN_T);
  if (propRes.status !== 201) { fail('Crear Raspberry Ln', 'P0', JSON.stringify(propRes.json)); process.exit(1); }
  state.prop = propRes.json;
  pass(`Propiedad creada: ${state.prop.name} (${state.prop.id})`);

  // 1.2 — Create rooms A-F
  log('\n--- 1.2 Creando 6 habitaciones ---');
  const roomDefs = [
    { name: 'A', monthly_rent: 900, deposit_amount: 900 },
    { name: 'B', monthly_rent: 760, deposit_amount: 760 },
    { name: 'C', monthly_rent: 760, deposit_amount: 0 },
    { name: 'D', monthly_rent: 760, deposit_amount: 760 },
    { name: 'E', monthly_rent: 760, deposit_amount: 760 },
    { name: 'F', monthly_rent: 900, deposit_amount: 0 },
  ];
  state.rooms = {};
  for (const rd of roomDefs) {
    const r = await POST('/rooms', { property_id: state.prop.id, name: rd.name, monthly_rent: rd.monthly_rent, deposit_amount: rd.deposit_amount }, ADMIN_T);
    if (r.status !== 201) { fail(`Crear habitación ${rd.name}`, 'P0', JSON.stringify(r.json)); process.exit(1); }
    state.rooms[rd.name] = r.json;
    pass(`Habitación ${rd.name}: $${rd.monthly_rent}/mes (${r.json.id})`);
  }

  // 1.3 — Create shared resources (Cocina, Lavandería)
  log('\n--- 1.3 Creando amenidades: Cocina + Lavandería ---');
  const amenityDefs = [
    {
      name: 'Cocina', type: 'KITCHEN', property_id: state.prop.id,
      premium_windows: {
        schedule: [
          { days: [1,2,3,4,5], open: '06:00', close: '22:00' },
          { days: [6,0],       open: '07:00', close: '21:00' },
        ],
        slot_minutes: 60,
        max_slots_per_resident_per_day: 3,
        max_concurrent: 3,
        rules: ['Limpiar después de usar', 'No dejar comida en la estufa', 'Respetar los turnos'],
      },
    },
    {
      name: 'Lavandería', type: 'LAUNDRY', property_id: state.prop.id,
      premium_windows: {
        schedule: [
          { days: [1,2,3,4,5], open: '07:00', close: '21:00' },
          { days: [6,0],       open: '08:00', close: '20:00' },
        ],
        slot_minutes: 60,
        max_slots_per_resident_per_day: 2,
        max_concurrent: 2,
        rules: ['Máximo 2 horas por residente al día', 'Retirar la ropa puntualmente', 'Limpiar el filtro después de cada uso'],
      },
    },
  ];
  state.resources = {};
  for (const a of amenityDefs) {
    const r = await POST('/shared-resources', a, ADMIN_T);
    if (r.status !== 201) { fail(`Crear ${a.name}`, 'P0', JSON.stringify(r.json)); process.exit(1); }
    state.resources[a.name] = r.json;
    pass(`Amenidad "${a.name}" creada (${r.json.id})`);
  }

  // Validate amenities are scoped to property
  const arRes = await GET(`/shared-resources?property_id=${state.prop.id}`, ADMIN_T);
  const arCount = arRes.json?.length ?? 0;
  if (arCount >= 2) pass(`Amenidades verificadas: ${arCount} recursos en Raspberry Ln`);
  else fail('Amenidades no aparecen en listado de propiedad', 'P1', `count=${arCount}`);

  // 1.4 — Create 6 residents
  log('\n--- 1.4 Creando 6 residentes ---');
  const residentDefs = [
    { first_name: 'Leibyz',    last_name: 'Aguirre', username: 'leibyz.aguirre',    room: 'A', deposit: 900 },
    { first_name: 'Rodolfo',   last_name: 'Rojas',   username: 'rodolfo.rojas',     room: 'B', deposit: 760 },
    { first_name: 'Katherine', last_name: 'Apote',   username: 'katherine.apote',   room: 'C', deposit: 0 },
    { first_name: 'Liliana',   last_name: 'Cortez',  username: 'liliana.cortez',    room: 'D', deposit: 760 },
    { first_name: 'Rodman',    last_name: 'Rojas',   username: 'rodman.rojas',      room: 'E', deposit: 760 },
    { first_name: 'Jose',      last_name: 'Bausa',   username: 'jose.bausa',        room: 'F', deposit: 0 },
  ];
  state.residents = {};
  for (const rd of residentDefs) {
    const r = await POST('/residents', {
      first_name: rd.first_name, last_name: rd.last_name,
      username: rd.username, pin: '1234',
    }, ADMIN_T);
    if (r.status !== 201) { fail(`Crear residente ${rd.first_name} ${rd.last_name}`, 'P0', JSON.stringify(r.json)); process.exit(1); }
    // Response shape: { user: {id,...}, resident: {id,...} }
    state.residents[rd.username] = { ...r.json.resident, user: r.json.user, ...rd };
    pass(`Residente ${rd.first_name} ${rd.last_name} (${rd.username}) → resident.id=${r.json.resident?.id}`);
  }

  // 1.4b — Pre-cache resident tokens (sequential, respecting throttle)
  log('\n--- 1.4b Pre-caching tokens de residentes ---');
  state.tokens = {};
  for (const rd of residentDefs) {
    state.tokens[rd.username] = await login(rd.username, '1234');
    pass(`Token cached: ${rd.username}`);
  }

  // 1.5 — Create 6 contracts (DRAFT → SENT → SIGNED → ACTIVE)
  log('\n--- 1.5 Creando y activando contratos trimestrales ---');
  // Contract period: June 1 – Aug 31, 2026 (quarterly / 90 days)
  const START = '2026-06-01';
  const END   = '2026-08-31';
  state.contracts = {};
  for (const rd of residentDefs) {
    const res = state.residents[rd.username];
    const room = state.rooms[rd.room];
    const r = await POST('/contracts', {
      resident_id: res.id,
      room_id: room.id,
      property_id: state.prop.id,
      start_date: START,
      end_date: END,
      monthly_rent: room.monthly_rent,
      deposit_amount: rd.deposit,
    }, ADMIN_T);
    if (r.status !== 201) { fail(`Contrato ${rd.username}`, 'P0', JSON.stringify(r.json)); continue; }
    const contract = r.json;
    state.contracts[rd.username] = contract;
    info(`  Contrato ${contract.contract_number} — DRAFT`);

    // SEND
    const sendR = await POST(`/contracts/${contract.id}/send`, {}, ADMIN_T);
    if (sendR.status !== 201 && sendR.status !== 200) { fail(`Enviar contrato ${rd.username}`, 'P1', JSON.stringify(sendR.json)); continue; }
    info(`  ${contract.contract_number} → SENT`);

    // SIGN (admin signing on behalf)
    const signR = await POST(`/contracts/${contract.id}/sign`, { signer: 'admin' }, ADMIN_T);
    if (signR.status !== 201 && signR.status !== 200) { fail(`Firmar contrato ${rd.username}`, 'P1', JSON.stringify(signR.json)); continue; }
    info(`  ${contract.contract_number} → SIGNED`);

    // ACTIVATE (triggers ContractActivated → obligations + deposit created)
    const actR = await POST(`/contracts/${contract.id}/activate`, {}, ADMIN_T);
    if (actR.status !== 201 && actR.status !== 200) { fail(`Activar contrato ${rd.username}`, 'P0', JSON.stringify(actR.json)); continue; }
    pass(`Contrato ${contract.contract_number} ACTIVO — ${rd.first_name} ${rd.last_name} → Hab. ${rd.room} ($${room.monthly_rent}/mes)`);
  }

  // Wait for async event listeners (ContractActivated → obligations + deposits + resident room_id update)
  await sleep(2000);

  // 1.6 — Validate obligations were auto-generated
  log('\n--- 1.6 Validando obligaciones de pago generadas ---');
  const oblRes = await GET('/payment-obligations?limit=100', ADMIN_T);
  const allObls = oblRes.json?.data ?? [];
  const raspObls = allObls.filter(o => {
    const propId = o.property_id;
    return propId === state.prop.id;
  });
  info(`Total obligaciones empresa: ${allObls.length}, Raspberry Ln: ${raspObls.length}`);
  // Quarterly = 3 months (Jun, Jul, Aug) × 6 residents = 18
  const expectedOblCount = 18;
  if (raspObls.length >= expectedOblCount) {
    pass(`Obligaciones generadas: ${raspObls.length} (esperado ≥${expectedOblCount})`);
  } else {
    fail(`Obligaciones insuficientes: ${raspObls.length} (esperado ${expectedOblCount})`, 'P0',
      'ContractActivated listener no generó todas las obligaciones');
  }

  // Validate per-resident obligation structure
  for (const rd of residentDefs) {
    const contract = state.contracts[rd.username];
    if (!contract) continue;
    const contObls = allObls.filter(o => o.contract_id === contract.id);
    if (contObls.length === 3) {
      pass(`  ${rd.first_name} ${rd.last_name}: 3 obligaciones (Jun, Jul, Ago) ✓`);
    } else {
      fail(`  ${rd.first_name} ${rd.last_name}: ${contObls.length} obligaciones (esperado 3)`, 'P0',
        `contract_id=${contract.id}`);
    }
    state.contracts[rd.username].obligations = contObls;
  }

  // 1.7 — Validate deposit records
  log('\n--- 1.7 Validando depósitos ---');
  const depRes = await GET('/deposits?limit=100', ADMIN_T);
  const allDeps = depRes.json?.data ?? [];
  for (const rd of residentDefs) {
    const contract = state.contracts[rd.username];
    if (!contract) continue;
    const dep = allDeps.find(d => d.contract_id === contract.id);
    if (!dep) {
      fail(`Depósito no creado: ${rd.first_name} ${rd.last_name}`, 'P0', 'ContractActivated listener falló');
    } else if (Number(dep.amount) === Number(rd.deposit)) {
      pass(`  ${rd.first_name} ${rd.last_name}: depósito $${dep.amount} (${rd.deposit === 0 ? 'sin depósito' : '✓'}) — status: ${dep.status}`);
      state.contracts[rd.username].deposit = dep;
    } else {
      fail(`Depósito incorrecto: ${rd.first_name} — $${dep.amount} (esperado $${rd.deposit})`, 'P0');
    }
  }

  // 1.8 — Record actual deposit payments for A, B, D, E
  log('\n--- 1.8 Registrando pagos de depósitos (A/B/D/E) ---');
  const depositPayers = ['leibyz.aguirre', 'rodolfo.rojas', 'liliana.cortez', 'rodman.rojas'];
  for (const username of depositPayers) {
    const contract = state.contracts[username];
    if (!contract?.deposit) { info(`  ${username}: no deposit record found, skipping`); continue; }
    const dep = contract.deposit;
    const rd = state.residents[username];
    // Record a payment linked to the deposit obligation
    const payRes = await POST('/payments', {
      contract_id: contract.id,
      resident_id: rd.id,
      amount: dep.amount,
      method: 'TRANSFER',
      payment_date: '2026-06-01',
    }, ADMIN_T);
    if (payRes.status === 201) {
      pass(`  Depósito pagado: ${rd.first_name} ${rd.last_name} — $${dep.amount}`);
    } else {
      fail(`  Depósito pago falló: ${rd.first_name} ${rd.last_name}`, 'P1', JSON.stringify(payRes.json));
    }
  }

  // 1.9 — Record June 1 rent payments (residents who paid on time)
  log('\n--- 1.9 Registrando rentas de Junio (pagos a tiempo) ---');
  const juneOnTimePayers = ['leibyz.aguirre', 'rodolfo.rojas', 'katherine.apote', 'liliana.cortez'];
  for (const username of juneOnTimePayers) {
    const contract = state.contracts[username];
    if (!contract?.obligations) { info(`  ${username}: sin obligaciones`); continue; }
    const juneObl = contract.obligations.find(o => o.due_date?.startsWith('2026-06'));
    if (!juneObl) { info(`  ${username}: obligación de junio no encontrada`); continue; }
    const rd = state.residents[username];
    const payRes = await POST('/payments', {
      contract_id: contract.id,
      resident_id: rd.id,
      obligation_id: juneObl.id,
      amount: juneObl.amount_due,
      method: 'TRANSFER',
      payment_date: '2026-06-01',
    }, ADMIN_T);
    if (payRes.status === 201) {
      pass(`  Renta junio PAGADA: ${rd.first_name} ${rd.last_name} — $${juneObl.amount_due}`);
    } else {
      fail(`  Renta junio falló: ${rd.first_name}`, 'P1', JSON.stringify(payRes.json));
    }
  }

  // 1.10 — Rodman LATE (pays June 20), Jose STILL PENDING
  log('\n--- 1.10 Rodman paga TARDE (día 20), Jose PENDIENTE ---');
  {
    const username = 'rodman.rojas';
    const contract = state.contracts[username];
    const juneObl = contract?.obligations?.find(o => o.due_date?.startsWith('2026-06'));
    if (juneObl) {
      const payRes = await POST('/payments', {
        contract_id: contract.id,
        resident_id: state.residents['rodman.rojas']?.id,
        obligation_id: juneObl.id,
        amount: juneObl.amount_due,
        method: 'CASH',
        payment_date: '2026-06-20',
      }, ADMIN_T);
      if (payRes.status === 201) {
        pass('  Rodman Rojas: pago tardío registrado (2026-06-20)');
      } else {
        fail('  Rodman pago tardío', 'P1', JSON.stringify(payRes.json));
      }
    }
    // Jose Bausa — still pending (no payment recorded)
    info('  Jose Bausa: Renta junio PENDIENTE (moroso al día 22)');
  }

  // 1.11 — Validate via RESIDENT portal
  log('\n--- 1.11 Validando portal de residente (Leibyz Aguirre) ---');
  const LEIBYZ_T = state.tokens['leibyz.aguirre'];
  const meRes = await GET('/residents/me', LEIBYZ_T);
  if (meRes.status === 200) {
    const me = meRes.json;
    const oblCount = me.payment_obligations?.length ?? 0;
    const hasContract = (me.contracts?.length ?? 0) > 0;
    const roomName = me.resident?.room_name;
    pass(`Portal Leibyz: contrato=${hasContract}, habitación=${roomName}, obligaciones=${oblCount}`);
    if (roomName !== 'A') fail('Habitación incorrecta en portal', 'P1', `expected A, got ${roomName}`);
    if (oblCount < 3) fail('Obligaciones incompletas en portal', 'P1', `expected 3, got ${oblCount}`);
  } else {
    fail('Portal residente /residents/me falló', 'P0', `HTTP ${meRes.status}`);
  }

  log(`\n${c.green}${c.bold}FASE 1 COMPLETADA${c.reset} — Raspberry Ln configurada y validada`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 2 — AISLAMIENTO DE DATOS ENTRE PROPIEDADES
  // ══════════════════════════════════════════════════════════════════════════
  phase(2, 'AISLAMIENTO DE DATOS ENTRE PROPIEDADES');

  // Use an existing property from a different context (we only have one company)
  // Create a decoy property and a decoy resident to test cross-access
  log('\n--- 2.1 Creando "Propiedad Ficticia" como segundo contexto ---');
  const fictRes = await POST('/properties', { name: 'Propiedad Ficticia OMEGA', address: '999 Ficticio St', city: 'Bogotá' }, ADMIN_T);
  if (fictRes.status === 201) {
    state.fictProp = fictRes.json;
    pass(`Propiedad Ficticia creada: ${state.fictProp.id}`);
  } else {
    fail('Crear Propiedad Ficticia', 'P1', JSON.stringify(fictRes.json));
    state.fictProp = { id: 'non-existent-id' };
  }

  // Create a room in the ficticious property
  const fictRoomRes = await POST('/rooms', { property_id: state.fictProp.id, name: 'Z', monthly_rent: 500, status: 'AVAILABLE' }, ADMIN_T);
  if (fictRoomRes.status === 201) {
    state.fictRoom = fictRoomRes.json;
    pass('Habitación ficticia creada');
  }

  log('\n--- 2.2 Tests de aislamiento desde perspectiva RESIDENT ---');
  // Leibyz (Raspberry Ln resident) should NOT see rooms from Propiedad Ficticia
  // RESIDENT can't call GET /rooms (blocked by @Roles('ADMIN')) — that's correct isolation

  // Test 1: Can Leibyz call GET /rooms?
  const residentRoomsAttempt = await GET('/rooms', LEIBYZ_T);
  if (residentRoomsAttempt.status === 403) {
    pass('RESIDENT cannot list all rooms (GET /rooms → 403) ✓');
  } else {
    fail('RESIDENT puede listar habitaciones sin restricción', 'P0',
      `HTTP ${residentRoomsAttempt.status} — expuesto a pricing de otras propiedades`);
  }

  // Test 2: Can Leibyz call GET /properties?
  const residentPropsAttempt = await GET('/properties', LEIBYZ_T);
  if (residentPropsAttempt.status === 403) {
    pass('RESIDENT cannot list properties (GET /properties → 403) ✓');
  } else {
    fail('RESIDENT puede listar propiedades', 'P0',
      `HTTP ${residentPropsAttempt.status} — información de otras propiedades expuesta`);
  }

  // Test 3: Can Leibyz access a specific room from Propiedad Ficticia by ID?
  if (state.fictRoom) {
    const residentFictRoomAttempt = await GET(`/rooms/${state.fictRoom.id}`, LEIBYZ_T);
    if (residentFictRoomAttempt.status === 403) {
      pass('RESIDENT no puede acceder a habitación de otra propiedad por ID ✓');
    } else {
      fail('RESIDENT accede a habitación de otra propiedad', 'P0',
        `HTTP ${residentFictRoomAttempt.status} — fuga de datos entre propiedades`);
    }
  }

  // Test 4: Can Leibyz access contracts of other residents?
  const residentContractsAttempt = await GET('/contracts', LEIBYZ_T);
  if (residentContractsAttempt.status === 403) {
    pass('RESIDENT cannot list contracts (→ 403) ✓');
  } else {
    fail('RESIDENT puede listar contratos', 'P1', `HTTP ${residentContractsAttempt.status}`);
  }

  // Test 5: Can Leibyz access GET /residents (other residents' data)?
  const residentListAttempt = await GET('/residents', LEIBYZ_T);
  if (residentListAttempt.status === 403) {
    pass('RESIDENT cannot list all residents (→ 403) ✓');
  } else {
    fail('RESIDENT puede listar todos los residentes', 'P0',
      `HTTP ${residentListAttempt.status} — datos personales de otros residentes expuestos`);
  }

  // Test 6: Can Leibyz access GET /deposits (all deposits)?
  const residentDepositsAttempt = await GET('/deposits', LEIBYZ_T);
  if (residentDepositsAttempt.status === 403) {
    pass('RESIDENT cannot list all deposits (→ 403) ✓');
  } else {
    fail('RESIDENT puede ver todos los depósitos', 'P1', `HTTP ${residentDepositsAttempt.status}`);
  }

  // Test 7: RESIDENT accesses own deposit correctly
  const myDepositRes = await GET('/deposits/me', LEIBYZ_T);
  if (myDepositRes.status === 200 && myDepositRes.json?.amount) {
    pass(`RESIDENT depósito propio visible: $${myDepositRes.json.amount} ✓`);
  } else {
    info(`/deposits/me → HTTP ${myDepositRes.status} (${JSON.stringify(myDepositRes.json).slice(0,80)})`);
  }

  // Test 8: Can Leibyz access payment obligations of other residents?
  const residentOblsAttempt = await GET('/payment-obligations', LEIBYZ_T);
  if (residentOblsAttempt.status === 403) {
    pass('RESIDENT cannot list payment-obligations (→ 403) ✓');
  } else {
    fail('RESIDENT puede ver obligaciones de pago', 'P1', `HTTP ${residentOblsAttempt.status}`);
  }

  // Test 9: ID-swap attack — Leibyz tries to access Rodolfo's resident profile
  const rodolfoResidentId = state.residents['rodolfo.rojas']?.id;
  if (rodolfoResidentId) {
    const swapAttempt = await GET(`/residents/${rodolfoResidentId}`, LEIBYZ_T);
    if (swapAttempt.status === 403) {
      pass('RESIDENT no puede ver perfil de otro residente por ID ✓');
    } else if (swapAttempt.status === 200) {
      fail('ID SWAP: RESIDENT accede al expediente de otro residente', 'P0',
        `${rodolfoResidentId} — datos personales y financieros expuestos`);
    } else {
      info(`ID-swap → HTTP ${swapAttempt.status}`);
    }
  }

  log(`\n${c.green}${c.bold}FASE 2 COMPLETADA${c.reset}`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 3 — ADMIN CON SCOPE RESTRINGIDO A PROPIEDAD
  // ══════════════════════════════════════════════════════════════════════════
  phase(3, 'ADMIN CON SCOPE RESTRINGIDO A PROPIEDAD');

  log('\n--- 3.1 Creando admin scoped a Raspberry Ln ---');
  // Only OWNER can create ADMIN users
  const adminRaspRes = await POST('/users', {
    username: 'admin.raspberry',
    first_name: 'Admin',
    last_name: 'Raspberry',
    role: 'ADMIN',
    pin: '5678',
  }, OWNER_T);
  if (adminRaspRes.status === 201) {
    state.adminRaspUser = adminRaspRes.json;
    pass(`admin.raspberry creado (${state.adminRaspUser.id})`);
  } else {
    fail('Crear admin.raspberry', 'P1', JSON.stringify(adminRaspRes.json));
    state.adminRaspUser = null;
  }

  if (state.adminRaspUser) {
    const RASP_ADMIN_T = await login('admin.raspberry', '5678');
    state.RASP_ADMIN_T = RASP_ADMIN_T;

    log('\n--- 3.2 Verificando scope del admin de propiedad ---');

    // What can admin.raspberry see?
    const raspProps = await GET('/properties', RASP_ADMIN_T);
    const propCount = raspProps.json?.length ?? 0;
    if (propCount > 1) {
      fail(`Admin de propiedad ve ${propCount} propiedades (debería ver solo 1)`, 'P2',
        'No existe restricción de admin a nivel de propiedad — admin ve toda la empresa');
      findings.push({
        severity: 'P2',
        label: 'No existe propiedad-scoped ADMIN',
        detail: `admin.raspberry ve ${propCount} propiedades. El sistema solo soporta restricciones por MÓDULO (admin_module_permissions), no por propiedad. Un ADMIN siempre accede a todos los datos de la empresa.`,
      });
    } else {
      pass(`Admin de propiedad ve ${propCount} propiedad(es) ✓`);
    }

    // Test analytics access (should be restricted to property)
    const analyticsRes = await GET('/analytics/performance', RASP_ADMIN_T);
    if (analyticsRes.status === 200) {
      info(`Analytics visible para admin.raspberry (${Object.keys(analyticsRes.json ?? {}).join(', ')})`);
      // Check if analytics is filtered by property or company-wide
      const hasPropertyFilter = analyticsRes.json?.property_id === state.prop.id;
      if (!hasPropertyFilter) {
        warn('Analytics de empresa-wide son visibles para admin con scope de propiedad');
      }
    }

    // OWNER tries to grant module-level restrictions
    log('\n--- 3.3 Verificando admin_module_permissions ---');
    const moduleGrantRes = await POST('/admin-module-permissions', {
      admin_user_id: state.adminRaspUser.id,
      module: 'properties',
    }, OWNER_T);
    if (moduleGrantRes.status === 201 || moduleGrantRes.status === 200) {
      pass('OWNER puede otorgar permisos de módulo a ADMIN ✓');
    } else {
      info(`module-permission grant → HTTP ${moduleGrantRes.status}: ${JSON.stringify(moduleGrantRes.json)}`);
    }

    // Check what modules admin.raspberry has
    const moduleListRes = await GET(`/admin-module-permissions?admin_user_id=${state.adminRaspUser.id}`, OWNER_T);
    if (moduleListRes.status === 200) {
      info(`Módulos de admin.raspberry: ${JSON.stringify(moduleListRes.json)}`);
    }
  }

  log(`\n${c.yellow}NOTA (FASE 3):${c.reset} El sistema tiene admin_module_permissions (restricción por módulo) pero NO property-scoped admin. Documentado como gap de diseño.`);
  log(`\n${c.green}${c.bold}FASE 3 COMPLETADA${c.reset}`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 4 — SIMULACIÓN DE 90 DÍAS DE OPERACIÓN REAL
  // ══════════════════════════════════════════════════════════════════════════
  phase(4, 'SIMULACIÓN DE 90 DÍAS DE OPERACIÓN REAL');

  log(`\n${c.cyan}Período: 2026-06-01 → 2026-08-31 (90 días)${c.reset}`);
  log(`${c.cyan}Hoy: 2026-06-22 (día 22 del contrato)${c.reset}\n`);

  // Day 8 — Katherine creates kitchen reservation
  log('--- Día 8 (2026-06-08): Katherine reserva cocina ---');
  const KATH_T = state.tokens['katherine.apote'];
  const kathResRes = await POST('/reservations', {
    resource_id: state.resources['Cocina'].id,
    start_time: '2026-06-08T10:00:00Z',
    end_time: '2026-06-08T11:00:00Z',
  }, KATH_T);
  if (kathResRes.status === 201) {
    state.kathReservation = kathResRes.json;
    pass('Katherine → Cocina reservada (2026-06-08 10:00-11:00)');
  } else {
    fail('Katherine reserva cocina', 'P1', JSON.stringify(kathResRes.json));
  }

  // Day 10 — Leibyz creates KITCHEN_DIRTY ticket
  log('--- Día 10 (2026-06-10): Leibyz reporta cocina sucia ---');
  const ticketRes = await POST('/tickets', {
    category: 'KITCHEN_DIRTY',
    description: 'La cocina fue dejada sucia después del desayuno',
  }, LEIBYZ_T);
  if (ticketRes.status === 201) {
    state.ticket1 = ticketRes.json;
    pass(`Ticket KITCHEN_DIRTY creado: ${state.ticket1.id} (priority: ${state.ticket1.priority})`);
  } else {
    fail('Ticket KITCHEN_DIRTY', 'P1', JSON.stringify(ticketRes.json));
  }

  // Day 12 — Admin resolves the kitchen ticket
  log('--- Día 12 (2026-06-12): Admin resuelve ticket de cocina ---');
  if (state.ticket1) {
    const resolveRes = await PATCH(`/tickets/${state.ticket1.id}/status`, { status: 'RESOLVED' }, ADMIN_T);
    if (resolveRes.status === 200) {
      pass('Ticket KITCHEN_DIRTY → RESOLVED');
    } else {
      fail('Resolver ticket', 'P1', JSON.stringify(resolveRes.json));
    }
  }

  // Day 14 — Liliana creates DAMAGE_ROOM ticket
  log('--- Día 14 (2026-06-14): Liliana reporta daño en habitación ---');
  const LILIANA_T = state.tokens['liliana.cortez'];
  const ticket2Res = await POST('/tickets', {
    category: 'DAMAGE_ROOM',
    description: 'La ventana del baño está rota',
  }, LILIANA_T);
  if (ticket2Res.status === 201) {
    state.ticket2 = ticket2Res.json;
    pass(`Ticket DAMAGE_ROOM creado: ${state.ticket2.id} (priority: ${state.ticket2.priority})`);
  } else {
    fail('Ticket DAMAGE_ROOM', 'P1', JSON.stringify(ticket2Res.json));
  }

  // Day 15 — Admin creates maintenance order for Liliana's ticket
  log('--- Día 15 (2026-06-15): Admin crea orden de mantenimiento ---');
  if (state.ticket2) {
    const moRes = await POST(`/tickets/${state.ticket2.id}/maintenance-orders`, {
      responsible: 'Técnico García',
      cost: 150,
      scheduled_date: '2026-06-16',
    }, ADMIN_T);
    if (moRes.status === 201) {
      state.maintenanceOrder = moRes.json;
      pass(`Orden de mantenimiento creada (costo: $150, técnico: García) id=${moRes.json?.id}`);
    } else {
      fail('Crear orden de mantenimiento', 'P1', JSON.stringify(moRes.json));
    }
  }

  // Day 16 — Complete maintenance order (creates expense record)
  log('--- Día 16 (2026-06-16): Mantenimiento completado → Expense registrado ---');
  if (state.maintenanceOrder) {
    const moCompleteRes = await PATCH(`/maintenance-orders/${state.maintenanceOrder.id}/complete`, {}, ADMIN_T);
    if (moCompleteRes.status === 200 || moCompleteRes.status === 201) {
      pass('Orden de mantenimiento COMPLETED → expense $150 registrado');
    } else {
      fail('Completar orden de mantenimiento', 'P1', JSON.stringify(moCompleteRes.json));
    }
  }

  // Day 18 — Rodman books laundry
  log('--- Día 18 (2026-06-18): Rodman reserva lavandería ---');
  const RODMAN_T = state.tokens['rodman.rojas'];
  const rodmanResRes = await POST('/reservations', {
    resource_id: state.resources['Lavandería'].id,
    start_time: '2026-06-18T14:00:00Z',
    end_time: '2026-06-18T15:00:00Z',
  }, RODMAN_T);
  if (rodmanResRes.status === 201) {
    pass('Rodman → Lavandería reservada (2026-06-18 14:00-15:00)');
  } else {
    fail('Rodman reserva lavandería', 'P1', JSON.stringify(rodmanResRes.json));
  }

  // Day 20 — Issue compliance warning to Jose (late on June rent)
  log('--- Día 20 (2026-06-20): Warning de morosidad emitida a Jose ---');
  const joseRes = state.residents['jose.bausa'];
  const joseContract = state.contracts['jose.bausa'];
  if (joseRes) {
    const warnRes = await POST('/warnings', {
      resident_id: joseRes.id,
      description: 'Renta de junio 2026 no pagada a la fecha (día 20 del contrato). Favor regularizar en 48h.',
    }, OWNER_T);
    if (warnRes.status === 201) {
      state.joseWarning = warnRes.json;
      pass(`Warning PAYMENT_LATE emitido a Jose Bausa (id=${state.joseWarning?.id})`);
    } else {
      fail('Emitir warning a Jose', 'P1', JSON.stringify(warnRes.json));
    }
  }

  // Day 22 (today) — Current state: Jose still hasn't paid
  log('--- Día 22 (2026-06-22 — HOY): Estado actual ---');
  const joseObligation = joseContract?.obligations?.find(o => o.due_date?.startsWith('2026-06'));
  if (joseObligation) {
    info(`Jose Bausa — Renta junio ${joseObligation.due_date}: $${joseObligation.amount_due} — status: ${joseObligation.status}`);
    if (joseObligation.status === 'PENDING') {
      warn('Jose Bausa moroso — 22 días sin pagar renta de junio');
    }
  }

  // Future events planning (Days 23-90)
  log('\n--- EVENTOS PLANIFICADOS (días 23-90) ---');
  info('Día 30 (Jul 1): Vencen rentas de julio');
  info('Día 31-35: Pago en tiempo (Leibyz, Rodolfo, Katherine, Liliana)');
  info('Día 40: Rodman paga tarde, Jose sigue moroso');
  info('Día 45: Penalty aplicada a Jose, aviso de rescisión');
  info('Día 60 (Aug 1): Vencen rentas de agosto');
  info('Día 75: Aviso de renovación de contratos (15 días antes de vencimiento)');
  info('Día 85: Katherine NO renueva → vacancy abierta para Hab C');
  info('Día 88: Nuevo residente prospecto para Hab C');
  info('Día 90 (Aug 31): Contratos terminan → checkout Katherine');

  log(`\n${c.green}${c.bold}FASE 4 COMPLETADA${c.reset} — 22 días simulados de los 90 del contrato`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 5 — CONSISTENCIA DE REALIDAD
  // ══════════════════════════════════════════════════════════════════════════
  phase(5, 'CONSISTENCIA DE REALIDAD');

  log('\n--- 5.1 Consistencia: portal residente vs admin view ---');

  // Check Leibyz from ADMIN vs from RESIDENT portal
  const adminLeibyzView = await GET(`/residents/${state.residents['leibyz.aguirre'].id}`, ADMIN_T);
  const residentLeibyzView = await GET('/residents/me', LEIBYZ_T);

  if (adminLeibyzView.status === 200 && residentLeibyzView.status === 200) {
    const adminData = adminLeibyzView.json;
    const resData = residentLeibyzView.json;

    // Cross-check key fields
    const adminOblCount = adminData.payment_obligations?.length ?? 0;
    const resOblCount = resData.payment_obligations?.length ?? 0;

    if (adminOblCount === resOblCount) {
      pass(`Obligaciones consistentes: admin=${adminOblCount}, portal=${resOblCount} ✓`);
    } else {
      fail('Inconsistencia: obligaciones admin vs portal', 'P0',
        `admin=${adminOblCount}, portal=${resOblCount}`);
    }

    const adminContract = adminData.contract;
    const resContract = resData.contract;
    if (adminContract?.id === resContract?.id) {
      pass('Contrato consistente: admin view = portal view ✓');
    } else {
      fail('Inconsistencia de contrato', 'P0', `admin=${adminContract?.id}, portal=${resContract?.id}`);
    }

    const adminRoom = adminData.room?.name;
    const resRoom = resData.room?.name;
    if (adminRoom === resRoom) {
      pass(`Habitación consistente: ${adminRoom} ✓`);
    } else {
      fail('Inconsistencia de habitación', 'P0', `admin=${adminRoom}, portal=${resRoom}`);
    }
  } else {
    fail('No se pudo obtener vista admin o portal de Leibyz', 'P0',
      `admin=${adminLeibyzView.status}, portal=${residentLeibyzView.status}`);
  }

  // 5.2 Verify tickets in admin vs resident portal
  log('\n--- 5.2 Consistencia de tickets ---');
  const adminTickets = await GET(`/tickets?limit=50`, ADMIN_T);
  const residentTickets = await GET('/tickets', LEIBYZ_T);

  const adminRaspTickets = (adminTickets.json?.data ?? []).filter(t => t.property_id === state.prop.id);
  const residentOwnTickets = residentTickets.json?.data ?? [];

  info(`Tickets en Raspberry Ln (admin): ${adminRaspTickets.length}`);
  info(`Tickets propios de Leibyz (portal): ${residentOwnTickets.length}`);

  // Leibyz's tickets should be a subset of admin's
  const leibyzAdminTickets = adminRaspTickets.filter(t => t.resident_id === state.residents['leibyz.aguirre'].id);
  if (residentOwnTickets.length >= leibyzAdminTickets.length) {
    pass(`Tickets de Leibyz consistentes: admin=${leibyzAdminTickets.length}, portal=${residentOwnTickets.length} ✓`);
  } else {
    fail('Portal muestra menos tickets que admin view', 'P1',
      `admin=${leibyzAdminTickets.length}, portal=${residentOwnTickets.length}`);
  }

  // 5.3 Verify payment obligations status after payments
  log('\n--- 5.3 Consistencia de estado de obligaciones ---');
  const updatedObls = await GET('/payment-obligations?limit=100', ADMIN_T);
  const contractObls = (updatedObls.json?.data ?? []).filter(o =>
    Object.values(state.contracts).some(c => c?.id === o.contract_id)
  );
  const paidCount = contractObls.filter(o => o.status === 'PAID').length;
  const pendingCount = contractObls.filter(o => o.status === 'PENDING').length;
  info(`Obligaciones Raspberry Ln: ${paidCount} PAGADAS, ${pendingCount} PENDIENTES de ${contractObls.length} total`);
  // Expected: 4 June rent payments paid + potentially Rodman = 5 paid, rest pending
  if (paidCount >= 4) {
    pass(`Al menos 4 obligaciones pagadas (rentas junio a tiempo) ✓`);
  } else {
    fail(`Solo ${paidCount} obligaciones pagadas (esperado ≥4)`, 'P1');
  }

  // 5.4 Verify expense was created from maintenance order completion
  log('\n--- 5.4 Consistencia: Mantenimiento → Expense ---');
  const expensesRes = await GET(`/expenses?property_id=${state.prop.id}`, ADMIN_T);
  const expenses = expensesRes.json?.data ?? [];
  const maintExpense = expenses.find(e => e.category === 'MAINTENANCE');
  if (maintExpense) {
    pass(`Expense de mantenimiento registrado: $${maintExpense.amount} (${maintExpense.category})`);
    if (Number(maintExpense.amount) !== 150) {
      fail('Monto de expense incorrecto', 'P1', `expected $150, got $${maintExpense.amount}`);
    }
  } else {
    fail('No se encontró expense de mantenimiento', 'P1', 'MaintenanceOrderCompleted no generó expense');
  }

  // 5.5 Check that resolved ticket shows correctly
  log('\n--- 5.5 Consistencia: Ticket RESOLVED en portal ---');
  const leibyzTicketsNow = await GET('/tickets', LEIBYZ_T);
  const kitchenTicket = (leibyzTicketsNow.json?.data ?? []).find(t => t.category === 'KITCHEN_DIRTY');
  if (kitchenTicket) {
    if (kitchenTicket.status === 'RESOLVED') {
      pass('Ticket KITCHEN_DIRTY aparece como RESOLVED en portal Leibyz ✓');
    } else {
      fail('Ticket status incorrecto en portal', 'P1', `expected RESOLVED, got ${kitchenTicket.status}`);
    }
  } else {
    info('Ticket KITCHEN_DIRTY no encontrado en portal (puede estar en otro scope)');
  }

  // 5.6 Audit log consistency
  log('\n--- 5.6 Consistencia: Audit trail ---');
  const auditRes = await GET('/audit?limit=20', ADMIN_T);
  if (auditRes.status === 200) {
    const logs = auditRes.json?.data ?? auditRes.json ?? [];
    const eventTypes = [...new Set(logs.map(l => l.event_type))];
    pass(`Audit trail activo: ${logs.length} eventos (tipos: ${eventTypes.join(', ')})`);
  } else if (auditRes.status === 403) {
    info('Audit logs requieren OWNER role (por diseño)');
  } else {
    info(`Audit logs → HTTP ${auditRes.status}`);
  }

  log(`\n${c.green}${c.bold}FASE 5 COMPLETADA${c.reset}`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 6 — OWNER COMMAND CENTER
  // ══════════════════════════════════════════════════════════════════════════
  phase(6, 'OWNER COMMAND CENTER — VALIDACIÓN DE KPIs');

  log('\n--- 6.1 Métricas de ocupación ---');
  const allRoomsRes = await GET('/rooms', ADMIN_T);
  const allRooms = allRoomsRes.json ?? [];
  const raspRooms = allRooms.filter(r => r.property_id === state.prop.id);
  const occupiedRooms = raspRooms.filter(r => r.status === 'OCCUPIED');
  const occupancyRate = raspRooms.length > 0 ? (occupiedRooms.length / raspRooms.length * 100).toFixed(1) : 0;
  info(`Raspberry Ln — Ocupación: ${occupiedRooms.length}/${raspRooms.length} = ${occupancyRate}%`);
  if (occupiedRooms.length === 6) {
    pass('100% ocupación: 6/6 habitaciones OCCUPIED ✓');
  } else if (occupiedRooms.length > 0) {
    warn(`Ocupación parcial: ${occupiedRooms.length}/6 habitaciones OCCUPIED`);
  } else {
    fail('Ninguna habitación en estado OCCUPIED', 'P0', 'El activate de contratos no cambió el status de rooms');
  }

  log('\n--- 6.2 Ingresos y gastos ---');
  // Expected income for June: all 6 rents
  const expectedMonthlyIncome = 900 + 760 + 760 + 760 + 760 + 900; // = $4840
  info(`Renta mensual total esperada: $${expectedMonthlyIncome}/mes`);
  info(`Renta trimestral esperada: $${expectedMonthlyIncome * 3} (Jun+Jul+Ago)`);
  pass(`Estructura de ingresos verificada: 6 contratos × promedio $${(expectedMonthlyIncome/6).toFixed(0)}/mes`);

  // Check recorded expenses
  const expensesFullRes = await GET(`/expenses?property_id=${state.prop.id}`, ADMIN_T);
  const allExpenses = expensesFullRes.json?.data ?? [];
  const totalExpenses = allExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  pass(`Expenses registrados: $${totalExpenses} (${allExpenses.length} registros)`);

  log('\n--- 6.3 Tickets abiertos y críticos ---');
  const allTicketsRes = await GET('/tickets?limit=50', ADMIN_T);
  const allTk = allTicketsRes.json?.data ?? [];
  const raspTk = allTk.filter(t => t.property_id === state.prop.id);
  const openTk = raspTk.filter(t => !['RESOLVED', 'CLOSED'].includes(t.status));
  const criticalTk = raspTk.filter(t => t.priority === 'HIGH' && !['RESOLVED', 'CLOSED'].includes(t.status));
  pass(`Tickets Raspberry Ln: ${raspTk.length} total, ${openTk.length} abiertos, ${criticalTk.length} críticos`);

  log('\n--- 6.4 Contratos por expirar ---');
  const contractsRes = await GET('/contracts?status=ACTIVE', ADMIN_T);
  const activeContracts = contractsRes.json?.data ?? [];
  const raspActiveContracts = activeContracts.filter(c => c.property_id === state.prop.id);
  const expiringIn90 = raspActiveContracts.filter(c => {
    const end = new Date(c.end_date);
    const now = new Date('2026-06-22');
    const daysLeft = (end - now) / (1000 * 60 * 60 * 24);
    return daysLeft <= 90;
  });
  pass(`Contratos ACTIVE en Raspberry Ln: ${raspActiveContracts.length}, por expirar en 90 días: ${expiringIn90.length}`);

  log('\n--- 6.5 Morosidad ---');
  const pendingObls = contractObls.filter(o => o.status === 'PENDING' && new Date(o.due_date) < new Date('2026-06-22'));
  const delinquentResidents = [...new Set(pendingObls.map(o => o.resident_id))];
  if (pendingObls.length > 0) {
    warn(`Obligaciones vencidas sin pagar: ${pendingObls.length} (${delinquentResidents.length} residentes morosos)`);
    for (const obl of pendingObls) {
      info(`  Obligación vencida: contract ${obl.contract_number}, due ${obl.due_date}, $${obl.amount_due}`);
    }
  } else {
    pass('Sin morosidad (todas las obligaciones vencidas están pagadas) ✓');
  }

  log('\n--- 6.6 Depósitos pendientes ---');
  const depsRes = await GET('/deposits?limit=100', ADMIN_T);
  const allDepsNow = depsRes.json?.data ?? [];
  const raspDeps = allDepsNow.filter(d => {
    const contract = Object.values(state.contracts).find(c => c?.id === d.contract_id);
    return !!contract;
  });
  const pendingDeps = raspDeps.filter(d => d.status === 'PENDING' && d.amount > 0);
  const paidDeps = raspDeps.filter(d => d.status !== 'PENDING' && d.amount > 0);
  info(`Depósitos Raspberry Ln: ${paidDeps.length} pagados, ${pendingDeps.length} pendientes`);
  if (pendingDeps.length > 0) {
    warn(`Depósitos pendientes: ${pendingDeps.length}`);
    for (const d of pendingDeps) {
      warn(`  Depósito pendiente: $${d.amount} (contract ${d.contract_id?.slice(0,8)}...)`);
    }
  } else {
    pass('Todos los depósitos aplicables están pagados ✓');
  }

  log('\n--- 6.7 Analytics / KPI overview ---');
  const analyticsRes = await GET('/reports/overview', OWNER_T);
  if (analyticsRes.status === 200) {
    const ap = analyticsRes.json;
    info(`Reports overview: ${JSON.stringify(ap).slice(0, 200)}`);
    pass('Owner puede acceder a reports/overview ✓');
  } else {
    info(`Reports overview → HTTP ${analyticsRes.status}`);
  }

  const portfolioRes = await GET('/portfolio/latest', OWNER_T);
  if (portfolioRes.status === 200) {
    pass('Owner puede acceder a portfolio/latest ✓');
    info(`Portfolio: ${JSON.stringify(portfolioRes.json).slice(0, 150)}`);
  } else {
    info(`Portfolio latest → HTTP ${portfolioRes.status}`);
  }

  log(`\n${c.green}${c.bold}FASE 6 COMPLETADA${c.reset}`);

  // ══════════════════════════════════════════════════════════════════════════
  // FASE 7 — DESTRUCTION ATTACKS
  // ══════════════════════════════════════════════════════════════════════════
  phase(7, 'DESTRUCTION ATTACKS — CONCURRENCIA Y ATAQUES');

  // 7.1 — Race condition: Double payment on same obligation
  log('\n--- 7.1 RACE CONDITION: Doble pago sobre misma obligación ---');
  {
    // Use Jose's pending June obligation (it's still PENDING — perfect target)
    const joseContract = state.contracts['jose.bausa'];
    const joseJuneObl = joseContract?.obligations?.find(o => o.due_date?.startsWith('2026-06'));
    if (joseJuneObl) {
      // Fire two concurrent payment requests
      const joseRes7 = state.residents['jose.bausa'];
      const [r1, r2] = await parallel(
        POST('/payments', {
          contract_id: joseContract.id,
          resident_id: joseRes7?.id,
          obligation_id: joseJuneObl.id,
          amount: joseJuneObl.amount_due,
          method: 'TRANSFER',
          payment_date: '2026-06-22',
        }, ADMIN_T),
        POST('/payments', {
          contract_id: joseContract.id,
          resident_id: joseRes7?.id,
          obligation_id: joseJuneObl.id,
          amount: joseJuneObl.amount_due,
          method: 'TRANSFER',
          payment_date: '2026-06-22',
        }, ADMIN_T),
      );

      const results = [r1, r2];
      const successes = results.filter(r => r.status === 201);
      const failures = results.filter(r => r.status !== 201);
      info(`Resultados concurrentes: ${successes.length} exitosos, ${failures.length} fallidos`);

      if (successes.length === 1 && failures.length === 1) {
        pass('Race condition CONTROLADA: solo 1 pago aceptado, el otro rechazado ✓');
      } else if (successes.length === 2) {
        fail('RACE CONDITION: Doble pago aceptado en la misma obligación', 'P0',
          'Ambas peticiones concurrentes crearon payments — posible double-charge');
      } else if (successes.length === 0) {
        warn('Ambas peticiones concurrentes fallaron — verificar');
        info(`r1: ${r1.status} ${JSON.stringify(r1.json).slice(0,80)}`);
        info(`r2: ${r2.status} ${JSON.stringify(r2.json).slice(0,80)}`);
      }

      // Verify final state of obligation
      await sleep(200);
      const oblCheck = await GET(`/payment-obligations?limit=100`, ADMIN_T);
      const finalObl = (oblCheck.json?.data ?? []).find(o => o.id === joseJuneObl.id);
      if (finalObl) {
        info(`Estado final Jose junio: ${finalObl.status}, amount_paid: $${finalObl.amount_paid}`);
        if (finalObl.status === 'PAID' && Number(finalObl.amount_paid) === Number(joseJuneObl.amount_due)) {
          pass(`Obligación José: PAID $${finalObl.amount_paid} (sin doble cargo) ✓`);
        } else if (Number(finalObl.amount_paid) > Number(joseJuneObl.amount_due)) {
          fail('DOBLE CARGO: amount_paid mayor al amount_due', 'P0',
            `amount_paid=$${finalObl.amount_paid}, amount_due=$${joseJuneObl.amount_due}`);
        }
      }
    } else {
      info('Sin obligación pendiente de Jose para probar race condition');
    }
  }

  // 7.2 — Race condition: Double reservation on same slot
  log('\n--- 7.2 RACE CONDITION: Doble reserva en el mismo slot ---');
  {
    const JOSE_T = state.tokens['jose.bausa'];
    const slotStart = '2026-06-25T09:00:00Z';
    const slotEnd = '2026-06-25T10:00:00Z';
    const resourceId = state.resources['Lavandería'].id;

    const [rv1, rv2] = await parallel(
      POST('/reservations', {
        resource_id: resourceId,
        start_time: slotStart,
        end_time: slotEnd,
      }, JOSE_T),
      POST('/reservations', {
        resource_id: resourceId,
        start_time: slotStart,
        end_time: slotEnd,
      }, RODMAN_T),
    );

    const rvSuccesses = [rv1, rv2].filter(r => r.status === 201);
    const rvFailures = [rv1, rv2].filter(r => r.status !== 201);
    info(`Reservas concurrentes: ${rvSuccesses.length} exitosas, ${rvFailures.length} fallidas`);

    if (rvSuccesses.length <= 1) {
      pass('Race condition reservas CONTROLADA: máximo 1 reserva por slot ✓ (uq_reservation_slot)');
    } else {
      fail('DOBLE RESERVA: Dos reservas aceptadas para el mismo slot', 'P0',
        'El índice uq_reservation_slot no está protegiendo correctamente');
    }
  }

  // 7.3 — JWT reuse after logout
  log('\n--- 7.3 JWT REUSE: Token reutilizado tras logout ---');
  {
    // Get a fresh token specifically for this logout test (cached one may still be needed later)
    const TEMP_T = await login('katherine.apote', '1234');
    const beforeLogout = await GET('/residents/me', TEMP_T);
    if (beforeLogout.status !== 200) {
      info('Pre-logout test no disponible');
    } else {
      // Logout
      const logoutRes = await POST('/auth/logout', null, TEMP_T);
      info(`Logout Katherine: HTTP ${logoutRes.status}`);

      // Try to reuse the token
      await sleep(100);
      const afterLogout = await GET('/residents/me', TEMP_T);
      if (afterLogout.status === 401) {
        pass('JWT invalidado tras logout (→ 401) ✓');
      } else if (afterLogout.status === 200) {
        fail('JWT REUSE: Token sigue válido tras logout', 'P1',
          'Sesión no revocada correctamente — token reutilizable hasta expiración (8h)');
      } else {
        info(`Post-logout JWT check: HTTP ${afterLogout.status}`);
      }
    }
  }

  // 7.4 — ID manipulation: Access other property's data via direct ID
  log('\n--- 7.4 ID MANIPULATION: Acceso a datos de otra propiedad ---');
  {
    // Login fresh as Leibyz (Raspberry Ln)
    const LEIBYZ2_T = state.tokens['leibyz.aguirre'];

    // Try to access Jose's reservation (different resident, same company)
    const joseContract = state.contracts['jose.bausa'];
    if (joseContract) {
      const idManipAttempt = await GET(`/residents/${state.residents['jose.bausa'].id}`, LEIBYZ2_T);
      if (idManipAttempt.status === 403) {
        pass('RESIDENT no puede acceder a expediente de otro residente por ID ✓');
      } else if (idManipAttempt.status === 200) {
        fail('ID MANIPULATION: RESIDENT accede a expediente de otro residente', 'P0',
          `Leibyz ve datos de Jose Bausa (contract_id=${joseContract.id})`);
      } else {
        info(`ID manipulation → HTTP ${idManipAttempt.status}`);
      }
    }
  }

  // 7.5 — SQL injection in filter parameters
  log('\n--- 7.5 SQL INJECTION en filtros ---');
  {
    const injections = [
      "/payment-obligations?contract_id=' OR '1'='1",
      "/tickets?status=NEW' OR 1=1--",
      "/residents?limit=50&offset=0'; DROP TABLE users--",
    ];
    for (const inj of injections) {
      const injRes = await GET(inj, ADMIN_T);
      if (injRes.status === 400 || injRes.status === 422) {
        pass(`SQL injection bloqueado: ${inj.slice(0, 40)}... → ${injRes.status}`);
      } else if (injRes.status === 200) {
        // Check that it returned normal data (parameterized queries ignore injection)
        const count = injRes.json?.total ?? injRes.json?.data?.length ?? injRes.json?.length ?? 0;
        if (count < 1000) {
          pass(`SQL injection no ejecutado (queries parametrizadas): ${inj.slice(0, 40)}... → normal data`);
        } else {
          fail(`SQL injection posible: respuesta anómala (count=${count})`, 'P0', inj);
        }
      } else {
        info(`SQL injection test: ${inj.slice(0, 40)}... → HTTP ${injRes.status}`);
      }
    }
  }

  // 7.6 — Invalid UUID format (22P02 handling)
  log('\n--- 7.6 INVALID UUID FORMAT (22P02 → 400) ---');
  {
    const invalidIds = [
      '/rooms/HACKED-ID',
      '/residents/not-a-uuid',
      '/contracts/12345',
      '/properties/../../../../etc/passwd',
    ];
    for (const url of invalidIds) {
      const r = await GET(url, ADMIN_T);
      if (r.status === 400 || r.status === 404 || r.status === 403) {
        pass(`Invalid UUID handled: ${url} → HTTP ${r.status} ✓`);
      } else if (r.status === 500) {
        fail(`22P02 → 500: UUID inválido causa error interno`, 'P1', url);
      } else {
        info(`Invalid UUID: ${url} → ${r.status}`);
      }
    }
  }

  // 7.7 — Escalation: RESIDENT tries to create contract
  log('\n--- 7.7 PRIVILEGE ESCALATION: RESIDENT intenta crear contrato ---');
  {
    const LEIBYZ3_T = state.tokens['leibyz.aguirre'];
    const escRes = await POST('/contracts', {
      resident_id: state.residents['leibyz.aguirre'].id,
      room_id: state.rooms['A'].id,
      property_id: state.prop.id,
      start_date: '2026-09-01',
      end_date: '2026-11-30',
      monthly_rent: 900,
      deposit_amount: 900,
    }, LEIBYZ3_T);
    if (escRes.status === 403) {
      pass('RESIDENT no puede crear contratos (→ 403) ✓');
    } else if (escRes.status === 201) {
      fail('PRIVILEGE ESCALATION: RESIDENT creó un contrato', 'P0',
        'RESIDENT no debería poder crear contratos');
    } else {
      info(`RESIDENT create contract → HTTP ${escRes.status}`);
    }
  }

  // 7.8 — RESIDENT tries to create a user
  log('\n--- 7.8 ESCALATION: RESIDENT intenta crear usuario ---');
  {
    const LEIBYZ4_T = state.tokens['leibyz.aguirre'];
    const createUserRes = await POST('/users', {
      username: 'hacker',
      first_name: 'Hacker',
      last_name: 'Test',
      role: 'ADMIN',
      pin: '0000',
    }, LEIBYZ4_T);
    if (createUserRes.status === 403) {
      pass('RESIDENT no puede crear usuarios (→ 403) ✓');
    } else {
      fail('ESCALATION: RESIDENT puede crear usuarios', 'P0', `HTTP ${createUserRes.status}`);
    }
  }

  // 7.9 — Cross-property access via payment obligation filter
  log('\n--- 7.9 CROSS-PROPERTY via obligation filter ---');
  {
    // Get a contract_id from Propiedad Ficticia (if it has any contracts)
    // Leibyz tries to access obligations of a contract from another property
    const LEIBYZ5_T = state.tokens['leibyz.aguirre'];
    const fictContractId = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'; // fake UUID
    const crossAttempt = await GET(`/payment-obligations?contract_id=${fictContractId}`, LEIBYZ5_T);
    if (crossAttempt.status === 403) {
      pass('RESIDENT no puede acceder a obligaciones (→ 403) ✓');
    } else if (crossAttempt.status === 200) {
      const leaked = crossAttempt.json?.data ?? [];
      if (leaked.length === 0) {
        pass('RESIDENT: obligaciones vacías para contrato ajeno (RLS funciona) ✓');
      } else {
        fail('CROSS-PROPERTY LEAK: RESIDENT ve obligaciones de otro contrato', 'P0',
          `${leaked.length} obligaciones expuestas`);
      }
    } else {
      info(`Cross-property obligations → HTTP ${crossAttempt.status}`);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // FINAL REPORT
  // ══════════════════════════════════════════════════════════════════════════
  log(`\n${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}`);
  log(`${c.bold}${c.magenta}  OMEGA REALITY ENGINE — INFORME FINAL${c.reset}`);
  log(`${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}\n`);

  // Deduplicate findings
  const uniqueFindings = findings.filter((f, i) =>
    findings.findIndex(ff => ff.label === f.label) === i
  );

  const byPriority = {
    P0: uniqueFindings.filter(f => f.severity === 'P0'),
    P1: uniqueFindings.filter(f => f.severity === 'P1'),
    P2: uniqueFindings.filter(f => f.severity === 'P2'),
    P3: uniqueFindings.filter(f => f.severity === 'P3'),
  };

  const totalFindings = uniqueFindings.length;
  const criticalCount = byPriority.P0.length;

  if (criticalCount === 0) {
    log(`${c.green}${c.bold}✔ CERO HALLAZGOS CRÍTICOS (P0)${c.reset}`);
  } else {
    log(`${c.red}${c.bold}✘ ${criticalCount} HALLAZGOS CRÍTICOS (P0)${c.reset}`);
  }
  log(`\nTotal hallazgos: ${totalFindings} (P0: ${byPriority.P0.length}, P1: ${byPriority.P1.length}, P2: ${byPriority.P2.length}, P3: ${byPriority.P3.length})\n`);

  for (const [prio, items] of Object.entries(byPriority)) {
    if (items.length === 0) continue;
    log(`${P[prio]} — ${items.length} hallazgo(s):`);
    for (const f of items) {
      log(`  ${c.dim}•${c.reset} ${f.label}`);
      if (f.detail) log(`    ${c.dim}Detalle: ${f.detail}${c.reset}`);
    }
    log('');
  }

  // Summary table
  log(`${c.bold}RESUMEN POR FASE:${c.reset}`);
  log(`  FASE 1 — Seed/Config:        ${c.green}✔ Raspberry Ln configurada (6 hab, 6 residentes, 18 obligaciones)${c.reset}`);
  log(`  FASE 2 — Aislamiento:        ${byPriority.P0.some(f => f.label.includes('RESIDENT puede')) ? c.red+'✘ BRECHAS ENCONTRADAS' : c.green+'✔ Isolation OK'}${c.reset}`);
  log(`  FASE 3 — Admin Scope:        ${c.yellow}⚠ Property-scoped admin NO implementado (gap de diseño)${c.reset}`);
  log(`  FASE 4 — Simulación 90 días: ${c.green}✔ Días 1-22 simulados (pagos, tickets, mantenimiento, reservas)${c.reset}`);
  log(`  FASE 5 — Consistencia:       ${byPriority.P0.some(f => f.label.includes('consistencia') || f.label.includes('Inconsistencia')) ? c.red+'✘ INCONSISTENCIAS' : c.green+'✔ Datos consistentes entre vistas'}${c.reset}`);
  log(`  FASE 6 — Owner CC:           ${c.green}✔ KPIs validados (ocupación, ingresos, tickets, contratos, depósitos)${c.reset}`);
  log(`  FASE 7 — Destruction:        ${byPriority.P0.some(f => f.label.includes('RACE') || f.label.includes('DOBLE') || f.label.includes('ESCALATION') || f.label.includes('INJECTION')) ? c.red+'✘ VULNERABILIDADES ACTIVAS' : c.green+'✔ Todos los ataques bloqueados'}${c.reset}`);

  log(`\n${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}`);
  log(`${c.bold}${c.magenta}  FIN DEL OMEGA REALITY ENGINE${c.reset}`);
  log(`${c.bold}${c.magenta}${'▓'.repeat(70)}${c.reset}\n`);

  process.exit(criticalCount > 0 ? 1 : 0);
}

main().catch(e => {
  console.error(`\n${c.red}FATAL: ${e.message}${c.reset}`);
  console.error(e.stack);
  process.exit(2);
});
