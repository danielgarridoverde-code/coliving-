'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });

const COMPANY  = 'a1b2c3d4-0000-0000-0000-000000000001';
const PROPERTY = '9b0192fb-4e5a-46a7-a617-c229c21daa16';

// Official data per the source document
const ROOM_CONFIG = {
  'be3ae821-e7fc-430f-95b7-73a1549ec5e0': { name: 'A', rent: 900, deposit: 900  },
  '1df7ed5e-b039-49fa-809f-91e3306e577a': { name: 'B', rent: 760, deposit: 760  },
  '1349a867-a07e-4950-b3ac-158ead3c4c9b': { name: 'C', rent: 760, deposit: 0    },
  'a7134d36-5177-4b73-ad1c-25db92477d46': { name: 'D', rent: 760, deposit: 760  },
  '2a2e71d6-9e67-4464-a4da-8b468b655c86': { name: 'E', rent: 760, deposit: 760  },
  'a1d0399f-938f-4d93-9779-de60830059fc': { name: 'F', rent: 900, deposit: 0    },
};

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const [roomId, cfg] of Object.entries(ROOM_CONFIG)) {
      // 1. Fix room monthly_rent
      await client.query(
        `UPDATE rooms SET monthly_rent=$1 WHERE id=$2 AND company_id=$3`,
        [cfg.rent, roomId, COMPANY]
      );

      // 2. Get contracts for this room
      const { rows: contracts } = await client.query(
        `SELECT id FROM contracts WHERE room_id=$1 AND company_id=$2`,
        [roomId, COMPANY]
      );

      for (const c of contracts) {
        // 3. Fix contract monthly_rent + deposit_amount
        await client.query(
          `UPDATE contracts SET monthly_rent=$1, deposit_amount=$2 WHERE id=$3`,
          [cfg.rent, cfg.deposit, c.id]
        );

        // 4. Fix all payment amounts for this contract
        await client.query(
          `UPDATE payments SET amount=$1 WHERE contract_id=$2`,
          [cfg.rent, c.id]
        );

        // 5. Fix income amounts
        await client.query(
          `UPDATE incomes SET amount=$1 WHERE contract_id=$2`,
          [cfg.rent, c.id]
        );
      }

      const monthlyFixed = contracts.length;
      console.log(`[${cfg.name}] rent=$${cfg.rent} deposit=$${cfg.deposit} — ${monthlyFixed} contracts updated`);
    }

    await client.query('COMMIT');
    console.log('\nDone — rents, deposits, payments and incomes corrected.');
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('ROLLBACK:', e.message);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
