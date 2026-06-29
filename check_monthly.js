'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });
const PROP = '9b0192fb-4e5a-46a7-a617-c229c21daa16';
pool.query(`
  SELECT EXTRACT(YEAR FROM p.payment_date)::int AS yr,
         EXTRACT(MONTH FROM p.payment_date)::int AS mo,
         SUM(p.amount)::float AS total,
         COUNT(p.id) AS count
  FROM payments p JOIN contracts c ON c.id=p.contract_id
  WHERE c.property_id='${PROP}' AND p.status NOT IN ('CANCELLED','REVERSED')
  GROUP BY yr, mo ORDER BY yr, mo
`).then(({rows})=>{
  rows.forEach(r=>{
    const flag = r.total > 4840 ? ' ← OVER!' : r.total < 4840 ? '' : ' ✓ exact';
    console.log(`${r.yr}-${String(r.mo).padStart(2,'0')}: $${r.total} (${r.count} pagos)${flag}`);
  });
  pool.end();
}).catch(e=>{console.error(e.message);pool.end()});
