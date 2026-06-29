'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });

const COMPANY  = 'a1b2c3d4-0000-0000-0000-000000000001';
const PROPERTY = '9b0192fb-4e5a-46a7-a617-c229c21daa16';

// Room IDs
const ROOMS = {
  A: 'be3ae821-e7fc-430f-95b7-73a1549ec5e0',
  B: '1df7ed5e-b039-49fa-809f-91e3306e577a',
  C: '1349a867-a07e-4950-b3ac-158ead3c4c9b',
  D: 'a7134d36-5177-4b73-ad1c-25db92477d46',
  E: '2a2e71d6-9e67-4464-a4da-8b468b655c86',
  F: 'a1d0399f-938f-4d93-9779-de60830059fc',
};

// Correct resident IDs (existing with resident records)
const RESIDENTS = {
  leibniz: { userId: '4ba0b612-f0a3-417a-950d-7fa9f2cc2c19', residentId: 'ca33ccaa-b794-4931-9ff1-9a488ee4f7b6' }, // Leibyz Aguirre -> rename to Leibniz
  rodolfo:  { userId: '80279803-3376-4788-a76f-84cce5f58f5e', residentId: '85950db8-ed37-450c-90c6-479a64947d93' },
  katheri:  { userId: '8245a82f-f7d0-46ef-b911-7b0a4802c5c8', residentId: '9ffed7a6-dbe9-4087-8961-e97aad8ffd1b' }, // Katherine Apote -> rename to Katheri Aponte
  liliana:  { userId: 'd002c43a-21c1-4166-8bc7-031d46c1a2e1', residentId: '495f5ac3-a1a4-49c8-ace0-4a3c2fcf0a8c' }, // Liliana Cortez -> rename to Liliana Cogollo
  rodman:   { userId: 'da92512d-ece4-4431-aa86-bed61d699984', residentId: 'af7c09bd-412e-4de4-8579-cb564522ccdb' },
  jose:     { userId: '73fcea57-ac72-4f76-911a-43ced6b45789', residentId: '32eeeda5-705b-4695-9c9c-ad610229bc23' }, // Jose Bausa -> rename to José Bauza
};

// Contracts to create: { room, resident, start, end, status, rent }
const CONTRACTS = [
  // --- Room A: Leibniz Aguirre ---
  { room: 'A', res: 'leibniz', start: '2025-10-01', end: '2025-12-31', status: 'FINISHED', rent: 900 },
  { room: 'A', res: 'leibniz', start: '2026-01-01', end: '2026-03-31', status: 'FINISHED', rent: 900 },
  { room: 'A', res: 'leibniz', start: '2026-04-01', end: '2026-06-30', status: 'ACTIVE',   rent: 900 },
  // --- Room B: Rodolfo Rojas ---
  { room: 'B', res: 'rodolfo', start: '2026-01-15', end: '2026-04-14', status: 'FINISHED', rent: 900 },
  { room: 'B', res: 'rodolfo', start: '2026-04-15', end: '2026-07-14', status: 'ACTIVE',   rent: 900 },
  // --- Room C: Katheri Aponte ---
  { room: 'C', res: 'katheri', start: '2026-03-07', end: '2026-06-06', status: 'FINISHED', rent: 900 },
  { room: 'C', res: 'katheri', start: '2026-06-07', end: '2026-09-06', status: 'ACTIVE',   rent: 900 },
  // --- Room D: Liliana Cogollo ---
  { room: 'D', res: 'liliana', start: '2026-01-01', end: '2026-03-31', status: 'FINISHED', rent: 900 },
  { room: 'D', res: 'liliana', start: '2026-04-01', end: '2026-06-30', status: 'ACTIVE',   rent: 900 },
  // --- Room E: Rodman Rojas ---
  { room: 'E', res: 'rodman',  start: '2026-04-01', end: '2026-06-30', status: 'ACTIVE',   rent: 900 },
  // --- Room F: José Bauza ---
  { room: 'F', res: 'jose',    start: '2025-04-01', end: '2025-06-30', status: 'FINISHED', rent: 900 },
  { room: 'F', res: 'jose',    start: '2025-07-01', end: '2025-09-30', status: 'FINISHED', rent: 900 },
  { room: 'F', res: 'jose',    start: '2025-10-01', end: '2025-12-31', status: 'FINISHED', rent: 900 },
  { room: 'F', res: 'jose',    start: '2026-01-01', end: '2026-03-31', status: 'FINISHED', rent: 900 },
  { room: 'F', res: 'jose',    start: '2026-04-01', end: '2026-06-30', status: 'ACTIVE',   rent: 900 },
];

