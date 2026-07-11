'use strict';
const { Pool } = require('pg');

const pool = new Pool({
  host: 'reseau.proxy.rlwy.net',
  port: 41549,
  user: 'postgres',
  password: 'XRpcNbPILReZcctRXLgRhjgmYpPTIBHv',
  database: 'railway',
  ssl: { rejectUnauthorized: false },
});

// ─── IDs ────────────────────────────────────────────────────────────────────
const CO  = '928e76f4-932e-40db-9648-bdf8b57a0a4e';
const PROP= '1b2661d9-7a6d-4567-90f9-162e1aa97bd7';
const ADM = 'b2d019ac-0d80-4c61-be46-b45e4db3be06';

const ROOM = {
  A: 'e36fa6b5-0eb4-43d9-b12e-a107e2138bc6',
  B: '8e52f43e-1758-4551-965d-4965b3efca94',
  C: 'dba202e3-98e0-4cc1-80b8-b9eb2f671200',
  D: 'fa910836-0987-4919-9d99-680dbe0b1005',
  E: 'af8b3120-e54c-4a4e-9ce4-a89f1e6a12e2',
  F: '3e834533-ba0b-4271-9508-fbfa8ba80646',
};

const RES = {
  A: 'ebfab88b-5a17-4bf2-8f19-50e82bbc62dd', // leibyz.aguirre
  B: 'ee60b7f2-9403-4e8e-9de4-19ab2d20995b', // rodolfo.rojas
  C: 'b1beff09-6e05-4a15-8cbd-9bdd8a180c3e', // katherine.apote
  D: '72c9976f-59c3-48ad-8026-a80a28df1a69', // liliana.cortez
  E: '2d33b598-54de-4e66-aac3-369d4ef7d025', // rodman.rojas
  F: 'e94510ed-13f2-440a-ab01-c63a3cc1f80d', // jose.bausa
};

// ─── CONTRACTS ───────────────────────────────────────────────────────────────
const CONTRACTS = [
  { num:'HAB-A-001', room:'A', start:'2025-10-01', end:'2025-12-31', rent:900, deposit:900, status:'FINISHED' },
  { num:'HAB-A-002', room:'A', start:'2026-01-01', end:'2026-03-31', rent:900, deposit:0,   status:'FINISHED' },
  { num:'HAB-A-003', room:'A', start:'2026-04-01', end:'2026-06-30', rent:900, deposit:0,   status:'ACTIVE'   },
  { num:'HAB-B-001', room:'B', start:'2026-01-15', end:'2026-04-14', rent:760, deposit:760, status:'FINISHED' },
  { num:'HAB-B-002', room:'B', start:'2026-04-15', end:'2026-07-14', rent:760, deposit:0,   status:'ACTIVE'   },
  { num:'HAB-C-001', room:'C', start:'2026-03-07', end:'2026-06-06', rent:760, deposit:0,   status:'FINISHED' },
  { num:'HAB-C-002', room:'C', start:'2026-06-07', end:'2026-09-06', rent:760, deposit:0,   status:'ACTIVE'   },
  { num:'HAB-D-001', room:'D', start:'2026-01-01', end:'2026-03-31', rent:760, deposit:760, status:'FINISHED' },
  { num:'HAB-D-002', room:'D', start:'2026-04-01', end:'2026-06-30', rent:760, deposit:0,   status:'ACTIVE'   },
  { num:'HAB-E-001', room:'E', start:'2026-04-01', end:'2026-06-30', rent:760, deposit:760, status:'ACTIVE'   },
  { num:'HAB-F-001', room:'F', start:'2025-04-01', end:'2025-06-30', rent:900, deposit:0,   status:'FINISHED' },
  { num:'HAB-F-002', room:'F', start:'2025-07-01', end:'2025-09-30', rent:900, deposit:0,   status:'FINISHED' },
  { num:'HAB-F-003', room:'F', start:'2025-10-01', end:'2025-12-31', rent:900, deposit:0,   status:'FINISHED' },
  { num:'HAB-F-004', room:'F', start:'2026-01-01', end:'2026-03-31', rent:900, deposit:0,   status:'FINISHED' },
  { num:'HAB-F-005', room:'F', start:'2026-04-01', end:'2026-06-30', rent:900, deposit:0,   status:'ACTIVE'   },
];

