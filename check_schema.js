'use strict';
const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5544, user: process.env.USER, database: 'coliving' });
pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name='expenses' ORDER BY ordinal_position`)
  .then(({rows})=>{ console.log('expenses:', rows.map(r=>r.column_name).join(', ')); pool.end(); })
  .catch(e=>{ console.error(e.message); pool.end(); });
