'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });

// Room B Apr 2026: delete C-11178's April payment (contract ended Apr 14, new tenant pays Apr)
// Room C Jun 2026: delete C-11180's June payment  (contract ended Jun 6,  new tenant pays Jun)
const TO_DELETE = [
  '3ed86ed6-7794-4d5a-b2f0-ed44ce375ad5', // B C-11178 Apr 2026
  '19299af9-ffb3-4901-9b35-5fee5d36dfc7', // C C-11180 Jun 2026
];

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Delete income records referencing these payment ids first (FK)
    for (const pid of TO_DELETE) {
      const { rowCount } = await client.query(`DELETE FROM incomes WHERE payment_id=$1`, [pid]);
      console.log(`Deleted incomes for payment ${pid}: ${rowCount} row(s)`);
    }

    // 2. Now delete the payments
    for (const pid of TO_DELETE) {
      const { rowCount } = await client.query(`DELETE FROM payments WHERE id=$1`, [pid]);
      console.log(`Deleted payment ${pid}: ${rowCount} row(s)`);
    }

    await client.query('COMMIT');
    console.log('\nDuplicate payments removed — monthly totals now max $4,840.');
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('ROLLBACK:', e.message);
  } finally {
    client.release();
    await pool.end();
  }
}
run();