// ─── PAYMENT SCHEDULE ────────────────────────────────────────────────────────
function monthlyDates(startYYYYMM, endYYYYMM) {
  const result = [];
  const [sy, sm] = startYYYYMM.split('-').map(Number);
  const [ey, em] = endYYYYMM.split('-').map(Number);
  let y = sy, m = sm;
  while (y < ey || (y === ey && m <= em)) {
    const lastDay = new Date(y, m, 0).getDate();
    const dueDay  = Math.min(30, lastDay);
    const paidDay = Math.min(29, lastDay);
    const due  = `${y}-${String(m).padStart(2,'0')}-${String(dueDay).padStart(2,'0')}`;
    const paid = `${y}-${String(m).padStart(2,'0')}-${String(paidDay).padStart(2,'0')}`;
    result.push({ due, paid });
    m++; if (m > 12) { m = 1; y++; }
  }
  return result;
}

// All months up through June 2026 are PAID
const PAYMENT_SCHEDULE = [
  { room:'A', months: monthlyDates('2025-10','2026-06'), rent:900 },
  { room:'B', months: monthlyDates('2026-01','2026-06'), rent:760 },
  { room:'C', months: monthlyDates('2026-03','2026-06'), rent:760 },
  { room:'D', months: monthlyDates('2026-01','2026-06'), rent:760 },
  { room:'E', months: monthlyDates('2026-04','2026-06'), rent:760 },
  { room:'F', months: monthlyDates('2025-04','2026-06'), rent:900 },
];

// ─── EXPENSES ────────────────────────────────────────────────────────────────
const AVG_WATER = 171.57;
const AVG_ELEC  = 230.83;
const AVG_TRASH = 28.09;

const EXPENSES = [];
// 2025 Apr-Dec (9 months) — averages
for (let m = 4; m <= 12; m++) {
  const d = `2025-${String(m).padStart(2,'0')}-01`;
  EXPENSES.push({ date:d, cat:'OTHER',       vendor:'Mortgage',         amount:3610.00  });
  EXPENSES.push({ date:d, cat:'WATER',       vendor:'Water & Sewer',    amount:AVG_WATER });
  EXPENSES.push({ date:d, cat:'ELECTRICITY', vendor:'Electric Company', amount:AVG_ELEC  });
  EXPENSES.push({ date:d, cat:'CLEANING',    vendor:'Waste Management', amount:AVG_TRASH });
}
// 2026 real data
const MONTHLY_2026 = [
  { m:'01', mortgage:3610, water:149.54, elec:174,  trash:84.27 },
  { m:'02', mortgage:3610, water:196.03, elec:196,  trash:0     },
  { m:'03', mortgage:3700, water:300.33, elec:300,  trash:0     },
  { m:'04', mortgage:3700, water:126.51, elec:237,  trash:84.27 },
  { m:'05', mortgage:3700, water:124,    elec:245,  trash:0     },
  { m:'06', mortgage:3700, water:133,    elec:233,  trash:0     },
];
for (const { m, mortgage, water, elec, trash } of MONTHLY_2026) {
  const d = `2026-${m}-01`;
  EXPENSES.push({ date:d, cat:'OTHER',       vendor:'Mortgage',         amount:mortgage });
  EXPENSES.push({ date:d, cat:'WATER',       vendor:'Water & Sewer',    amount:water    });
  EXPENSES.push({ date:d, cat:'ELECTRICITY', vendor:'Electric Company', amount:elec     });
  if (trash > 0)
    EXPENSES.push({ date:d, cat:'CLEANING',  vendor:'Waste Management', amount:trash    });
}