// Generate payment months for a contract
function paymentMonths(startStr, endStr, status) {
  const startDate = new Date(startStr + 'T00:00:00Z');
  const endDate   = new Date(endStr   + 'T00:00:00Z');
  const today     = new Date();
  const cutoff    = (status === 'ACTIVE' && endDate > today) ? today : endDate;
  const months    = [];
  let d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
  while (d <= cutoff) {
    months.push(d.toISOString().slice(0, 10)); // YYYY-MM-01
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  }
  return months;
}

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Delete all bad data for rooms A-F
    console.log('Deleting existing contracts and payments for rooms A-F...');
    const roomIds = Object.values(ROOMS);
    const { rows: contracts } = await client.query(
      `SELECT id FROM contracts WHERE room_id=ANY($1) AND company_id=$2`,
      [roomIds, COMPANY]
    );
    for (const c of contracts) {
      await client.query(`DELETE FROM strikes             WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM penalties           WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM deposits            WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM incomes             WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM payment_obligations WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM payments            WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM check_ins           WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM check_outs          WHERE contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM renewal_processes   WHERE contract_id=$1 OR new_contract_id=$1`, [c.id]);
      await client.query(`DELETE FROM contracts           WHERE id=$1`, [c.id]);
    }
    console.log(`  Deleted ${contracts.length} contracts.`);

    // 2. Fix resident names
    console.log('Fixing resident names...');
    await client.query(`UPDATE users SET first_name='Leibniz', last_name='Aguirre' WHERE id=$1`, [RESIDENTS.leibniz.userId]);
    await client.query(`UPDATE users SET first_name='Katheri', last_name='Aponte'  WHERE id=$1`, [RESIDENTS.katheri.userId]);
    await client.query(`UPDATE users SET first_name='Liliana', last_name='Cogollo' WHERE id=$1`, [RESIDENTS.liliana.userId]);
    await client.query(`UPDATE users SET first_name='José',    last_name='Bauza'   WHERE id=$1`, [RESIDENTS.jose.userId]);

    // Also fix the username of Liliana Cortez -> Cogollo (cosmetic, not critical)
    await client.query(`UPDATE users SET username='liliana.cogollo' WHERE id=$1 AND username='liliana.cortez'`, [RESIDENTS.liliana.userId]);
    await client.query(`UPDATE users SET username='katheri.aponte' WHERE id=$1 AND username='katherine.apote'`, [RESIDENTS.katheri.userId]);

    // 3. Update room rents to $900
    console.log('Updating room rents to $900...');
    await client.query(
      `UPDATE rooms SET monthly_rent=900 WHERE id=ANY($1) AND company_id=$2`,
      [roomIds, COMPANY]
    );

    // 4. Create new contracts + payments
    console.log('Creating contracts and payments...');
    let total = 0;
    for (const c of CONTRACTS) {
      const roomId     = ROOMS[c.room];
      const resInfo    = RESIDENTS[c.res];
      const months     = paymentMonths(c.start, c.end, c.status);

      // Get next contract number
      const { rows: seqRow } = await client.query(`SELECT nextval('contract_seq') AS num`);
      const contractNum = `C-${seqRow[0].num}`;

      // Insert contract
      const { rows: [contract] } = await client.query(
        `INSERT INTO contracts
           (company_id, room_id, resident_id, property_id,
            monthly_rent, deposit_amount, start_date, end_date,
            status, contract_number, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
         RETURNING id`,
        [COMPANY, roomId, resInfo.residentId, PROPERTY,
         c.rent, c.rent, c.start, c.end,
         c.status, contractNum]
      );
      const contractId = contract.id;

      // Insert payments
      for (const month of months) {
        const { rows: [pmt] } = await client.query(
          `INSERT INTO payments
             (company_id, contract_id, resident_id, amount, payment_date,
              method, status, confirmed_at, created_at)
           VALUES ($1,$2,$3,$4,$5,'TRANSFER','CONFIRMED',NOW(),NOW())
           RETURNING id`,
          [COMPANY, contractId, resInfo.residentId, c.rent, month]
        );

        // Insert income record
        await client.query(
          `INSERT INTO incomes
             (company_id, property_id, room_id, contract_id, resident_id,
              type, amount, payment_id, income_date, created_at)
           VALUES ($1,$2,$3,$4,$5,'RENT',$6,$7,$8,NOW())`,
          [COMPANY, PROPERTY, roomId, contractId, resInfo.residentId,
           c.rent, pmt.id, month]
        );
      }

      total += months.length * c.rent;
      console.log(`  [${c.room}] ${contractNum} ${c.start}→${c.end} ${c.status} · ${months.length} payments = $${months.length * c.rent}`);
    }

    // 5. Update room statuses: rooms with ACTIVE contract = OCCUPIED, others = AVAILABLE
    await client.query(
      `UPDATE rooms SET status='OCCUPIED'
       WHERE id=ANY($1) AND company_id=$2`,
      [roomIds, COMPANY]
    );

    // Update resident statuses: active residents ACTIVE
    for (const key of Object.keys(RESIDENTS)) {
      const activeContract = CONTRACTS.find(c => c.res === key && c.status === 'ACTIVE');
      const newStatus = activeContract ? 'ACTIVE' : 'EGRESSED';
      await client.query(
        `UPDATE residents SET status=$1 WHERE id=$2`,
        [newStatus, RESIDENTS[key].residentId]
      );
    }

    await client.query('COMMIT');
    console.log(`\nDone! Total revenue created: $${total}`);
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('ERROR — rolled back:', e.message);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
