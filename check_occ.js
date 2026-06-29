'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });
const PROP = '9b0192fb-4e5a-46a7-a617-c229c21daa16';
pool.query(`
  WITH months AS (
    SELECT generate_series(
      DATE_TRUNC('month', MIN(start_date)),
      DATE_TRUNC('month', CURRENT_DATE),
      '1 month'::interval
    ) AS mo FROM contracts WHERE property_id=$1
  )
  SELECT EXTRACT(YEAR FROM mo)::int AS yr,
         EXTRACT(MONTH FROM mo)::int AS mo_num,
         COUNT(DISTINCT c.room_id)::int AS occupied_rooms,
         (SELECT COUNT(*) FROM rooms WHERE property_id=$1 AND deleted_at IS NULL) AS total_rooms
    FROM months
    LEFT JOIN contracts c ON c.property_id=$1
          AND c.status IN ('ACTIVE','FINISHED','RENEWED')
          AND c.start_date <= (mo + interval '1 month - 1 day')
          AND (c.end_date >= mo OR c.end_date IS NULL)
   GROUP BY mo ORDER BY mo
`, [PROP]).then(({rows})=>{
  rows.forEach(r=>{
    const pct = Math.round(r.occupied_rooms / r.total_rooms * 100);
    console.log(`${r.yr}-${String(r.mo_num).padStart(2,'0')}: ${r.occupied_rooms}/${r.total_rooms} rooms = ${pct}%`);
  });
  pool.end();
}).catch(e=>{console.error(e.message);pool.end();});