// ─── SNAPSHOT SQL (same as SchedulerService.REFRESH_CURRENT_PERIOD_SQL) ────
const SNAPSHOT_SQL = `
WITH
  prop_income AS (
    SELECT property_id, COALESCE(SUM(amount), 0) AS gross_income
      FROM incomes
     WHERE company_id = $1 AND income_date >= $2 AND income_date < $3
     GROUP BY property_id
  ),
  prop_expenses AS (
    SELECT property_id, COALESCE(SUM(amount), 0) AS operating_expenses
      FROM expenses
     WHERE company_id = $1 AND expense_date >= $2 AND expense_date < $3
     GROUP BY property_id
  ),
  prop_pending AS (
    SELECT c.property_id,
           COALESCE(SUM(po.amount_due - COALESCE(po.amount_paid, 0)), 0) AS pending_income
      FROM payment_obligations po
      JOIN contracts c ON c.id = po.contract_id
     WHERE po.company_id = $1
       AND po.status IN ('PENDING','PARTIAL','OVERDUE')
       AND po.due_date >= $2 AND po.due_date < $3
     GROUP BY c.property_id
  ),
  prop_vacancy AS (
    SELECT r.property_id, COALESCE(SUM(r.monthly_rent), 0) AS vacancy_loss
      FROM rooms r
     WHERE r.company_id = $1 AND r.deleted_at IS NULL
       AND NOT EXISTS (
             SELECT 1 FROM contracts c2
              WHERE c2.room_id = r.id
                AND c2.status IN ('ACTIVE','SIGNED','FINISHED','RENEWED','ARCHIVED','SUSPENDED')
                AND c2.start_date  < $3::date
                AND (c2.end_date IS NULL OR c2.end_date > $2::date)
           )
     GROUP BY r.property_id
  )
INSERT INTO financial_metric_snapshots
  (company_id, scope_type, scope_id, period,
   gross_income, operating_expenses, noi, pending_income, vacancy_loss, is_preliminary)
SELECT $1, 'PROPERTY', p.id, $2::date,
       COALESCE(pi.gross_income,    0),
       COALESCE(pe.operating_expenses, 0),
       COALESCE(pi.gross_income,    0) - COALESCE(pe.operating_expenses, 0),
       COALESCE(pp.pending_income,  0),
       COALESCE(pv.vacancy_loss,    0),
       false
  FROM properties p
  LEFT JOIN prop_income   pi ON pi.property_id = p.id
  LEFT JOIN prop_expenses pe ON pe.property_id = p.id
  LEFT JOIN prop_pending  pp ON pp.property_id = p.id
  LEFT JOIN prop_vacancy  pv ON pv.property_id = p.id
 WHERE p.company_id = $1 AND p.deleted_at IS NULL
ON CONFLICT (scope_type, scope_id, period) DO UPDATE SET
  gross_income       = EXCLUDED.gross_income,
  operating_expenses = EXCLUDED.operating_expenses,
  noi                = EXCLUDED.noi,
  pending_income     = EXCLUDED.pending_income,
  vacancy_loss       = EXCLUDED.vacancy_loss,
  is_preliminary     = false,
  computed_at        = now()
`;

// ─── MAIN ────────────────────────────────────────────────────────────────────
async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Wipe existing financial data
    console.log('Limpiando datos anteriores...');
    await client.query('DELETE FROM incomes');
    await client.query('DELETE FROM payments');
    await client.query('DELETE FROM payment_obligations');
    await client.query('DELETE FROM contracts');
    await client.query('DELETE FROM expenses');
    await client.query("DELETE FROM financial_metric_snapshots WHERE company_id = $1", [CO]);

    // 2. Insert contracts
    console.log(`\nInsertando ${CONTRACTS.length} contratos...`);
    const contractIds = {};
    for (const c of CONTRACTS) {
      const { rows } = await client.query(
        `INSERT INTO contracts
           (company_id, contract_number, resident_id, room_id, property_id,
            start_date, end_date, monthly_rent, deposit_amount, status,
            signed_at, notice_period_days, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::contract_status,$11,$12,NOW())
         RETURNING id`,
        [CO, c.num, RES[c.room], ROOM[c.room], PROP,
         c.start, c.end, c.rent, c.deposit, c.status,
         c.start + 'T10:00:00Z', 15]
      );
      contractIds[c.num] = rows[0].id;
      console.log(`  ✓ ${c.num} (${c.status})`);
    }

    // Helper: find contract covering a given due date for a room
    function findContract(roomLetter, dueDateStr) {
      const due = new Date(dueDateStr);
      const roomContracts = CONTRACTS.filter(c => c.room === roomLetter);
      for (const c of roomContracts) {
        if (due >= new Date(c.start) && due <= new Date(c.end)) return contractIds[c.num];
      }
      return contractIds[roomContracts[roomContracts.length - 1].num];
    }

    // 3. Insert obligations + payments + incomes
    console.log('\nInsertando obligaciones, pagos e ingresos retroactivos...');
    let totalPay = 0, totalInc = 0;

    for (const { room, months, rent } of PAYMENT_SCHEDULE) {
      for (const { due, paid } of months) {
        const contractId = findContract(room, due);
        const residentId = RES[room];

        // Obligation
        const { rows: oblRows } = await client.query(
          `INSERT INTO payment_obligations
             (company_id, contract_id, due_date, amount_due, amount_paid, status, description)
           VALUES ($1,$2,$3,$4,$4,'PAID'::obligation_status,$5)
           RETURNING id`,
          [CO, contractId, due, rent, `Renta Hab ${room} — ${due.slice(0,7)}`]
        );
        const oblId = oblRows[0].id;

        // Payment
        const { rows: payRows } = await client.query(
          `INSERT INTO payments
             (company_id, obligation_id, contract_id, resident_id,
              amount, payment_date, method, status,
              recorded_by, confirmed_at, confirmed_by, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,'ZELLE','CONFIRMED',$7,$8,$7,NOW())
           RETURNING id`,
          [CO, oblId, contractId, residentId, rent, paid, ADM, paid + 'T15:00:00Z']
        );
        const payId = payRows[0].id;

        // Income (feeds the snapshots)
        await client.query(
          `INSERT INTO incomes
             (company_id, property_id, room_id, contract_id, resident_id,
              type, amount, payment_id, income_date)
           VALUES ($1,$2,$3,$4,$5,'RENT',$6,$7,$8)`,
          [CO, PROP, ROOM[room], contractId, residentId, rent, payId, paid]
        );

        totalPay++;
        totalInc += rent;
      }
    }
    console.log(`  ✓ ${totalPay} pagos + incomes insertados`);
    console.log(`  ✓ Ingresos totales: $${totalInc.toLocaleString()}`);

    // 4. Insert expenses
    console.log(`\nInsertando ${EXPENSES.length} gastos...`);
    for (const e of EXPENSES) {
      await client.query(
        `INSERT INTO expenses
           (company_id, property_id, category, amount, expense_date, vendor, created_at)
         VALUES ($1,$2,$3::expense_category,$4,$5,$6,NOW())`,
        [CO, PROP, e.cat, e.amount, e.date, e.vendor]
      );
    }

    // 5. Build financial_metric_snapshots for all historical months
    console.log('\nConstruyendo snapshots históricos...');
    const historicalMonths = [];
    // April 2025 through June 2026
    for (let y = 2025; y <= 2026; y++) {
      const startM = (y === 2025) ? 4 : 1;
      const endM   = (y === 2026) ? 6 : 12;
      for (let m = startM; m <= endM; m++) {
        const periodStart = `${y}-${String(m).padStart(2,'0')}-01`;
        const nextM = m === 12 ? 1 : m + 1;
        const nextY = m === 12 ? y + 1 : y;
        const periodEnd = `${nextY}-${String(nextM).padStart(2,'0')}-01`;
        historicalMonths.push({ periodStart, periodEnd });
      }
    }
    // Also current month July 2026
    historicalMonths.push({ periodStart: '2026-07-01', periodEnd: '2026-08-01' });

    for (const { periodStart, periodEnd } of historicalMonths) {
      await client.query(SNAPSHOT_SQL, [CO, periodStart, periodEnd]);
    }
    console.log(`  ✓ ${historicalMonths.length} snapshots construidos`);

    await client.query('COMMIT');
    console.log('\n✅ SEED COMPLETADO');

    // Summary
    const { rows: snap } = await client.query(
      `SELECT period::text, gross_income, operating_expenses, noi, vacancy_loss
       FROM financial_metric_snapshots
       WHERE company_id=$1
       ORDER BY period`, [CO]
    );
    console.log('\n── REPORTE MENSUAL ─────────────────────────────────────────');
    console.log('Mes         | Ingresos  | Gastos    | NOI       | Vacante');
    console.log('------------|-----------|-----------|-----------|--------');
    snap.forEach(r => {
      console.log(
        `${r.period.slice(0,7)}     | ` +
        `$${Number(r.gross_income).toFixed(0).padStart(7)} | ` +
        `$${Number(r.operating_expenses).toFixed(0).padStart(7)} | ` +
        `$${Number(r.noi).toFixed(0).padStart(7)} | ` +
        `$${Number(r.vacancy_loss).toFixed(0)}`
      );
    });
    console.log('─────────────────────────────────────────────────────────────');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('ERROR — rollback:', err.message);
    console.error(err.stack);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
